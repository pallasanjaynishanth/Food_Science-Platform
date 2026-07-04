import React, { useState, useMemo, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAdminProducts } from "../hooks/useAdminProducts.js";
import { useDebouncedValue } from "../../hooks/useDebouncedValue.js";
import { useProgressiveList } from "../../hooks/useProgressiveList.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { exportJSON, exportCSV } from "../services/importExport.js";

const NOVA_COLOR = { 1:"#16a34a", 2:"#d97706", 3:"#ea580c", 4:"#dc2626" };

function Badge({ n }) {
  const c = NOVA_COLOR[n] || "#64748b";
  return <span style={{ background: `${c}18`, color: c, border: `1px solid ${c}30`, borderRadius: 99, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>N{n}</span>;
}
function Check({ ok }) {
  return <span style={{ color: ok ? "#16a34a" : "#dc2626", fontSize: 14 }}>{ok ? "✓" : "✕"}</span>;
}

export default function ProductListPage() {
  const { products, loading, remove, duplicate, refresh } = useAdminProducts();
  const navigate    = useNavigate();
  const [search,    setSearch]    = useState("");
  const [novaF,     setNovaF]     = useState("");
  const [catF,      setCatF]      = useState("");
  const [sortField, setSortField] = useState("name");
  const [sortDir,   setSortDir]   = useState(1);
  const [confirm,   setConfirm]   = useState(null); // { slug, name }
  const [selected,  setSelected]  = useState(new Set());
  const dq = useDebouncedValue(search, 200);

  const categories = useMemo(() =>
    ["", ...new Set(products.map(p => p.category).filter(Boolean))].sort(),
    [products]
  );

  const filtered = useMemo(() => {
    let res = products;
    if (dq.length >= 2) {
      const q = dq.toLowerCase();
      res = res.filter(p =>
        [p.name, p.scientificName, p.category, p.slug, ...(p.tags || []), ...(p.keywords || [])]
          .filter(Boolean).some(f => f.toLowerCase().includes(q))
      );
    }
    if (novaF) res = res.filter(p => String(p.nova) === novaF);
    if (catF)  res = res.filter(p => p.category === catF);
    return [...res].sort((a, b) => {
      const va = a[sortField] ?? "";
      const vb = b[sortField] ?? "";
      return String(va).localeCompare(String(vb)) * sortDir;
    });
  }, [products, dq, novaF, catF, sortField, sortDir]);

  const { visibleItems, sentinelRef, hasMore } = useProgressiveList(filtered, 50);

  const toggleSort = (field) => {
    if (sortField === field) setSortDir(d => d * -1);
    else { setSortField(field); setSortDir(1); }
  };
  const thStyle = (field) => ({
    padding: "9px 12px", fontSize: 11, fontWeight: 700, textAlign: "left",
    textTransform: "uppercase", letterSpacing: 0.4,
    cursor: "pointer", userSelect: "none", whiteSpace: "nowrap",
    borderBottom: "2px solid var(--border)",
    color: field && sortField === field ? "#0891b2" : "var(--text-secondary)",
  });
  const th = (label, field) => (
    <th style={thStyle(field)} onClick={() => toggleSort(field)}>
      {label} {sortField === field ? (sortDir === 1 ? "↑" : "↓") : ""}
    </th>
  );

  const handleDelete = useCallback(async () => {
    if (!confirm) return;
    await remove(confirm.slug);
    setConfirm(null);
  }, [confirm, remove]);

  const handleDuplicate = useCallback(async (product) => {
    const res = await duplicate(product);
    if (res.ok) navigate(`/admin/products/${res.product.slug}/edit`);
  }, [duplicate, navigate]);

  const toggleSelect = (slug) => setSelected(s => {
    const n = new Set(s);
    n.has(slug) ? n.delete(slug) : n.add(slug);
    return n;
  });
  const selectAll = () => setSelected(new Set(filtered.map(p => p.slug)));
  const clearSel  = () => setSelected(new Set());

  const exportSelected = () => {
    const toExport = products.filter(p => selected.size ? selected.has(p.slug) : true);
    exportJSON(toExport, "products-export.json");
  };

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}>Loading products…</div>;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontWeight: 800, fontSize: 20, marginBottom: 4 }}>Products</h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>{products.length} total · {filtered.length} filtered</p>
        </div>
        <div style={{ flex: 1 }} />
        <button onClick={() => exportJSON(products.filter(p => selected.size ? selected.has(p.slug) : true))} style={outBtn}>⬇ JSON</button>
        <button onClick={() => exportCSV(products.filter(p => selected.size ? selected.has(p.slug) : true))} style={outBtn}>⬇ CSV</button>
        <Link to="/admin/products/new">
          <button style={primaryBtn}>+ Add Product</button>
        </Link>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 2, minWidth: 200 }}>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search products, tags, categories…"
            style={{ ...filterInput, paddingLeft: 32 }} />
          <span style={{ position: "absolute", left: 10, top: 8, fontSize: 14, color: "var(--text-secondary)" }}>🔍</span>
        </div>
        <select value={novaF} onChange={e => setNovaF(e.target.value)} style={filterInput}>
          <option value="">All NOVA</option>
          {[1,2,3,4].map(n => <option key={n} value={n}>NOVA {n}</option>)}
        </select>
        <select value={catF} onChange={e => setCatF(e.target.value)} style={filterInput}>
          <option value="">All Categories</option>
          {categories.filter(Boolean).map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        {(search || novaF || catF) && (
          <button onClick={() => { setSearch(""); setNovaF(""); setCatF(""); }} style={outBtn}>Clear</button>
        )}
      </div>

      {/* Bulk actions bar */}
      {selected.size > 0 && (
        <div style={{ background: "#0891b215", border: "1px solid #0891b240", borderRadius: 8, padding: "8px 14px", marginBottom: 12, display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>{selected.size} selected</span>
          <button onClick={exportSelected} style={outBtn}>⬇ Export selected</button>
          <button onClick={clearSel} style={{ ...outBtn, color: "var(--text-secondary)" }}>Clear</button>
        </div>
      )}

      {/* Table */}
      <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "var(--bg-secondary)" }}>
                <th style={{ ...thStyle(""), width: 40 }}>
                  <input type="checkbox" onChange={e => e.target.checked ? selectAll() : clearSel()}
                    checked={selected.size === filtered.length && filtered.length > 0} aria-label="Select all" />
                </th>
                {th("Product", "name")}
                {th("NOVA", "nova")}
                {th("Category", "category")}
                <th style={thStyle("")}>Img</th>
                <th style={thStyle("")}>Nutr</th>
                <th style={thStyle("")}>FSSAI</th>
                <th style={{ ...thStyle(""), textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map(p => (
                <tr key={p.slug} style={{ borderBottom: "1px solid var(--border)" }}
                  onMouseEnter={e => e.currentTarget.style.background = "var(--bg-secondary)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  <td style={{ padding: "9px 12px" }}>
                    <input type="checkbox" checked={selected.has(p.slug)} onChange={() => toggleSelect(p.slug)} aria-label={`Select ${p.name}`} />
                  </td>
                  <td style={{ padding: "9px 12px" }}>
                    <div style={{ fontWeight: 700 }}>{p.icon || "🌾"} {p.name?.split("(")[0].trim()}</div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)", fontStyle: "italic" }}>{p.slug}</div>
                  </td>
                  <td style={{ padding: "9px 12px" }}><Badge n={p.nova} /></td>
                  <td style={{ padding: "9px 12px", fontSize: 12, color: "var(--text-secondary)" }}>{p.category || "—"}</td>
                  <td style={{ padding: "9px 12px" }}><Check ok={!!(p.image || p.images?.length)} /></td>
                  <td style={{ padding: "9px 12px" }}><Check ok={!!(p.labValues && Object.keys(p.labValues || {}).length)} /></td>
                  <td style={{ padding: "9px 12px" }}><Check ok={!!p.fssai?.reference} /></td>
                  <td style={{ padding: "9px 12px", textAlign: "right" }}>
                    <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                      <Link to={`/product/${p.slug}`} target="_blank">
                        <button title="Preview" style={iconBtn}>👁</button>
                      </Link>
                      <Link to={`/admin/products/${p.slug}/edit`}>
                        <button title="Edit" style={iconBtn}>✏️</button>
                      </Link>
                      <button title="Duplicate" onClick={() => handleDuplicate(p)} style={iconBtn}>⧉</button>
                      <button title="Delete" onClick={() => setConfirm({ slug: p.slug, name: p.name })} style={{ ...iconBtn, color: "#dc2626" }}>🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr><td colSpan={8} style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>No products found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {hasMore && <div ref={sentinelRef} style={{ height: 1 }} />}
        {filtered.length > 0 && (
          <div style={{ padding: "10px 16px", fontSize: 12, color: "var(--text-secondary)", borderTop: "1px solid var(--border)" }}>
            Showing {visibleItems.length} of {filtered.length} products
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!confirm}
        title="Delete Product"
        message={`Are you sure you want to delete "${confirm?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

const filterInput = { padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 8, background: "var(--card-bg)", color: "var(--text-primary)", fontSize: 13, outline: "none" };
const primaryBtn  = { padding: "9px 18px", background: "#0891b2", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 };
const outBtn      = { padding: "7px 14px", background: "transparent", color: "#0891b2", border: "1px solid #0891b240", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 600 };
const iconBtn     = { padding: "5px 9px", background: "var(--bg-secondary)", border: "1px solid var(--border)", borderRadius: 7, cursor: "pointer", fontSize: 14 };
