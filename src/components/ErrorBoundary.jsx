import React from "react";

/**
 * ErrorBoundary
 * ----------------------------------------------------------------------------
 * Wraps each route's element. If a page throws during render (bad data,
 * unexpected null, etc.), shows a friendly recovery screen instead of a
 * blank white page, styled to match the rest of the app (same tokens/fonts
 * as AppLoadingScreen) rather than a jarring red dev overlay.
 *
 * "Try again" resets the boundary's error state and re-renders the same
 * route; "Go home" does a full navigation back to "/". Both are real
 * recovery paths, not just decoration.
 * ----------------------------------------------------------------------------
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // In production this is where you'd forward to an error-tracking
    // service (Sentry, etc.) — left as a clear extension point.
    console.error("ErrorBoundary caught:", error, info);
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: "60vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            textAlign: "center",
            padding: "2rem",
            color: "var(--text-primary, #0f172a)",
          }}
          role="alert"
        >
          <span style={{ fontSize: 40 }} aria-hidden="true">⚠️</span>
          <h2 style={{ fontWeight: 800, fontSize: 18, margin: 0 }}>
            Something went wrong on this page
          </h2>
          <p style={{ color: "var(--text-secondary, #64748b)", fontSize: 13, maxWidth: 420 }}>
            This section hit an unexpected error. You can try again, or head back to the homepage.
          </p>
          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <button
              onClick={this.reset}
              aria-label="Try this page again"
              style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid #16a34a", background: "#16a34a", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}
            >
              Try again
            </button>
            <a
              href="/"
              aria-label="Go to homepage"
              style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid var(--border, #e2e8f0)", background: "transparent", color: "var(--text-primary, #0f172a)", cursor: "pointer", fontSize: 13, fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center" }}
            >
              Go home
            </a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
