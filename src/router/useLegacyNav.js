import { useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";

/**
 * useLegacyNav
 * ----------------------------------------------------------------------------
 * The original app used a single `page` string + `setPage(p)` to drive a
 * switch-statement renderer (see AppShell, pre-Milestone-5). Every component
 * in src/components/legacy/PlatformComponents.jsx still calls that exact API
 * — e.g. setPage("product_"+slug), setPage("catalog_nova_"+n), setPage("foods").
 *
 * Rather than touch dozens of call sites across ~2,200 lines (and risk
 * subtly changing behavior), this hook reproduces AppShell's old
 * `handleSetPage` switch, but calls real react-router `navigate()` instead
 * of local `setState`. The legacy components are unaware anything changed —
 * they get a `setPage` prop and call it exactly as before; it just happens
 * to update the real URL now, so refresh/back/forward/deep-links all work.
 * ----------------------------------------------------------------------------
 */
export function useLegacyNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const setPage = useCallback(
    (p) => {
      if (typeof p !== "string") return;
      if (p.startsWith("product_")) {
        navigate(`/product/${encodeURIComponent(p.slice("product_".length))}`);
      } else if (p.startsWith("microbrief_")) {
        navigate(`/microbiology/brief/${encodeURIComponent(p.slice("microbrief_".length))}`);
      } else if (p.startsWith("micro_")) {
        navigate(`/microbiology/org/${encodeURIComponent(p.slice("micro_".length))}`);
      } else if (p.startsWith("catalogItem_")) {
        navigate(`/catalog-item/${encodeURIComponent(p.slice("catalogItem_".length))}`);
      } else if (p.startsWith("catalog_nova_")) {
        navigate(`/catalog?nova=${encodeURIComponent(p.slice("catalog_nova_".length))}`);
      } else if (p === "catalog") {
        navigate("/catalog");
      } else if (p === "home") {
        navigate("/");
      } else if (p === "foods") {
        navigate("/foods");
      } else if (p === "micro") {
        navigate("/microbiology");
      } else if (p === "processing") {
        navigate("/processing");
      } else if (p === "spoilage") {
        navigate("/spoilage");
      } else if (p === "quiz") {
        navigate("/quiz");
      } else if (p === "flashcards") {
        navigate("/flashcards");
      } else if (p === "fssai") {
        navigate("/fssai");
      } else if (p === "product" || p === "catalogItem" || p === "micro_detail" || p === "microbrief_detail") {
        // These bare forms are only ever called immediately after a sibling
        // state setter (e.g. setSelectedProduct) that already triggers the
        // real navigation in the router version — see ProductPage's
        // adaptation of setSelectedProduct below. No-op here by design.
      } else {
        navigate(`/${p}`);
      }
    },
    [navigate]
  );

  /** Mirrors AppShell's old isActive(), but reads the real URL instead of
   *  a `page` state string, so nav highlighting matches the address bar. */
  const isActive = useCallback(
    (navKey) => {
      const path = location.pathname;
      if (navKey === "home") return path === "/";
      if (navKey === "foods") return path === "/foods" || path.startsWith("/product/");
      if (navKey === "catalog") return path === "/catalog" || path.startsWith("/catalog-item/");
      if (navKey === "micro") return path.startsWith("/microbiology");
      return path === `/${navKey}`;
    },
    [location.pathname]
  );

  return { setPage, isActive, navigate, location };
}
