import React from "react";

// ── Shared style helpers ────────────────────────────────────────────────────
const baseInput = {
  width: "100%", padding: "8px 10px", borderRadius: 8,
  border: "1px solid var(--border)", background: "var(--card-bg)",
  color: "var(--text-primary)", fontSize: 13, boxSizing: "border-box",
  outline: "none", transition: "border-color .15s",
};
const labelStyle = {
  display: "block", fontSize: 12, fontWeight: 700,
  color: "var(--text-secondary)", marginBottom: 5, letterSpacing: 0.3,
  textTransform: "uppercase",
};
const errorStyle = { fontSize: 11, color: "#dc2626", marginTop: 4 };
const hintStyle  = { fontSize: 11, color: "var(--text-secondary)", marginTop: 4 };

function FieldWrap({ label, required, error, hint, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && (
        <label style={labelStyle}>
          {label}{required && <span style={{ color: "#dc2626" }}> *</span>}
        </label>
      )}
      {children}
      {error && <div style={errorStyle}>⚠ {error}</div>}
      {!error && hint && <div style={hintStyle}>{hint}</div>}
    </div>
  );
}

// ── TextInput ───────────────────────────────────────────────────────────────
export function TextInput({ label, value, onChange, placeholder, required, error, hint, type = "text", disabled, monospace }) {
  return (
    <FieldWrap label={label} required={required} error={error} hint={hint}>
      <input
        type={type}
        value={value ?? ""}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={label}
        aria-invalid={!!error}
        style={{
          ...baseInput,
          fontFamily: monospace ? "monospace" : "inherit",
          borderColor: error ? "#dc2626" : "var(--border)",
          opacity: disabled ? 0.6 : 1,
        }}
        onFocus={e => e.target.style.borderColor = error ? "#dc2626" : "#0891b2"}
        onBlur={e  => e.target.style.borderColor = error ? "#dc2626" : "var(--border)"}
      />
    </FieldWrap>
  );
}

// ── Select ──────────────────────────────────────────────────────────────────
export function Select({ label, value, onChange, options = [], placeholder, required, error, hint, disabled }) {
  // options: string[] | { value, label }[]
  const normalized = options.map(o => typeof o === "string" ? { value: o, label: o } : o);
  return (
    <FieldWrap label={label} required={required} error={error} hint={hint}>
      <select
        value={value ?? ""}
        onChange={e => onChange(e.target.value)}
        disabled={disabled}
        aria-label={label}
        aria-invalid={!!error}
        style={{
          ...baseInput,
          cursor: disabled ? "not-allowed" : "pointer",
          borderColor: error ? "#dc2626" : "var(--border)",
        }}
        onFocus={e => e.target.style.borderColor = "#0891b2"}
        onBlur={e  => e.target.style.borderColor = error ? "#dc2626" : "var(--border)"}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {normalized.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </FieldWrap>
  );
}

// ── RichTextarea ─────────────────────────────────────────────────────────────
export function RichTextarea({ label, value, onChange, placeholder, required, error, hint, rows = 4 }) {
  return (
    <FieldWrap label={label} required={required} error={error} hint={hint}>
      <textarea
        value={value ?? ""}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        aria-label={label}
        style={{
          ...baseInput,
          resize: "vertical",
          lineHeight: 1.6,
          borderColor: error ? "#dc2626" : "var(--border)",
        }}
        onFocus={e => e.target.style.borderColor = "#0891b2"}
        onBlur={e  => e.target.style.borderColor = error ? "#dc2626" : "var(--border)"}
      />
    </FieldWrap>
  );
}

// ── TagInput ─────────────────────────────────────────────────────────────────
export function TagInput({ label, value = [], onChange, placeholder = "Type and press Enter…", hint, error }) {
  const [input, setInput] = React.useState("");

  const add = () => {
    const v = input.trim().toLowerCase();
    if (v && !value.includes(v)) onChange([...value, v]);
    setInput("");
  };
  const remove = tag => onChange(value.filter(t => t !== tag));
  const onKey  = e => {
    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
    if (e.key === "Backspace" && !input && value.length) remove(value[value.length - 1]);
  };

  return (
    <FieldWrap label={label} error={error} hint={hint}>
      <div
        style={{
          ...baseInput, display: "flex", flexWrap: "wrap", gap: 4, minHeight: 38,
          alignItems: "center", cursor: "text", padding: "4px 8px",
        }}
        onClick={e => e.currentTarget.querySelector("input")?.focus()}
      >
        {value.map(tag => (
          <span key={tag} style={{
            background: "#0891b215", color: "#0891b2", border: "1px solid #0891b230",
            borderRadius: 99, padding: "2px 8px", fontSize: 11, fontWeight: 600,
            display: "flex", alignItems: "center", gap: 4,
          }}>
            {tag}
            <button
              type="button" onClick={() => remove(tag)} aria-label={`Remove ${tag}`}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#0891b2", fontSize: 12, padding: 0 }}
            >×</button>
          </span>
        ))}
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKey}
          onBlur={add}
          placeholder={value.length ? "" : placeholder}
          style={{ border: "none", outline: "none", background: "transparent", fontSize: 12, minWidth: 100, flex: 1, color: "var(--text-primary)" }}
        />
      </div>
    </FieldWrap>
  );
}
