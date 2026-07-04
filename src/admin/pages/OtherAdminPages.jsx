import React, { useState } from "react";
import { useAdminProducts } from "../hooks/useAdminProducts.js";
import { adminAdapter } from "../services/adminProductService.js";

// ── shared styles ────────────────────────────────────────────────────────────
const card = { background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, padding: 20, marginBottom: 16 };

// ── NOVA PAGE ─────────────────────────────────────────────────────────────────
const NOVA_DATA = [
  { nova: 1, label: "Unprocessed / Minimally Processed", color: "#16a34a", icon: "🌿", desc: "Natural foods with no or minimal industrial processing. Examples: fresh fruits, vegetables, eggs, plain milk." },
  { nova: 2, label: "Processed Culinary Ingredients",    color: "#d97706", icon: "🫒", desc: "Substances extracted from NOVA 1 foods and used in kitchens. Examples: oils, butter, sugar, salt, flour." },
  { nova: 3, label: "Processed Foods",                   color: "#ea580c", icon: "🥫", desc: "Products made by adding NOVA 2 ingredients to NOVA 1 foods. Examples: canned tomatoes, cheese, cured meats." },
  { nova: 4, label: "Ultra-Processed Foods",             color: "#dc2626", icon: "🍟", desc: "Industrial formulations with 5+ ingredients including additives not used in home cooking." },
];

export function NovaPage() {
  const { products } = useAdminProducts();
  const counts = products.reduce((acc, p) => { acc[p.nova] = (acc[p.nova] || 0) + 1; return acc; }, {});
  return (
    <div>
      <h1 style={{ fontWeight: 800, fontSize: 20, marginBottom: 6 }}>NOVA Groups</h1>
      <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 20 }}>
        The NOVA classification groups food products by degree of industrial processing.
      </p>
      {NOVA_DATA.map(n => (
        <div key={n.nova} style={{ ...card, borderLeft: `4px solid ${n.color}` }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
            <div style={{ fontSize: 32 }}>{n.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 15 }}>NOVA {n.nova}</span>
                <span style={{ fontWeight: 700, fontSize: 13, color: n.color }}>{n.label}</span>
                <span style={{ marginLeft: "auto", background: `${n.color}18`, color: n.color, borderRadius: 99, padding: "2px 12px", fontSize: 12, fontWeight: 700 }}>
                  {counts[n.nova] || 0} products
                </span>
              </div>
              <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>{n.desc}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── IMAGE MANAGER ─────────────────────────────────────────────────────────────
export function ImageManagerPage() {
  const { products } = useAdminProducts();
  const [filter, setFilter] = useState("all");
  const withImage    = products.filter(p => p.image || p.images?.length);
  const withoutImage = products.filter(p => !p.image && !p.images?.length);
  const shown = filter === "missing" ? withoutImage : filter === "has" ? withImage : products;

  return (
    <div>
      <h1 style={{ fontWeight: 800, fontSize: 20, marginBottom: 6 }}>Image Manager</h1>
      <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 16 }}>
        {withImage.length} products have images · {withoutImage.length} missing images.
      </p>
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {[["all","All"],["has","Has Image"],["missing","Missing Image"]].map(([v,l]) => (
          <button key={v} onClick={() => setFilter(v)}
            style={{ padding: "6px 14px", borderRadius: 99, border: `1px solid ${filter===v?"#0891b2":"var(--border)"}`, background: filter===v?"#0891b2":"transparent", color: filter===v?"#fff":"var(--text-primary)", cursor: "pointer", fontSize: 12, fontWeight: filter===v?700:400 }}>
            {l}
          </button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 12 }}>
        {shown.map(p => (
          <a key={p.slug} href={`/admin/products/${p.slug}/edit`}
            style={{ textDecoration: "none", background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden", display: "block" }}>
            {p.image
              ? <img src={p.image} alt={p.name} loading="lazy" decoding="async"
                  style={{ width: "100%", height: 130, objectFit: "cover" }}
                  onError={e => { e.target.style.background="#f1f5f9"; e.target.style.height="60px"; }} />
              : <div style={{ height: 130, background: "var(--bg-secondary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 }}>🚫</div>
            }
            <div style={{ padding: "8px 10px" }}>
              <div style={{ fontSize: 12, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "var(--text-primary)" }}>{p.name}</div>
              <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>{p.slug}</div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

// ── AI QUEUE ──────────────────────────────────────────────────────────────────
const MOCK_QUEUE = [
  { id: "ai_001", name: "Sorghum (Jowar)",    status: "pending",  nova: 1, category: "Cereals & Millets", confidence: 92, createdAt: "2025-01-15" },
  { id: "ai_002", name: "Jackfruit Chips",    status: "pending",  nova: 4, category: "Snack Foods",       confidence: 87, createdAt: "2025-01-14" },
  { id: "ai_003", name: "Kokum Sherbet",      status: "review",   nova: 3, category: "Beverages",         confidence: 78, createdAt: "2025-01-13" },
  { id: "ai_004", name: "Finger Millet (Ragi)",status:"approved", nova: 1, category: "Cereals & Millets", confidence: 96, createdAt: "2025-01-12" },
  { id: "ai_005", name: "Pani Puri Masala",   status: "rejected", nova: 4, category: "Spices & Condiments", confidence: 55, createdAt: "2025-01-11" },
];
const STATUS_STYLE = {
  pending:  { bg: "#fef3c7", color: "#92400e", label: "⏳ Pending"  },
  review:   { bg: "#dbeafe", color: "#1e40af", label: "🔍 Review"   },
  approved: { bg: "#dcfce7", color: "#15803d", label: "✓ Approved"  },
  rejected: { bg: "#fee2e2", color: "#991b1b", label: "✕ Rejected"  },
};

export function AIQueuePage() {
  const [queue, setQueue] = useState(MOCK_QUEUE);
  const [tab, setTab] = useState("all");

  const shown = tab === "all" ? queue : queue.filter(q => q.status === tab);
  const act = (id, status) => setQueue(q => q.map(item => item.id === id ? { ...item, status } : item));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontWeight: 800, fontSize: 20, marginBottom: 4 }}>AI Queue</h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            AI-generated product candidates awaiting human review before publishing.
          </p>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <button style={{ padding: "9px 18px", background: "#7c3aed", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
            🤖 Generate Product (coming soon)
          </button>
        </div>
      </div>

      {/* Info banner */}
      <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 10, padding: "12px 16px", marginBottom: 20, fontSize: 13, color: "#0c4a6e" }}>
        <strong>Architecture Preview:</strong> This page shows mock AI-generated products. In Milestone 14, this connects to an AI service that generates product JSON using the Universal Product Schema, validates it, and routes it through this review queue before publishing.
      </div>

      {/* Stats */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        {["all","pending","review","approved","rejected"].map(s => {
          const count = s === "all" ? queue.length : queue.filter(q => q.status === s).length;
          const st = STATUS_STYLE[s] || { bg: "var(--bg-secondary)", color: "var(--text-primary)", label: "All" };
          return (
            <button key={s} onClick={() => setTab(s)}
              style={{ padding: "7px 14px", borderRadius: 99, border: `1px solid ${tab===s?"#7c3aed":"var(--border)"}`, background: tab===s?"#7c3aed":st.bg, color: tab===s?"#fff":st.color, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>
              {s==="all"?"All":st.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Queue cards */}
      {shown.map(item => {
        const st = STATUS_STYLE[item.status];
        return (
          <div key={item.id} style={{ ...card, display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>{item.name}</span>
                <span style={{ background: st.bg, color: st.color, borderRadius: 99, padding: "2px 10px", fontSize: 11, fontWeight: 700 }}>{st.label}</span>
                <span style={{ background: "#f0f9ff", color: "#0891b2", borderRadius: 99, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>NOVA {item.nova}</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {item.category} · Confidence: <strong style={{ color: item.confidence >= 85 ? "#16a34a" : item.confidence >= 70 ? "#d97706" : "#dc2626" }}>{item.confidence}%</strong> · {item.createdAt}
              </div>
            </div>
            {item.status === "pending" && (
              <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                <button onClick={() => act(item.id, "review")}
                  style={{ padding: "6px 12px", background: "#dbeafe", color: "#1e40af", border: "none", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Review</button>
                <button onClick={() => act(item.id, "approved")}
                  style={{ padding: "6px 12px", background: "#dcfce7", color: "#15803d", border: "none", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Approve</button>
                <button onClick={() => act(item.id, "rejected")}
                  style={{ padding: "6px 12px", background: "#fee2e2", color: "#dc2626", border: "none", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Reject</button>
              </div>
            )}
            {item.status === "review" && (
              <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                <button onClick={() => act(item.id, "approved")}
                  style={{ padding: "6px 12px", background: "#16a34a", color: "#fff", border: "none", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>✓ Publish</button>
                <button onClick={() => act(item.id, "rejected")}
                  style={{ padding: "6px 12px", background: "#fee2e2", color: "#dc2626", border: "none", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Reject</button>
              </div>
            )}
          </div>
        );
      })}

      {!shown.length && (
        <div style={{ textAlign: "center", padding: 40, color: "var(--text-secondary)", fontSize: 13 }}>
          No items in this queue.
        </div>
      )}
    </div>
  );
}

// ── SETTINGS ──────────────────────────────────────────────────────────────────
export function SettingsPage() {
  const stats = adminAdapter.getStoreStats();
  const [resetDone, setResetDone] = useState(false);

  const handleReset = () => {
    if (window.confirm("This will remove all admin edits, additions, and deletions from localStorage. Base JSON data is unaffected. Continue?")) {
      adminAdapter.resetAdminOverrides();
      setResetDone(true);
    }
  };

  const handleExport = () => {
    const store = adminAdapter.exportAdminStore();
    const blob  = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    const url   = URL.createObjectURL(blob);
    const a     = document.createElement("a");
    a.href = url; a.download = "admin-overrides.json"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <h1 style={{ fontWeight: 800, fontSize: 20, marginBottom: 20 }}>Settings</h1>

      <div style={card}>
        <h2 style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>📦 Data Storage</h2>
        <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 14, lineHeight: 1.6 }}>
          Admin changes are persisted in <code style={{ background: "var(--bg-secondary)", padding: "1px 6px", borderRadius: 4 }}>localStorage</code> as an overlay on top of the base JSON data files. No source code is modified.
          To permanently integrate changes, export the override JSON and add the files to <code style={{ background: "var(--bg-secondary)", padding: "1px 6px", borderRadius: 4 }}>src/data/products/</code>.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 10, marginBottom: 16 }}>
          {[["Added", stats.added, "#16a34a"], ["Edited", stats.edited, "#d97706"], ["Deleted", stats.deleted, "#dc2626"]].map(([l, v, c]) => (
            <div key={l} style={{ background: "var(--bg-secondary)", borderRadius: 10, padding: "12px 14px", textAlign: "center" }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: c }}>{v}</div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{l} products</div>
            </div>
          ))}
        </div>
        {stats.lastSaved && <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 14 }}>Last saved: {new Date(stats.lastSaved).toLocaleString()}</div>}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button onClick={handleExport}
            style={{ padding: "8px 16px", border: "1px solid #0891b2", background: "transparent", color: "#0891b2", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
            ⬇ Export overrides JSON
          </button>
          <button onClick={handleReset}
            style={{ padding: "8px 16px", border: "1px solid #dc2626", background: "transparent", color: "#dc2626", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
            🗑 Reset all admin overrides
          </button>
        </div>
        {resetDone && <div style={{ marginTop: 10, color: "#16a34a", fontSize: 13 }}>✓ Overrides cleared. Refresh the page.</div>}
      </div>

      <div style={card}>
        <h2 style={{ fontWeight: 700, fontSize: 15, marginBottom: 10 }}>🔌 Backend Migration</h2>
        <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>
          To migrate from localStorage to a real backend, replace <code>adminProductService</code>'s adapter in
          <code> src/admin/services/adminProductService.js</code>:
        </p>
        <pre style={{ marginTop: 10, background: "var(--bg-secondary)", borderRadius: 8, padding: "12px 14px", fontSize: 11, overflowX: "auto", color: "var(--text-primary)" }}>{`import { RestApiAdapter } from "../../services/productService/adapters/RestApiAdapter.js";
adminProductService.configure(
  new RestApiAdapter({ baseUrl: "/api" })
);`}</pre>
        <p style={{ marginTop: 10, fontSize: 12, color: "var(--text-secondary)" }}>Zero admin component changes required.</p>
      </div>
    </div>
  );
}
