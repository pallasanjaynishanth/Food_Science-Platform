export default function ConfirmDialog({ open, title, message, onConfirm, onCancel, danger = true }) {
  if (!open) return null;
  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
      onClick={onCancel}
      role="dialog" aria-modal="true" aria-labelledby="confirm-title"
    >
      <div
        style={{ background: "var(--card-bg)", borderRadius: 14, padding: "24px 28px", maxWidth: 420, width: "100%", boxShadow: "0 20px 60px rgba(0,0,0,.3)" }}
        onClick={e => e.stopPropagation()}
      >
        <div id="confirm-title" style={{ fontWeight: 800, fontSize: 16, marginBottom: 10 }}>{title}</div>
        <div style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 22, lineHeight: 1.5 }}>{message}</div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button onClick={onCancel}
            style={{ padding: "8px 18px", border: "1px solid var(--border)", borderRadius: 8, background: "transparent", color: "var(--text-primary)", cursor: "pointer", fontSize: 13 }}>
            Cancel
          </button>
          <button onClick={onConfirm} autoFocus
            style={{ padding: "8px 18px", border: "none", borderRadius: 8, background: danger ? "#dc2626" : "#16a34a", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
            {danger ? "Delete" : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
