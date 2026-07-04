import React, { useRef, useCallback } from "react";
import { useImport } from "../hooks/useImport.js";
import { useAdminProducts } from "../hooks/useAdminProducts.js";
import { exportJSON, exportCSV, exportXLSX } from "../services/importExport.js";
import ValidationReport from "../components/ValidationReport.jsx";

const ACCENT = "#0891b2";
const dz = (drag) => ({
  border: `2px dashed ${drag ? ACCENT : "var(--border)"}`, borderRadius: 12,
  padding: "40px 20px", textAlign: "center", cursor: "pointer",
  background: drag ? "#0891b208" : "transparent", transition: "all .2s",
});

export default function ImportPage() {
  const { products, refresh } = useAdminProducts();
  const fileRef = useRef();
  const [drag,  setDrag]  = React.useState(false);
  const existingSlugs = products.map(p => p.slug);

  const onComplete = useCallback((n) => { refresh(); }, [refresh]);
  const { stage, parsed, valid, invalid, progress, error, parse, commit, reset } = useImport(onComplete);

  const handleFile = async (file) => { if (file) await parse(file, existingSlugs); };
  const onInput = (e) => handleFile(e.target.files[0]);
  const onDrop  = (e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]); };

  return (
    <div>
      <h1 style={{ fontWeight: 800, fontSize: 20, marginBottom: 6 }}>Import / Export</h1>
      <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 24 }}>
        Bulk-manage products. Import validates every row before saving. Export is always available.
      </p>

      {/* Export */}
      <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, padding: 20, marginBottom: 24 }}>
        <h2 style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>📤 Export All Products ({products.length})</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {[["JSON", () => exportJSON(products)], ["CSV", () => exportCSV(products)], ["XLSX", () => exportXLSX(products)]].map(([label, fn]) => (
            <button key={label} onClick={fn}
              style={{ padding: "9px 18px", border: `1px solid ${ACCENT}`, background: "transparent", color: ACCENT, borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
              ⬇ Export {label}
            </button>
          ))}
        </div>
      </div>

      {/* Import */}
      <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
        <h2 style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>📥 Import Products</h2>

        {stage === "idle" && (
          <>
            <div style={dz(drag)}
              onDragOver={e => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
            >
              <div style={{ fontSize: 36, marginBottom: 8 }}>📂</div>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>Drop file or click to browse</div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>Supports .json, .csv, .xlsx</div>
            </div>
            <input ref={fileRef} type="file" accept=".json,.csv,.xlsx,.xls" onChange={onInput} style={{ display: "none" }} />
          </>
        )}

        {stage === "parsing" && <div style={{ textAlign: "center", padding: 40 }}>Parsing file…</div>}

        {error && (
          <div style={{ background: "#fee2e2", borderRadius: 8, padding: 14, color: "#991b1b", fontSize: 13 }}>
            ✕ {error} <button onClick={reset} style={{ marginLeft: 10, textDecoration: "underline", background: "none", border: "none", color: "#991b1b", cursor: "pointer" }}>Try again</button>
          </div>
        )}

        {stage === "preview" && (
          <div>
            <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
              <div style={{ background: "#dcfce7", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 700, color: "#15803d" }}>✓ {valid.length} valid</div>
              {invalid.length > 0 && <div style={{ background: "#fee2e2", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 700, color: "#dc2626" }}>✕ {invalid.length} invalid</div>}
            </div>

            {invalid.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Validation Errors</div>
                <div style={{ maxHeight: 200, overflowY: "auto", fontSize: 12 }}>
                  {invalid.slice(0, 20).map((inv, i) => (
                    <div key={i} style={{ background: "#fff1f2", borderRadius: 8, padding: "8px 12px", marginBottom: 6 }}>
                      <strong>Row {inv.row}: {inv.data?.name || "(no name)"}</strong>
                      {inv.errors.map((e, j) => <div key={j} style={{ color: "#dc2626" }}>• {e.field}: {e.message}</div>)}
                    </div>
                  ))}
                  {invalid.length > 20 && <div style={{ color: "var(--text-secondary)", fontSize: 11 }}>…and {invalid.length - 20} more</div>}
                </div>
              </div>
            )}

            {valid.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Preview (first 5 valid rows)</div>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: "var(--bg-secondary)" }}>
                        {["Name", "Slug", "NOVA", "Category"].map(h => (
                          <th key={h} style={{ padding: "6px 10px", textAlign: "left", borderBottom: "1px solid var(--border)", fontWeight: 700, color: "var(--text-secondary)", fontSize: 11 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {valid.slice(0, 5).map((p, i) => (
                        <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "6px 10px" }}>{p.name}</td>
                          <td style={{ padding: "6px 10px", fontFamily: "monospace", color: "var(--text-secondary)" }}>{p.slug}</td>
                          <td style={{ padding: "6px 10px" }}>{p.nova}</td>
                          <td style={{ padding: "6px 10px" }}>{p.category}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {valid.length > 5 && <div style={{ fontSize: 11, color: "var(--text-secondary)", padding: "6px 10px" }}>…and {valid.length - 5} more valid products</div>}
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={reset} style={{ padding: "9px 18px", border: "1px solid var(--border)", background: "transparent", color: "var(--text-secondary)", borderRadius: 8, cursor: "pointer", fontSize: 13 }}>Cancel</button>
              {valid.length > 0 && (
                <button onClick={commit} style={{ padding: "9px 18px", background: "#16a34a", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
                  ✓ Import {valid.length} products
                </button>
              )}
            </div>
          </div>
        )}

        {stage === "importing" && (
          <div style={{ textAlign: "center", padding: 30 }}>
            <div style={{ fontWeight: 700, marginBottom: 10 }}>Importing… {progress}%</div>
            <div style={{ height: 8, background: "var(--bg-secondary)", borderRadius: 99, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${progress}%`, background: "#16a34a", transition: "width .3s" }} />
            </div>
          </div>
        )}

        {stage === "done" && (
          <div style={{ textAlign: "center", padding: 30 }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>✅</div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Import complete!</div>
            <button onClick={reset} style={{ marginTop: 14, padding: "9px 18px", background: ACCENT, color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>Import more</button>
          </div>
        )}
      </div>
    </div>
  );
}
