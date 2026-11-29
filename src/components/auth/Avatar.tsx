type Props = {
  name?: string;
  url?: string;
  color?: string;
  /** Logged-out visitor: shows a hooded silhouette. */
  anonymous?: boolean;
  size?: number; // px
  className?: string;
};

export default function Avatar({ name, url, color = "#8a8f98", anonymous, size = 36, className = "" }: Props) {
  const style = { width: size, height: size };
  const base = `inline-grid shrink-0 place-items-center overflow-hidden rounded-full ${className}`;

  if (anonymous) {
    return (
      <span className={`${base} border border-dashed border-muted/60 bg-surface-2 text-muted`} style={style} aria-hidden>
        <svg viewBox="0 0 24 24" className="h-3/5 w-3/5" fill="currentColor">
          <path d="M12 2a6 6 0 0 0-6 6v2.5a6 6 0 0 0 12 0V8a6 6 0 0 0-6-6Zm-2.5 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm5 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2ZM4 21c0-3.3 3.6-5.5 8-5.5s8 2.2 8 5.5v1H4v-1Z" />
        </svg>
      </span>
    );
  }

  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- user-uploaded data/S3 URL
    return <img src={url} alt="" className={`${base} object-cover`} style={style} />;
  }

  const initials = (name ?? "?")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <span
      className={`${base} font-semibold text-white`}
      style={{ ...style, background: color, fontSize: size * 0.4 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
