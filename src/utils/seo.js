/**
 * seo.js
 * ----------------------------------------------------------------------------
 * Lightweight head-management utility. Sets document.title and standard meta
 * tags per route without adding a library (react-helmet adds ~7 KB gzipped
 * for negligible benefit in a Vite SPA where Next.js <Head> isn't available).
 *
 * Future: swap the body of setPageMeta() for a react-helmet-async call if
 * SSR / pre-rendering is ever added — nothing else in the codebase changes.
 * ----------------------------------------------------------------------------
 */

const DEFAULT_TITLE = "Food Science Platform";
const DEFAULT_DESCRIPTION =
  "A comprehensive food science reference covering NOVA classification, FSSAI standards, microbiology, processing flows, and 1000+ Indian food products.";
const SITE_URL = typeof window !== "undefined" ? window.location.origin : "";

function setMeta(name, content, attribute = "name") {
  if (!content) return;
  let el = document.querySelector(`meta[${attribute}="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attribute, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/**
 * Call once at the top of each page's useEffect to update the document head.
 *
 * @param {object} opts
 * @param {string} [opts.title]         Full page title (already includes site name).
 * @param {string} [opts.description]   Page-specific description (≤160 chars).
 * @param {string} [opts.image]         Absolute image URL for OG/Twitter cards.
 * @param {string} [opts.type]          OG type (default "website").
 * @param {string} [opts.canonical]     Canonical URL (defaults to current href).
 */
export function setPageMeta({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  image = null,
  type = "website",
  canonical = typeof window !== "undefined" ? window.location.href : "",
} = {}) {
  document.title = title;

  setMeta("description", description);

  // Open Graph
  setMeta("og:type", type, "property");
  setMeta("og:title", title, "property");
  setMeta("og:description", description, "property");
  setMeta("og:url", canonical, "property");
  if (image) setMeta("og:image", image, "property");

  // Twitter Card
  setMeta("twitter:card", image ? "summary_large_image" : "summary");
  setMeta("twitter:title", title);
  setMeta("twitter:description", description);
  if (image) setMeta("twitter:image", image);

  // Canonical link
  let linkEl = document.querySelector('link[rel="canonical"]');
  if (!linkEl) {
    linkEl = document.createElement("link");
    linkEl.setAttribute("rel", "canonical");
    document.head.appendChild(linkEl);
  }
  linkEl.setAttribute("href", canonical);
}

/**
 * Build a page title in the consistent format: "Page Name — Food Science Platform"
 */
export function makeTitle(pageName) {
  if (!pageName) return DEFAULT_TITLE;
  return `${pageName} — ${DEFAULT_TITLE}`;
}
