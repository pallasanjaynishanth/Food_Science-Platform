export default function ValidationReport({ errors = [], warnings = [], score }) {
  if (!errors.length && !warnings.length) return null;
  return (
    <div style={{ borderRadius: 10, overflow: "hidden", marginBottom: 16, border: "1px solid var(--border)" }}>
      {errors.length > 0 && (
        <div style={{ background: "#fee2e2", padding: "10px 14px", borderBottom: warnings.length ? "1px solid #fca5a5" : "none" }}>
          <div style={{ fontWeight: 700, fontSize: 12, color: "#991b1b", marginBottom: 6 }}>
            ✕ {errors.length} error{errors.length > 1 ? "s" : ""} — cannot save
          </div>
          {errors.map((e, i) => (
            <div key={i} style={{ fontSize: 12, color: "#7f1d1d", marginBottom: 2 }}>
              • <strong>{e.field}</strong>: {e.message}
            </div>
          ))}
        </div>
      )}
      {warnings.length > 0 && (
        <div style={{ background: "#fef3c7", padding: "10px 14px" }}>
          <div style={{ fontWeight: 700, fontSize: 12, color: "#92400e", marginBottom: 6 }}>
            ⚠ {warnings.length} warning{warnings.length > 1 ? "s" : ""}
            {score !== undefined && <span style={{ float: "right" }}>Completeness: {Math.max(0, score)}%</span>}
          </div>
          {warnings.map((w, i) => (
            <div key={i} style={{ fontSize: 12, color: "#78350f", marginBottom: 2 }}>
              • <strong>{w.field}</strong>: {w.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
