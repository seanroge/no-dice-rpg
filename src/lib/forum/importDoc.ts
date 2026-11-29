/**
 * Import a document into the editor: Word (.docx), web pages (.html),
 * Markdown (.md) or plain text (.txt). The result still goes through the
 * post sanitizer, so only supported formatting survives.
 */
export const IMPORT_ACCEPT = ".docx,.html,.htm,.md,.markdown,.txt";

const escape = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

export async function importDocument(file: File): Promise<{ html: string; notes: string[] }> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const res = await mammoth.convertToHtml(
      { arrayBuffer: await file.arrayBuffer() },
      {
        styleMap: ["p[style-name='Title'] => h1:fresh", "p[style-name='Subtitle'] => h2:fresh", "p[style-name='Quote'] => blockquote:fresh", "u => u", "strike => s"],
        convertImage: mammoth.images.imgElement(async (img) => ({ src: `data:${img.contentType};base64,${await img.readAsBase64String()}` })),
      },
    );
    const notes = [...new Set(res.messages.filter((m) => m.type === "warning").map((m) => m.message))].slice(0, 5);
    return { html: res.value, notes };
  }
  const text = await file.text();
  if (name.endsWith(".html") || name.endsWith(".htm")) {
    const body = new DOMParser().parseFromString(text, "text/html").body;
    return { html: body.innerHTML, notes: [] };
  }
  if (name.endsWith(".md") || name.endsWith(".markdown")) {
    const { marked } = await import("marked");
    return { html: await marked.parse(text, { gfm: true }), notes: [] };
  }
  if (name.endsWith(".txt")) {
    const html = text
      .replace(/\r\n?/g, "\n")
      .split(/\n{2,}/)
      .map((p) => `<p>${escape(p).replace(/\n/g, "<br>")}</p>`)
      .join("");
    return { html, notes: [] };
  }
  throw new Error("That file type can't be imported. Use .docx, .html, .md, or .txt.");
}
