import { BaseProductDataAdapter } from "../../services/productService/ProductDataAdapter.js";
import { productService } from "../../services/productService/index.js";

const STORE_KEY = "fsp_admin_v1";

function emptyStore() {
  return { added: {}, edited: {}, deleted: [], categories: {}, timestamp: null };
}

/**
 * LocalStorageAdminAdapter
 * -----------------------------------------------------------------------
 * Read  → delegates to the public `productService` (cache already warm),
 *         then overlays localStorage-persisted adds / edits / deletes.
 * Write → persists to localStorage; also keeps productService's in-memory
 *         cache consistent so the public site reflects admin changes in
 *         the same browser session without a refresh.
 *
 * Migration to backend (Milestone 14):
 *   Replace this class with RestApiAdapter({ baseUrl:"/api" }).
 *   Zero changes to admin components or hooks.
 * -----------------------------------------------------------------------
 */
export class LocalStorageAdminAdapter extends BaseProductDataAdapter {
  constructor() {
    super();
    this._initStore();
  }

  _initStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) localStorage.setItem(STORE_KEY, JSON.stringify(emptyStore()));
    } catch {
      // localStorage unavailable (private browsing, storage full) — degrade gracefully
    }
  }

  _getStore() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) || "null") ?? emptyStore();
    } catch {
      return emptyStore();
    }
  }

  _setStore(store) {
    try {
      store.timestamp = new Date().toISOString();
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (e) {
      console.warn("AdminAdapter: localStorage write failed", e);
    }
  }

  // ── Reads ───────────────────────────────────────────────────────────

  async getHierarchy()    { return productService.getHierarchy(); }
  async getCatalog()      { return productService.getCatalog(); }
  async getByproducts()   { return productService.getByproductsSync() ?? []; }

  async getAllProducts() {
    const base   = await productService.getAllProducts();
    const { added, edited, deleted } = this._getStore();
    const merged = base
      .filter(p => !deleted.includes(p.slug))
      .map(p => edited[p.slug] ? { ...p, ...edited[p.slug] } : p);
    return [...merged, ...Object.values(added)];
  }

  async getProductBySlug(slug) {
    const { added, edited, deleted } = this._getStore();
    if (deleted.includes(slug)) return null;
    if (added[slug])            return added[slug];
    const base = await productService.getProduct(slug);
    if (!base)                  return null;
    return edited[slug] ? { ...base, ...edited[slug] } : base;
  }

  async search(query = {}) {
    const all = await this.getAllProducts();
    let results = all;

    const q = query.text?.trim().toLowerCase();
    if (q && q.length >= 2) {
      results = results.filter(p =>
        [p.name, p.scientificName, p.category, p.subcategory,
          ...(p.tags || []), ...(p.keywords || [])]
          .filter(Boolean).some(f => f.toLowerCase().includes(q))
      );
    }
    if (query.nova)       results = results.filter(p => p.nova === Number(query.nova));
    if (query.category)   results = results.filter(p => p.category === query.category);
    if (query.hasDetail !== undefined) results = results.filter(p => !!p.id === query.hasDetail);

    const page     = Math.max(1, query.page     ?? 1);
    const pageSize = Math.max(1, query.pageSize ?? 50);
    const start    = (page - 1) * pageSize;
    return { items: results.slice(start, start + pageSize), total: results.length, page, pageSize };
  }

  // ── Writes ──────────────────────────────────────────────────────────

  async saveProduct(product) {
    const store       = this._getStore();
    const isBaseSlug  = !!(await productService.getProduct(product.slug).catch(() => null));
    const isAddedSlug = !!store.added[product.slug];

    const saved = {
      ...product,
      schemaVersion: 1,
      _adminSavedAt: new Date().toISOString(),
    };

    if (isBaseSlug && !isAddedSlug) {
      store.edited[product.slug] = saved;
    } else {
      store.added[product.slug] = saved;
      delete store.edited[product.slug];
    }

    // Remove from deleted list if it was soft-deleted before
    store.deleted = store.deleted.filter(s => s !== product.slug);
    this._setStore(store);

    // Keep the public productService cache warm so navigating to the
    // product page immediately shows the updated data.
    productService._cache.productBySlug.set(product.slug, saved);
    productService._cache.allProducts = null;

    return saved;
  }

  async deleteProduct(slug) {
    const store = this._getStore();
    if (!store.deleted.includes(slug)) store.deleted.push(slug);
    delete store.added[slug];
    delete store.edited[slug];
    this._setStore(store);

    productService._cache.productBySlug.delete(slug);
    productService._cache.allProducts = null;
  }

  // ── Admin-only helpers (not part of the base contract) ───────────────

  getStoreStats() {
    const store = this._getStore();
    return {
      added:   Object.keys(store.added).length,
      edited:  Object.keys(store.edited).length,
      deleted: store.deleted.length,
      lastSaved: store.timestamp,
    };
  }

  resetAdminOverrides() {
    this._setStore(emptyStore());
    productService._cache.allProducts   = null;
    productService._cache.productBySlug = new Map();
  }

  exportAdminStore() {
    return this._getStore();
  }
}
