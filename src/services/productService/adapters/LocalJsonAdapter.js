import { BaseProductDataAdapter } from "../ProductDataAdapter.js";
import hierarchy from "../../../data/hierarchy.json";
import catalog from "../../../data/catalog.json";
import byproducts from "../../../data/byproducts.json";
import manifest from "../../../data/manifest.json";

/**
 * LocalJsonAdapter
 * ----------------------------------------------------------------------------
 * Reads from the statically-bundled /src/data/ JSON files produced by
 * scripts/migrate-data.mjs.
 *
 * Uses Vite's import.meta.glob to lazily import each product JSON file by
 * slug, so we are NOT hand-maintaining an import list as products grow from
 * 7 -> 1,000 -> 100,000. Each file is only pulled into the bundle/parsed
 * when actually requested (code-split per product), and results are cached
 * in-memory after first load.
 *
 * This is the "Static imports for now" half of the adapter strategy. The
 * public method signatures are identical to RestApiAdapter / future DB
 * adapters, so ProductService and React components never know which one
 * is active.
 * ----------------------------------------------------------------------------
 */

// Lazy, code-split glob of every product JSON. Vite resolves this at build
// time into a map of { "<path>": () => import("...") }.
const productModules = import.meta.glob("../../../data/products/*.json");

function pathForSlug(slug) {
  return `../../../data/products/${slug}.json`;
}

export class LocalJsonAdapter extends BaseProductDataAdapter {
  constructor() {
    super();
    /** @type {Map<string, object>} */
    this._productCache = new Map();
    this._allProductsCache = null;
  }

  async _loadProductFile(slug) {
    if (this._productCache.has(slug)) return this._productCache.get(slug);
    const importer = productModules[pathForSlug(slug)];
    if (!importer) return null;
    const mod = await importer();
    const data = mod.default ?? mod;
    this._productCache.set(slug, data);
    return data;
  }

  async getAllProducts() {
    if (this._allProductsCache) return this._allProductsCache;
    const slugs = manifest.products || [];
    const loaded = await Promise.all(slugs.map((s) => this._loadProductFile(s)));
    this._allProductsCache = loaded.filter(Boolean);
    return this._allProductsCache;
  }

  async getProductBySlug(slug) {
    if (!slug) return null;
    return this._loadProductFile(slug);
  }

  async getHierarchy() {
    return hierarchy;
  }

  async getCatalog() {
    return catalog;
  }

  async getByproducts() {
    return byproducts;
  }

  /** Lazily built once: [{ ...catalogEntry, _searchBlob: "lowercased name + scientific + category" }] */
  _getSearchIndex() {
    if (this._searchIndex) return this._searchIndex;
    this._searchIndex = catalog.map((entry) => ({
      entry,
      blob: [entry.name, entry.scientific, entry.category, entry.fssaiNote]
        .filter(Boolean)
        .join(" \u0001 ")
        .toLowerCase(),
    }));
    return this._searchIndex;
  }

  async search({ text, nova, category, subcategory, page = 1, pageSize = 50 } = {}) {
    // Filters run against the lightweight catalog (760+ entries today, the
    // same structure at 100,000) via a precomputed lowercase index built
    // once on first use (_getSearchIndex), so repeated searches don't keep
    // re-lowercasing every field on every keystroke. Deep-field matching
    // (parameters, microbiology, etc.) is out of scope for this adapter —
    // a server-side adapter would push that down to a real search index
    // (e.g. Postgres full-text search / Elasticsearch) behind this same
    // method signature.
    const indexed = this._getSearchIndex();
    let results = indexed;

    if (typeof nova === "number") {
      results = results.filter((r) => r.entry.nova === nova);
    }
    if (category) {
      results = results.filter((r) => r.entry.category === category);
    }
    if (subcategory) {
      results = results.filter((r) => r.entry.subcategory === subcategory);
    }
    if (text && text.trim().length >= 2) {
      const q = text.trim().toLowerCase();
      results = results.filter((r) => r.blob.includes(q));
    }

    const items = results.map((r) => r.entry);
    const start = (page - 1) * pageSize;
    return {
      items: items.slice(start, start + pageSize),
      total: items.length,
      page,
      pageSize,
    };
  }

  // Local JSON is read-only in production builds. saveProduct/deleteProduct
  // intentionally throw (inherited from BaseProductDataAdapter) until the
  // AI/admin write-path lands on a real backend adapter (Milestone 14+).
}
