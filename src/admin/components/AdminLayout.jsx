import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";

const SIDEBAR_W = 220;
const ACCENT    = "#0891b2";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { path: "/admin",          label: "Dashboard",  icon: "📊" },
    ],
  },
  {
    label: "Content",
    items: [
      { path: "/admin/products", label: "Products",   icon: "🌾" },
      { path: "/admin/categories",label: "Categories",icon: "📂" },
      { path: "/admin/nova",     label: "NOVA Groups",icon: "🔢" },
    ],
  },
  {
    label: "Media",
    items: [
      { path: "/admin/images",   label: "Images",     icon: "🖼️" },
    ],
  },
  {
    label: "Data",
    items: [
      { path: "/admin/import",   label: "Import / Export", icon: "📥" },
    ],
  },
  {
    label: "AI",
    items: [
      { path: "/admin/ai-queue", label: "AI Queue",   icon: "🤖" },
    ],
  },
  {
    label: "System",
    items: [
      { path: "/admin/settings", label: "Settings",   icon: "⚙️" },
    ],
  },
];

function SidebarContent({ location, onNav }) {
  return (
    <div style={{ padding: "16px 0" }}>
      {/* Logo */}
      <div style={{ padding: "0 16px 18px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
        <Link to="/admin" onClick={onNav} style={{ textDecoration: "none" }}>
          <div style={{ fontWeight: 800, fontSize: 13, color: "#fff" }}>🥗 FSP Admin</div>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,.5)", marginTop: 2 }}>Management Console</div>
        </Link>
      </div>

      {/* Nav groups */}
      {NAV_GROUPS.map(group => (
        <div key={group.label} style={{ marginTop: 18, paddingBottom: 6 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,.35)", letterSpacing: 1, textTransform: "uppercase", padding: "0 16px", marginBottom: 4 }}>
            {group.label}
          </div>
          {group.items.map(item => {
            const active = location.pathname === item.path ||
              (item.path !== "/admin" && location.pathname.startsWith(item.path));
            return (
              <Link key={item.path} to={item.path} onClick={onNav}
                aria-current={active ? "page" : undefined}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "8px 16px", textDecoration: "none",
                  background: active ? "rgba(8,145,178,.25)" : "transparent",
                  borderLeft: active ? `3px solid ${ACCENT}` : "3px solid transparent",
                  color: active ? "#fff" : "rgba(255,255,255,.65)",
                  fontSize: 13, fontWeight: active ? 700 : 400,
                  transition: "background .15s",
                }}
              >
                <span style={{ fontSize: 15 }}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}

      {/* Back to public site */}
      <div style={{ padding: "18px 16px 0", borderTop: "1px solid rgba(255,255,255,.1)", marginTop: 18 }}>
        <Link to="/"
          style={{ fontSize: 12, color: "rgba(255,255,255,.5)", textDecoration: "none", display: "flex", alignItems: "center", gap: 6 }}>
          ← Back to Public Site
        </Link>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }) {
  const location   = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Derive current page name for breadcrumb
  const allItems  = NAV_GROUPS.flatMap(g => g.items);
  const current   = allItems.find(i => i.path !== "/admin" ? location.pathname.startsWith(i.path) : location.pathname === "/admin");

  const sidebarStyle = {
    width: SIDEBAR_W, flexShrink: 0,
    background: "#0f172a",
    minHeight: "100vh",
    position: "fixed", top: 0, bottom: 0, left: 0,
    overflowY: "auto", zIndex: 100,
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}>

      {/* ── Desktop Sidebar ─── */}
      <aside style={sidebarStyle} className="admin-sidebar">
        <SidebarContent location={location} onNav={() => {}} />
      </aside>

      {/* ── Mobile Sidebar Overlay ─── */}
      {mobileOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex" }}>
          <div style={{ width: SIDEBAR_W, background: "#0f172a", overflowY: "auto" }}>
            <SidebarContent location={location} onNav={() => setMobileOpen(false)} />
          </div>
          <div style={{ flex: 1, background: "rgba(0,0,0,.5)" }} onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* ── Main area ─── */}
      <div style={{ marginLeft: SIDEBAR_W, flex: 1, minWidth: 0 }} className="admin-main">
        {/* Header */}
        <header style={{
          background: "var(--card-bg)", borderBottom: "1px solid var(--border)",
          padding: "0 24px", height: 52,
          display: "flex", alignItems: "center", gap: 12,
          position: "sticky", top: 0, zIndex: 50,
        }}>
          {/* Mobile hamburger */}
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu"
            style={{ display: "none", padding: 6, border: "none", background: "transparent", cursor: "pointer", fontSize: 18 }}
            className="admin-hamburger">
            ☰
          </button>

          {/* Breadcrumb */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            <Link to="/admin" style={{ color: "var(--text-secondary)", textDecoration: "none", fontWeight: 500 }}>Admin</Link>
            {current && current.path !== "/admin" && (
              <>
                <span style={{ color: "var(--text-secondary)" }}>›</span>
                <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>{current.label}</span>
              </>
            )}
          </div>

          <div style={{ flex: 1 }} />

          {/* Quick link to public site */}
          <Link to="/" target="_blank" rel="noopener"
            style={{ fontSize: 12, color: ACCENT, textDecoration: "none", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
            View Site ↗
          </Link>
        </header>

        {/* Page content */}
        <main style={{ padding: "28px 28px 60px" }}>
          {children}
        </main>
      </div>

      {/* Responsive overrides */}
      <style>{`
        @media(max-width:768px){
          .admin-sidebar{ display:none; }
          .admin-main{ margin-left:0 !important; }
          .admin-hamburger{ display:flex !important; }
        }
      `}</style>
    </div>
  );
}
