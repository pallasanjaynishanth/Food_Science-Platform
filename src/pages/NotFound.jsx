import { Link } from "react-router-dom";
import { useEffect } from "react";
import { setPageMeta } from "../utils/seo.js";

export default function NotFound() {
  useEffect(() => {
    setPageMeta({ title: "Page not found — Food Science Platform", description: "The page you're looking for doesn't exist." });
  }, []);

  return (
    <div
      style={{
        minHeight: "55vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        textAlign: "center",
        padding: "2rem",
      }}
    >
      <span style={{ fontSize: 44 }} aria-hidden="true">🔍</span>
      <h1 style={{ fontWeight: 800, fontSize: 22, margin: 0 }}>Page not found</h1>
      <p style={{ color: "var(--text-secondary)", fontSize: 13, maxWidth: 380 }}>
        We couldn't find that page. It may have been moved, or the link might be incorrect.
      </p>
      <Link
        to="/"
        aria-label="Return to homepage"
        style={{
          marginTop: 8,
          padding: "8px 18px",
          borderRadius: 8,
          background: "#16a34a",
          color: "#fff",
          fontSize: 13,
          fontWeight: 700,
          textDecoration: "none",
        }}
      >
        ← Back to Home
      </Link>
    </div>
  );
}
