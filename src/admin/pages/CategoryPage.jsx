// CategoryPage.jsx
import React, { useState, useMemo } from "react";
import { useAdminProducts } from "../hooks/useAdminProducts.js";
import { TextInput, Select } from "../components/forms/TextInput.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";

const ACCENT = "#0891b2";

export function CategoryPage() {
  const { products } = useAdminProducts();
  const [newCat,    setNewCat]    = useState("");
  const [newSub,    setNewSub]    = useState({ cat: "", sub: "" });
  const [savedCats, setSavedCats] = useState(() => {
    try { return JSON.parse(localStorage.getItem("fsp_admin_categories") || "[]"); } catch { return []; }
  });

  const categorySummary = useMemo(() => {
    const map = {};
    products.forEach(p => {
      if (!p.category) return;
      if (!map[p.category]) map[p.category] = { count: 0, subs: new Set() };
      map[p.category].count++;
      if (p.subcategory) map[p.category].subs.add(p.subcategory);
    });
    savedCats.forEach(c => { if (!map[c]) map[c] = { count: 0, subs: new Set() }; });
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
  }, [products, savedCats]);

  const addCat = () => {
    const v = newCat.trim();
    if (!v || savedCats.includes(v)) return;
    const updated = [...savedCats, v];
    setSavedCats(updated);
    localStorage.setItem("fsp_admin_categories", JSON.stringify(updated));
    setNewCat("");
  };

  return (
    <div>
      <h1 style={{ fontWeight: 800, fontSize: 20, marginBottom: 20 }}>Categories</h1>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 20 }}>
        {/* Table */}
        <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "var(--bg-secondary)" }}>
                {["Category", "Products", "Subcategories"].map(h => (
                  <th key={h} style={{ padding: "9px 14px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", borderBottom: "2px solid var(--border)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categorySummary.map(([cat, info]) => (
                <tr key={cat} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "9px 14px", fontWeight: 600 }}>{cat}</td>
                  <td style={{ padding: "9px 14px", color: "var(--text-secondary)" }}>{info.count}</td>
                  <td style={{ padding: "9px 14px", color: "var(--text-secondary)", fontSize: 11 }}>{[...info.subs].join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Add form */}
        <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
          <h2 style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Add Category</h2>
          <TextInput label="Category Name" value={newCat} onChange={setNewCat} placeholder="e.g. Functional Foods" />
          <button onClick={addCat} style={{ padding: "8px 16px", background: ACCENT, color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700, width: "100%" }}>
            + Add Category
          </button>
          <div style={{ marginTop: 20 }}>
            <h3 style={{ fontWeight: 700, fontSize: 13, marginBottom: 10 }}>Custom Categories</h3>
            {savedCats.length === 0 && <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>None added yet.</div>}
            {savedCats.map(c => (
              <div key={c} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid var(--border)", fontSize: 13 }}>
                {c}
                <button onClick={() => { const u = savedCats.filter(x => x !== c); setSavedCats(u); localStorage.setItem("fsp_admin_categories", JSON.stringify(u)); }}
                  style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer", fontSize: 16 }}>×</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
