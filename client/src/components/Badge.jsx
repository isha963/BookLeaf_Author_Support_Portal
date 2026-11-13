// type: "status" | "priority"
export default function Badge({ type, value }) {
  if (!value) return <span className="badge">—</span>;

  const slug = String(value).toLowerCase().replace(/\s+/g, "-");

  return <span className={`badge ${type}-${slug}`}>{value}</span>;
}
