import { LocalJsonAdapter } from "./adapters/LocalJsonAdapter.js";

/**
 * ProductService
 * ----------------------------------------------------------------------------
 * The single public interface React components use to read product/catalog/
 * hierarchy data. Components must NEVER import JSON or adapters directly —
 * always go through this module's exported `productService` instance.
 *
 * Responsibilities:
 *  - Holds the active adapter (LocalJsonAdapter today; swap via configure()).
 *  - In-memory caching so repeated component reads don't re-hit the adapter.
 *  - Stable, adapter-agnostic API: getProduct, getAllProducts, getHierarchy,
 *    getCatalog, search, etc.
 *  - One-time `init()` that preloads everything so most components can stay
 *    effectively synchronous (read from cache after the initial App-level
 *    loading screen), matching the original UI's instant-feel interactions.
 *
 * Swapping data sources later (Step 11-14):
 *   import { RestApiAdapter } from "./adapters/RestApiAdapter.js";
 *   productService.configure(new RestApiAdapter({ baseUrl: "/api" }));
 * No React component needs to change.
 * ----------------------------------------------------------------------------
 */
class ProductService {
  constructor(adapter = new LocalJsonAdapter()) {
    this._adapter = adapter;
    this._initPromise = null;
    this._searchCache = new Map();
    this._searchCacheMaxSize = 100;
    this._cache = {
      hierarchy: null,
      catalog: null,
      byproducts: null,
      allProducts: null,
      productBySlug: new Map(),
    };
  }

  /** Swap the underlying data source. Safe to call before or after init(). */
  configure(adapter) {
    this._adapter = adapter;
    this._initPromise = null;
    this._searchCache = new Map();
    this._cache = {
      hierarchy: null,
      catalog: null,
      byproducts: null,
      allProducts: null,
      productBySlug: new Map(),
    };
  }

  /** Preloads hierarchy + catalog (cheap) so the shell UI can render immediately.
   *  Full product detail JSON stays lazy per-slug (see getProduct). */
  async init() {
    if (this._initPromise) return this._initPromise;
    this._initPromise = (async () => {
      const [hierarchy, catalog, byproducts] = await Promise.all([
        this._adapter.getHierarchy(),
        this._adapter.getCatalog(),
        this._adapter.getByproducts(),
      ]);
      this._cache.hierarchy = hierarchy;
      this._cache.catalog = catalog;
      this._cache.byproducts = byproducts;
      return true;
    })();
    return this._initPromise;
  }

  isReady() {
    return this._cache.hierarchy !== null;
  }

  getHierarchySync() {
    return this._cache.hierarchy;
  }

  getCatalogSync() {
    return this._cache.catalog ?? [];
  }

  getByproductsSync() {
    return this._cache.byproducts ?? [];
  }

  /** Synchronous { slug: product } map, mirrors the legacy PRODUCTS const
   *  shape. Only meaningful after getAllProducts() has resolved at least
   *  once (App's loading gate guarantees this before rendering children). */
  getProductsMapSync() {
    const map = {};
    for (const [slug, p] of this._cache.productBySlug) {
      if (p) map[slug] = p;
    }
    return map;
  }

  async getHierarchy() {
    if (this._cache.hierarchy) return this._cache.hierarchy;
    const h = await this._adapter.getHierarchy();
    this._cache.hierarchy = h;
    return h;
  }

  async getCatalog() {
    if (this._cache.catalog) return this._cache.catalog;
    const c = await this._adapter.getCatalog();
    this._cache.catalog = c;
    return c;
  }

  /** Fetch (and cache) a single product by slug. Returns null if not found. */
  async getProduct(slug) {
    if (!slug) return null;
    if (this._cache.productBySlug.has(slug)) {
      return this._cache.productBySlug.get(slug);
    }
    const product = await this._adapter.getProductBySlug(slug);
    this._cache.productBySlug.set(slug, product); // cache misses too (null)
    return product;
  }

  /** Synchronous accessor for components that already triggered a load
   *  (e.g. via a prior getProduct call or prefetch). Returns undefined if
   *  not yet loaded — callers should treat that as "still loading". */
  getProductSync(slug) {
    return this._cache.productBySlug.get(slug);
  }

  /** Prefetch product detail ahead of navigation (e.g. on card hover). */
  prefetchProduct(slug) {
    if (!this._cache.productBySlug.has(slug)) {
      // fire-and-forget
      this.getProduct(slug);
    }
  }

  async getAllProducts() {
    if (this._cache.allProducts) return this._cache.allProducts;
    const all = await this._adapter.getAllProducts();
    this._cache.allProducts = all;
    for (const p of all) this._cache.productBySlug.set(p.slug, p);
    return all;
  }

  /**
   * Search/filter/sort/paginate. Delegates to the adapter (which may run
   * this against a database index in production) so behavior matches
   * across local-JSON dev and real-backend prod.
   *
   * Results are memoized by serialized query in a small LRU cache, since
   * UI components (debounced search box, filter pills) often re-issue the
   * exact same query in quick succession (e.g. toggling a filter back and
   * forth, or React re-running effects). Cache is invalidated automatically
   * by saveProduct/deleteProduct and on configure().
   */
  async search(query) {
    const key = JSON.stringify(query ?? {});
    if (this._searchCache.has(key)) {
      // refresh recency for LRU behavior
      const cached = this._searchCache.get(key);
      this._searchCache.delete(key);
      this._searchCache.set(key, cached);
      return cached;
    }
    const result = await this._adapter.search(query);
    this._searchCache.set(key, result);
    if (this._searchCache.size > this._searchCacheMaxSize) {
      const oldestKey = this._searchCache.keys().next().value;
      this._searchCache.delete(oldestKey);
    }
    return result;
  }

  /** Future write path — AI-generated or admin-edited products. Throws on
   *  read-only adapters (e.g. LocalJsonAdapter) until a writable adapter is
   *  configured. */
  async saveProduct(product) {
    const saved = await this._adapter.saveProduct(product);
    this._cache.productBySlug.set(saved.slug, saved);
    this._cache.allProducts = null; // invalidate aggregate caches
    this._cache.catalog = null;
    this._searchCache.clear();
    return saved;
  }

  async deleteProduct(slug) {
    await this._adapter.deleteProduct(slug);
    this._cache.productBySlug.delete(slug);
    this._cache.allProducts = null;
    this._cache.catalog = null;
    this._searchCache.clear();
  }
}

// Singleton instance used app-wide.
export const productService = new ProductService();
export { ProductService };
