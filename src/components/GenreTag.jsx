export default function GenreTag({ genre }) {
  if (!genre) return null;
  return (
    <span className="genre-tag">
      <i style={{ background: genre.color }} />
      {genre.name}
    </span>
  );
}

export function StatusBadge({ status, label }) {
  return <span className={`status-badge st-${status}`}>{label}</span>;
}
