/**
 * Media embeds. Only these providers are allowed, and the embed HTML is
 * always built here from a validated id — never taken from the post — so a
 * post can't smuggle in an arbitrary iframe.
 */
export type EmbedKind = "youtube" | "vimeo" | "spotify" | "video" | "audio";

const YT_ID = /^[\w-]{11}$/;
const VIMEO_ID = /^\d{5,12}$/;
const SPOTIFY = /^(track|album|playlist|episode|show|artist)\/[A-Za-z0-9]{10,40}$/;
const VIDEO_URL = /^https:\/\/[^\s"'<>]+\.(mp4|webm|ogv)(\?[^\s"'<>]*)?$/i;
const AUDIO_URL = /^https:\/\/[^\s"'<>]+\.(mp3|ogg|oga|wav|m4a|flac)(\?[^\s"'<>]*)?$/i;

/** Work out what a pasted link is. Returns null if it isn't a supported media link. */
export function parseMediaUrl(raw: string): { kind: EmbedKind; src: string } | null {
  const url = raw.trim();
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  if (host === "youtu.be") {
    const id = u.pathname.slice(1, 12);
    return YT_ID.test(id) ? { kind: "youtube", src: id } : null;
  }
  if (host === "youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com") {
    const id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1] ?? "";
    return YT_ID.test(id) ? { kind: "youtube", src: id } : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = u.pathname.match(/(\d{5,12})/)?.[1] ?? "";
    return VIMEO_ID.test(id) ? { kind: "vimeo", src: id } : null;
  }
  if (host === "open.spotify.com") {
    const path = u.pathname.replace(/^\/(intl-[a-z]+\/)?(embed\/)?/, "");
    return SPOTIFY.test(path) ? { kind: "spotify", src: path } : null;
  }
  if (VIDEO_URL.test(url)) return { kind: "video", src: url };
  if (AUDIO_URL.test(url)) return { kind: "audio", src: url };
  return null;
}

const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/** The playable HTML for an embed, or null if the stored values don't validate. */
export function embedHtml(kind: string, src: string): string | null {
  switch (kind) {
    case "youtube":
      return YT_ID.test(src)
        ? `<iframe src="https://www.youtube-nocookie.com/embed/${src}" title="YouTube video" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
        : null;
    case "vimeo":
      return VIMEO_ID.test(src)
        ? `<iframe src="https://player.vimeo.com/video/${src}?dnt=1" title="Vimeo video" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>`
        : null;
    case "spotify":
      return SPOTIFY.test(src)
        ? `<iframe class="embed-audio" src="https://open.spotify.com/embed/${src}" title="Spotify" loading="lazy" allow="encrypted-media"></iframe>`
        : null;
    case "video":
      return VIDEO_URL.test(src) ? `<video controls preload="metadata" src="${attr(src)}"></video>` : null;
    case "audio":
      return AUDIO_URL.test(src) ? `<audio controls preload="metadata" src="${attr(src)}"></audio>` : null;
    default:
      return null;
  }
}
