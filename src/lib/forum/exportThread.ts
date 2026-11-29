/*
 * Downloads of a thread (or its threadmarked chapters): a single HTML file,
 * an EPUB e-book, or the browser's print dialog (Save as PDF).
 */
import katex from "katex";
import { sanitizePostHtml } from "./html";
import { embedHtml } from "./embeds";
import { renderPostHtml } from "./render";

export type ExportEntry = { title?: string; author: string; date: string; html: string; summary?: string; noteTop?: string; noteBottom?: string };
export type ExportMeta = { title: string; author: string; summary?: string; url: string };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Post HTML made static for a file: embeds become links, maths becomes MathML, interactive tabs are flattened. */
function staticHtml(raw: string): string {
  const doc = new DOMParser().parseFromString(`<div id="r">${raw}</div>`, "text/html");
  const root = doc.getElementById("r")!;
  root.querySelectorAll<HTMLElement>("div[data-embed]").forEach((el) => {
    const html = embedHtml(el.getAttribute("data-embed") ?? "", el.getAttribute("data-src") ?? "");
    const src = html?.match(/src="([^"]+)"/)?.[1];
    el.outerHTML = src ? `<p>[Media: <a href="${esc(src)}">${esc(src)}</a>]</p>` : "";
  });
  root.querySelectorAll<HTMLElement>('[data-type="inline-math"], [data-type="block-math"]').forEach((el) => {
    el.innerHTML = katex.renderToString(el.getAttribute("data-latex") ?? "", { output: "mathml", throwOnError: false, displayMode: el.getAttribute("data-type") === "block-math" });
  });
  const out = renderPostHtml(root.innerHTML);
  const d2 = new DOMParser().parseFromString(`<div id="r">${out}</div>`, "text/html");
  const r2 = d2.getElementById("r")!;
  r2.querySelectorAll(".tab-bar").forEach((b) => b.remove());
  r2.querySelectorAll<HTMLElement>('[data-type="tab"]').forEach((t) => {
    t.hidden = false;
    t.removeAttribute("hidden");
    const h = d2.createElement("p");
    h.innerHTML = `<strong>${esc(t.getAttribute("data-title") ?? "")}</strong>`;
    t.prepend(h);
  });
  r2.querySelectorAll("[data-spoiler]").forEach((s) => s.removeAttribute("data-spoiler"));
  return r2.innerHTML;
}

const CSS = `
body{font-family:Georgia,serif;line-height:1.65;max-width:42em;margin:2em auto;padding:0 1em;color:#1b1b1b;background:#fff}
h1,h2,h3,h4{line-height:1.25}img{max-width:100%;height:auto}
blockquote{border-left:3px solid #999;margin-left:0;padding-left:1em;color:#444}
table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:.3em .6em}
pre{background:#f4f4f4;padding:.8em;overflow-x:auto}code{font-family:monospace}
[data-callout],.toc-box,details{border:1px solid #bbb;padding:.6em 1em;margin:1em 0}
.callout-title,.post-note-label{font-weight:bold;text-transform:uppercase;font-size:.8em;letter-spacing:.1em}
.post-note{border-left:3px solid #999;padding:.5em 1em;margin:1em 0;background:#f6f6f6}
.chapter{page-break-before:always;break-before:page}.chapter:first-of-type{page-break-before:auto;break-before:auto}
.byline{color:#666;font-size:.9em}hr[data-variant]{border:0;text-align:center}hr[data-variant]::after{content:"⁂"}
.toc a{text-decoration:none}
`;

function entryHtml(e: ExportEntry, i: number) {
  return `<section class="chapter" id="c${i}">
${e.title ? `<h2>${esc(e.title)}</h2>` : ""}
<p class="byline">${esc(e.author)} · ${esc(new Date(e.date).toLocaleDateString())}</p>
${e.summary ? `<p><em>${esc(e.summary)}</em></p>` : ""}
${e.noteTop ? `<div class="post-note"><div class="post-note-label">Author's note</div>${staticHtml(sanitizePostHtml(e.noteTop))}</div>` : ""}
${staticHtml(e.html)}
${e.noteBottom ? `<div class="post-note"><div class="post-note-label">Author's note</div>${staticHtml(sanitizePostHtml(e.noteBottom))}</div>` : ""}
</section>`;
}

export function buildHtml(meta: ExportMeta, entries: ExportEntry[]): string {
  const toc = entries.some((e) => e.title)
    ? `<nav class="toc"><h2>Contents</h2><ol>${entries.map((e, i) => (e.title ? `<li><a href="#c${i}">${esc(e.title)}</a></li>` : "")).join("")}</ol></nav>`
    : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(meta.title)}</title><style>${CSS}</style></head><body>
<h1>${esc(meta.title)}</h1><p class="byline">by ${esc(meta.author)} · <a href="${esc(meta.url)}">${esc(meta.url)}</a></p>
${meta.summary ? `<p>${esc(meta.summary).replace(/\n/g, "<br>")}</p>` : ""}
${toc}
${entries.map(entryHtml).join("\n")}
</body></html>`;
}

export function download(name: string, data: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export const fileName = (title: string, ext: string) => `${title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 80) || "thread"}.${ext}`;

/** Opens the printable version; the browser's print dialog can save it as a PDF. */
export function printThread(meta: ExportMeta, entries: ExportEntry[]) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(buildHtml(meta, entries).replace("</body>", "<script>window.onload=()=>setTimeout(()=>print(),300)<\/script></body>"));
  w.document.close();
  return true;
}

/** Well-formed XHTML for an EPUB chapter. */
function toXhtml(title: string, bodyHtml: string) {
  const doc = document.implementation.createHTMLDocument(title);
  doc.body.innerHTML = bodyHtml;
  const body = [...doc.body.childNodes].map((n) => new XMLSerializer().serializeToString(n)).join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en">
<head><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>${body}</body></html>`;
}

export async function buildEpub(meta: ExportMeta, entries: ExportEntry[]): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const uid = `urn:uuid:${crypto.randomUUID()}`;
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
  zip.file(
    "META-INF/container.xml",
    `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
  );
  zip.file("OEBPS/style.css", CSS);
  const titlePage = `<h1>${esc(meta.title)}</h1><p class="byline">by ${esc(meta.author)}</p>${meta.summary ? `<p>${esc(meta.summary).replace(/\n/g, "<br/>")}</p>` : ""}<p class="byline">${esc(meta.url)}</p>`;
  zip.file("OEBPS/title.xhtml", toXhtml(meta.title, titlePage));
  const chapters = entries.map((e, i) => ({ id: `c${i}`, file: `c${i}.xhtml`, title: e.title || `Part ${i + 1}`, math: /data-type="(inline|block)-math"/.test(e.html) }));
  entries.forEach((e, i) => zip.file(`OEBPS/${chapters[i].file}`, toXhtml(chapters[i].title, entryHtml(e, i))));
  zip.file(
    "OEBPS/nav.xhtml",
    toXhtml("Contents", `<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>${chapters.map((c) => `<li><a href="${c.file}">${esc(c.title)}</a></li>`).join("")}</ol></nav>`),
  );
  const modified = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  zip.file(
    "OEBPS/content.opf",
    `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="uid">${uid}</dc:identifier><dc:title>${esc(meta.title)}</dc:title><dc:creator>${esc(meta.author)}</dc:creator>
<dc:language>en</dc:language><meta property="dcterms:modified">${modified}</meta>
${meta.summary ? `<dc:description>${esc(meta.summary)}</dc:description>` : ""}
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="css" href="style.css" media-type="text/css"/>
<item id="title" href="title.xhtml" media-type="application/xhtml+xml"/>
${chapters.map((c) => `<item id="${c.id}" href="${c.file}" media-type="application/xhtml+xml"${c.math ? ' properties="mathml"' : ""}/>`).join("\n")}
</manifest>
<spine><itemref idref="title"/><itemref idref="nav"/>${chapters.map((c) => `<itemref idref="${c.id}"/>`).join("")}</spine>
</package>`,
  );
  return zip.generateAsync({ type: "blob", mimeType: "application/epub+zip" });
}
