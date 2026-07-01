/**
 * PageSkeleton
 * ----------------------------------------------------------------------------
 * Suspense fallback for lazy-loaded routes. Mimics the card-grid shape most
 * pages share (a header bar + a grid of cards) using the same border-radius,
 * spacing, and CSS variables as the real cards, with a subtle shimmer — so
 * the transition from "loading" to "loaded" doesn't jump or flash unrelated
 * content. This only appears on the *first* visit to a given route chunk;
 * after that the chunk is cached and navigation is instant.
 * ----------------------------------------------------------------------------
 */
export default function PageSkeleton({ cards = 6 }) {
  return (
    <div aria-busy="true" aria-label="Loading page content">
      <div
        style={{
          height: 28,
          width: "40%",
          minWidth: 160,
          borderRadius: 8,
          background: "var(--bg-secondary, #f1f5f9)",
          marginBottom: 18,
        }}
        className="skeleton-shimmer"
      />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))",
          gap: 12,
        }}
      >
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="skeleton-shimmer"
            style={{
              height: 150,
              borderRadius: 14,
              border: "1px solid var(--border, #e2e8f0)",
              background: "var(--card-bg, #fff)",
            }}
          />
        ))}
      </div>
      <style>{`
        .skeleton-shimmer{
          position:relative;
          overflow:hidden;
          background-image:linear-gradient(90deg, var(--bg-secondary,#f1f5f9) 0%, var(--border,#e2e8f0) 50%, var(--bg-secondary,#f1f5f9) 100%);
          background-size:200% 100%;
          animation:skeleton-shimmer 1.3s ease-in-out infinite;
        }
        @keyframes skeleton-shimmer{
          0%{background-position:200% 0;}
          100%{background-position:-200% 0;}
        }
        @media (prefers-reduced-motion: reduce){
          .skeleton-shimmer{animation:none;}
        }
      `}</style>
    </div>
  );
}
