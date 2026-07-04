import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { useAdminProducts } from "../hooks/useAdminProducts.js";

const ACCENT = "#0891b2";

function Stat({ icon, label, value, sub, color = ACCENT, to }) {
  const inner = (
    <div style={{
      background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 12,
      padding: "18px 20px", display: "flex", alignItems: "flex-start", gap: 14,
      transition: "box-shadow .15s",
    }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,.08)"}
      onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
    >
      <div style={{ fontSize: 28, lineHeight: 1 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 26, fontWeight: 800, color }}>{value}</div>
        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-primary)", marginBottom: 2 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{sub}</div>}
      </div>
    </div>
  );
  return to ? <Link to={to} style={{ textDecoration: "none" }}>{inner}</Link> : inner;
}

function WarningBar({ icon, label, count, to }) {
  if (!count) return null;
  return (
    <Link to={to} style={{ textDecoration: "none" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: "#fef3c7", borderRadius: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 16 }}>{icon}</span>
        <span style={{ fontSize: 13, color: "#92400e", flex: 1 }}>{label}</span>
        <span style={{ background: "#f59e0b", color: "#fff", borderRadius: 99, padding: "2px 10px", fontSize: 11, fontWeight: 700 }}>{count}</span>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { products, loading } = useAdminProducts();

  const s = useMemo(() => {
    if (!products.length) return null;
    const total       = products.length;
    const noImage     = products.filter(p => !p.image && !p.images?.length).length;
    const noNutrition = products.filter(p => !p.labValues || !Object.keys(p.labValues || {}).length).length;
    const noScientific= products.filter(p => !p.scientificName).length;
    const noFssai     = products.filter(p => !p.fssai?.reference).length;
    const noOverview  = products.filter(p => !p.overview).length;
    const categories  = [...new Set(products.map(p => p.category).filter(Boolean))].length;
    const novaGroups  = [...new Set(products.map(p => p.nova).filter(Boolean))].sort();
    const novaCounts  = {};
    products.forEach(p => { if (p.nova) novaCounts[p.nova] = (novaCounts[p.nova] || 0) + 1; });
    const recent = [...products].filter(p => p._adminSavedAt)
      .sort((a, b) => new Date(b._adminSavedAt) - new Date(a._adminSavedAt)).slice(0, 6);
    return { total, noImage, noNutrition, noScientific, noFssai, noOverview, categories, novaGroups, novaCounts, recent };
  }, [products]);

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>Loading…</div>;

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontWeight: 800, fontSize: 22, marginBottom: 6 }}>Dashboard</h1>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Food Science Platform — {s?.total ?? 0} products in the database.
        </p>
      </div>

      {/* Primary stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 14, marginBottom: 28 }}>
        <Stat icon="🌾" label="Total Products"  value={s?.total ?? 0}       to="/admin/products" />
        <Stat icon="📂" label="Categories"       value={s?.categories ?? 0}  to="/admin/categories" />
        <Stat icon="🔢" label="NOVA Groups"      value={s?.novaGroups?.length ?? 0} />
        <Stat icon="🖼️" label="Missing Images"   value={s?.noImage ?? 0}    color={s?.noImage ? "#dc2626" : "#16a34a"} to="/admin/products" />
        <Stat icon="🧬" label="Missing Nutrition" value={s?.noNutrition ?? 0} color={s?.noNutrition ? "#f59e0b" : "#16a34a"} to="/admin/products" />
        <Stat icon="🏛️" label="Missing FSSAI"    value={s?.noFssai ?? 0}    color={s?.noFssai ? "#f59e0b" : "#16a34a"} to="/admin/products" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Completeness warnings */}
        <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, padding: "20px" }}>
          <h2 style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>⚠️ Completeness Warnings</h2>
          {s?.noImage     ? <WarningBar icon="🖼️" label="Products missing images"         count={s.noImage}      to="/admin/products" /> : null}
          {s?.noNutrition ? <WarningBar icon="🧬" label="Products missing nutrition data"  count={s.noNutrition}  to="/admin/products" /> : null}
          {s?.noScientific? <WarningBar icon="🔬" label="Products missing scientific name" count={s.noScientific} to="/admin/products" /> : null}
          {s?.noFssai     ? <WarningBar icon="🏛️" label="Products missing FSSAI reference" count={s.noFssai}     to="/admin/products" /> : null}
          {s?.noOverview  ? <WarningBar icon="📝" label="Products missing overview"        count={s.noOverview}   to="/admin/products" /> : null}
          {!s?.noImage && !s?.noNutrition && !s?.noScientific && !s?.noFssai && !s?.noOverview && (
            <div style={{ color: "#16a34a", fontSize: 13 }}>✓ All products look complete</div>
          )}
        </div>

        {/* NOVA distribution */}
        <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, padding: "20px" }}>
          <h2 style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>🔢 NOVA Distribution</h2>
          {[1,2,3,4].map(n => {
            const count = s?.novaCounts?.[n] || 0;
            const pct   = s?.total ? Math.round((count / s.total) * 100) : 0;
            const colors = { 1:"#16a34a", 2:"#d97706", 3:"#ea580c", 4:"#dc2626" };
            return (
              <div key={n} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
                  <span style={{ fontWeight: 600 }}>NOVA {n}</span>
                  <span style={{ color: "var(--text-secondary)" }}>{count} products ({pct}%)</span>
                </div>
                <div style={{ height: 8, background: "var(--bg-secondary)", borderRadius: 99 }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: colors[n], borderRadius: 99, transition: "width .5s" }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recently edited */}
      {s?.recent?.length > 0 && (
        <div style={{ marginTop: 20, background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, padding: "20px" }}>
          <h2 style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>🕐 Recently Edited</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 10 }}>
            {s.recent.map(p => (
              <Link key={p.slug} to={`/admin/products/${p.slug}/edit`} style={{ textDecoration: "none" }}>
                <div style={{ background: "var(--bg-secondary)", borderRadius: 10, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 22 }}>{p.icon || "🌾"}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{p.name?.split("(")[0].trim()}</div>
                    <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>
                      {new Date(p._adminSavedAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div style={{ marginTop: 20, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link to="/admin/products/new">
          <button style={{ padding: "10px 20px", background: ACCENT, color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
            + Add Product
          </button>
        </Link>
        <Link to="/admin/import">
          <button style={{ padding: "10px 20px", background: "transparent", color: ACCENT, border: `1px solid ${ACCENT}`, borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
            📥 Import Products
          </button>
        </Link>
        <Link to="/admin/ai-queue">
          <button style={{ padding: "10px 20px", background: "transparent", color: "#7c3aed", border: "1px solid #7c3aed", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
            🤖 AI Queue
          </button>
        </Link>
      </div>
    </div>
  );
}
