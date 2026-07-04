import React, { useState, useRef } from "react";

// ── shared helpers ──────────────────────────────────────────────────────────
const row = { display: "flex", gap: 8, alignItems: "center", marginBottom: 6 };
const inp = (extra = {}) => ({
  flex: 1, padding: "6px 9px", borderRadius: 7,
  border: "1px solid var(--border)", background: "var(--card-bg)",
  color: "var(--text-primary)", fontSize: 12, outline: "none",
  ...extra,
});
const addBtn = (onClick, label = "+ Add row") => (
  <button type="button" onClick={onClick}
    style={{ marginTop: 6, padding: "5px 12px", borderRadius: 7, border: "1px dashed var(--border)", background: "transparent", color: "#0891b2", cursor: "pointer", fontSize: 12 }}>
    {label}
  </button>
);
const delBtn = (onClick) => (
  <button type="button" onClick={onClick} aria-label="Remove"
    style={{ padding: "4px 8px", border: "none", background: "#fee2e2", color: "#dc2626", borderRadius: 6, cursor: "pointer", fontSize: 13, lineHeight: 1 }}>
    ×
  </button>
);
function SectionLabel({ children }) {
  return <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 8 }}>{children}</div>;
}

// ── NutritionEditor ─────────────────────────────────────────────────────────
// Edits labValues: { "Energy": "330 kcal", "Protein": "12g", ... }
export function NutritionEditor({ value = {}, onChange }) {
  const entries = Object.entries(value);
  const set = (oldKey, newKey, val) => {
    const next = { ...value };
    if (oldKey !== newKey) delete next[oldKey];
    next[newKey] = val;
    onChange(next);
  };
  const add    = () => onChange({ ...value, "": "" });
  const remove = (key) => { const n = { ...value }; delete n[key]; onChange(n); };

  return (
    <div>
      <SectionLabel>Nutrition / Lab Values</SectionLabel>
      {entries.map(([k, v], i) => (
        <div key={i} style={row}>
          <input placeholder="Nutrient" defaultValue={k}
            onBlur={e => set(k, e.target.value, v)}
            style={inp({ width: 130, flex: "none" })} />
          <input placeholder="Value (e.g. 330 kcal)" value={v}
            onChange={e => set(k, k, e.target.value)}
            style={inp()} />
          {delBtn(() => remove(k))}
        </div>
      ))}
      {addBtn(add, "+ Add nutrient")}
    </div>
  );
}

// ── ProcessingFlowEditor ─────────────────────────────────────────────────────
// Edits processingFlow: [{ step, description, temp?, duration? }, ...]
export function ProcessingFlowEditor({ value = [], onChange }) {
  const update = (i, field, v) => {
    const next = [...value];
    next[i] = { ...next[i], [field]: v };
    onChange(next);
  };
  const add    = () => onChange([...value, { step: "", description: "", temp: "", duration: "" }]);
  const remove = (i) => onChange(value.filter((_, idx) => idx !== i));
  const move   = (i, dir) => {
    const next = [...value];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      <SectionLabel>Processing Flow Steps</SectionLabel>
      {value.map((s, i) => (
        <div key={i} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px", marginBottom: 8 }}>
          <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 6 }}>
            <span style={{ background: "#0891b2", color: "#fff", borderRadius: "50%", width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{i + 1}</span>
            <input placeholder="Step name" value={s.step || ""}
              onChange={e => update(i, "step", e.target.value)} style={inp()} />
            <button type="button" onClick={() => move(i, -1)} style={{ ...inp({ flex: "none", width: 28, padding: "4px" }), cursor: "pointer" }} disabled={i === 0}>↑</button>
            <button type="button" onClick={() => move(i, 1)}  style={{ ...inp({ flex: "none", width: 28, padding: "4px" }), cursor: "pointer" }} disabled={i === value.length - 1}>↓</button>
            {delBtn(() => remove(i))}
          </div>
          <textarea placeholder="Description" value={s.description || ""}
            onChange={e => update(i, "description", e.target.value)}
            rows={2} style={{ ...inp({ width: "100%", resize: "vertical", marginBottom: 6, display: "block" }) }} />
          <div style={{ display: "flex", gap: 8 }}>
            <input placeholder="Temp (°C)" value={s.temp || ""} onChange={e => update(i, "temp", e.target.value)} style={inp()} />
            <input placeholder="Duration" value={s.duration || ""} onChange={e => update(i, "duration", e.target.value)} style={inp()} />
            <input placeholder="Equipment" value={s.equipment || ""} onChange={e => update(i, "equipment", e.target.value)} style={inp()} />
          </div>
        </div>
      ))}
      {addBtn(add, "+ Add step")}
    </div>
  );
}

// ── MicrobiologyEditor ───────────────────────────────────────────────────────
// Edits microbiology: { pathogens: [], spoilage: [], storage, aw, pH, ... }
export function MicrobiologyEditor({ value = {}, onChange }) {
  const set = (field, v) => onChange({ ...value, [field]: v });
  const addPathogen = () => set("pathogens", [...(value.pathogens || []), { name: "", limit: "", method: "" }]);
  const updPathogen = (i, f, v) => { const a = [...(value.pathogens || [])]; a[i] = { ...a[i], [f]: v }; set("pathogens", a); };
  const remPathogen = (i) => set("pathogens", (value.pathogens || []).filter((_, idx) => idx !== i));

  return (
    <div>
      <SectionLabel>Microbiology</SectionLabel>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 12 }}>
        {[["aw", "Water Activity (aw)"], ["pH", "pH Range"], ["storage", "Storage Conditions"]].map(([f, lbl]) => (
          <div key={f}>
            <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>{lbl}</div>
            <input value={value[f] || ""} onChange={e => set(f, e.target.value)} placeholder={lbl} style={inp()} />
          </div>
        ))}
      </div>
      <div style={{ marginBottom: 6, fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>Pathogen / Quality Criteria</div>
      {(value.pathogens || []).map((p, i) => (
        <div key={i} style={row}>
          <input placeholder="Organism" value={p.name || ""} onChange={e => updPathogen(i, "name", e.target.value)} style={inp()} />
          <input placeholder="Limit (e.g. <10 CFU/g)" value={p.limit || ""} onChange={e => updPathogen(i, "limit", e.target.value)} style={inp()} />
          <input placeholder="Method" value={p.method || ""} onChange={e => updPathogen(i, "method", e.target.value)} style={inp()} />
          {delBtn(() => remPathogen(i))}
        </div>
      ))}
      {addBtn(addPathogen, "+ Add criterion")}
    </div>
  );
}

// ── AdulterationEditor ───────────────────────────────────────────────────────
// Edits adulteration: [{ adulterant, test, indicator }, ...]
export function AdulterationEditor({ value = [], onChange }) {
  const update = (i, f, v) => { const n = [...value]; n[i] = { ...n[i], [f]: v }; onChange(n); };
  const add    = () => onChange([...value, { adulterant: "", test: "", indicator: "" }]);
  const remove = (i) => onChange(value.filter((_, idx) => idx !== i));

  return (
    <div>
      <SectionLabel>Adulteration Tests</SectionLabel>
      {value.map((a, i) => (
        <div key={i} style={row}>
          <input placeholder="Adulterant" value={a.adulterant || ""} onChange={e => update(i, "adulterant", e.target.value)} style={inp()} />
          <input placeholder="Test method" value={a.test || ""} onChange={e => update(i, "test", e.target.value)} style={inp()} />
          <input placeholder="Indicator / Result" value={a.indicator || ""} onChange={e => update(i, "indicator", e.target.value)} style={inp()} />
          {delBtn(() => remove(i))}
        </div>
      ))}
      {addBtn(add, "+ Add adulterant")}
    </div>
  );
}

// ── ImageUploader ─────────────────────────────────────────────────────────────
// For now: URL-based (paste or type). Drag-drop placeholder included for
// when a real file upload endpoint exists (just hook onChange to a fetch call).
export function ImageUploader({ value = "", onChange, extraImages = [], onExtraChange }) {
  const [drag, setDrag] = useState(false);
  const fileRef = useRef();

  const handleDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    // When a file-upload endpoint is available, read the file here and POST it:
    // const file = e.dataTransfer.files[0];
    // const url = await uploadFile(file); onChange(url);
    alert("File upload requires a backend endpoint. Paste an image URL for now.");
  };

  return (
    <div>
      <SectionLabel>Product Image</SectionLabel>
      {value && (
        <div style={{ marginBottom: 10 }}>
          <img src={value} alt="Product preview"
            style={{ width: "100%", maxHeight: 200, objectFit: "cover", borderRadius: 10, border: "1px solid var(--border)" }}
            onError={e => { e.target.style.display = "none"; }} />
        </div>
      )}
      <div
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${drag ? "#0891b2" : "var(--border)"}`,
          borderRadius: 10, padding: "20px 14px", textAlign: "center",
          marginBottom: 8, transition: "border-color .2s",
          background: drag ? "#0891b208" : "transparent",
        }}
      >
        <div style={{ fontSize: 24, marginBottom: 4 }}>🖼️</div>
        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
          Drag & drop image here (requires upload endpoint)<br />or paste a URL below
        </div>
      </div>
      <input value={value} onChange={e => onChange(e.target.value)}
        placeholder="https://images.unsplash.com/…" style={inp({ width: "100%", display: "block" })} />
      {onExtraChange && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 6 }}>Additional Image URLs</div>
          {(extraImages || []).map((url, i) => (
            <div key={i} style={row}>
              <input value={url} onChange={e => { const a = [...extraImages]; a[i] = e.target.value; onExtraChange(a); }} style={inp()} placeholder="Image URL" />
              {delBtn(() => onExtraChange(extraImages.filter((_, idx) => idx !== i)))}
            </div>
          ))}
          {addBtn(() => onExtraChange([...(extraImages || []), ""]), "+ Add image URL")}
        </div>
      )}
    </div>
  );
}

// ── ReferenceEditor ───────────────────────────────────────────────────────────
// Edits references: [{ title, url, year, source }, ...]
export function ReferenceEditor({ value = [], onChange }) {
  const update = (i, f, v) => { const n = [...value]; n[i] = { ...n[i], [f]: v }; onChange(n); };
  const add    = () => onChange([...value, { title: "", url: "", year: "", source: "" }]);
  const remove = (i) => onChange(value.filter((_, idx) => idx !== i));

  return (
    <div>
      <SectionLabel>References</SectionLabel>
      {value.map((r, i) => (
        <div key={i} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: "8px 10px", marginBottom: 6 }}>
          <div style={row}>
            <input placeholder="Title / Citation" value={r.title || ""} onChange={e => update(i, "title", e.target.value)} style={inp()} />
            {delBtn(() => remove(i))}
          </div>
          <div style={row}>
            <input placeholder="URL" value={r.url || ""} onChange={e => update(i, "url", e.target.value)} style={inp()} />
            <input placeholder="Year" value={r.year || ""} onChange={e => update(i, "year", e.target.value)} style={{ ...inp(), flex: "0 0 70px" }} />
            <input placeholder="Source / Journal" value={r.source || ""} onChange={e => update(i, "source", e.target.value)} style={inp()} />
          </div>
        </div>
      ))}
      {addBtn(add, "+ Add reference")}
    </div>
  );
}
