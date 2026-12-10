export default function Avatar({
  url,
  name,
  size = 24,
}: {
  url?: string | null;
  name?: string | null;
  size?: number;
}) {
  const style = { width: size, height: size };
  if (url) {
    return <img src={url} alt="" style={style} className="inline-block shrink-0 rounded-full object-cover align-middle" />;
  }
  return (
    <span
      style={{ ...style, fontSize: Math.round(size * 0.5) }}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-violet-500/30 align-middle font-semibold text-violet-200"
    >
      {(name || "?").charAt(0).toUpperCase()}
    </span>
  );
}