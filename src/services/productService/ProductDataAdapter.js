/**
 * ProductDataAdapter — the contract every data source must satisfy.
 *
 * This is the seam that makes ProductService source-agnostic. A class is
 * an "adapter" if it implements all of these async methods. Today we ship
 * LocalJsonAdapter; later we can add RestApiAdapter, SupabaseAdapter,
 * PostgresAdapter, AiGeneratedAdapter, or a CompositeAdapter that merges
 * several — without ProductService or any React component changing.
 *
 * All methods are async, even the local JSON one, so swapping the adapter
 * never changes call sites in ProductService.
 *
 * @typedef {Object} ProductDataAdapter
 * @property {() => Promise<Array<object>>} getAllProducts
 * @property {(slug: string) => Promise<object|null>} getProductBySlug
 * @property {() => Promise<object>} getHierarchy
 * @property {() => Promise<Array<object>>} getCatalog
 * @property {() => Promise<Array<object>>} getByproducts
 * @property {(query: SearchQuery) => Promise<Array<object>>} search
 * @property {(product: object) => Promise<object>} saveProduct  // create/update, future write path (AI/admin)
 * @property {(slug: string) => Promise<void>} deleteProduct
 */

/**
 * @typedef {Object} SearchQuery
 * @property {string} [text]            free text across name/scientific/keywords/tags
 * @property {number} [nova]            filter by NOVA group (1-4)
 * @property {string} [category]
 * @property {string} [subcategory]
 * @property {number} [page]            1-based
 * @property {number} [pageSize]
 * @property {"name"|"nova"|"relevance"} [sortBy]
 */

/** Base class — adapters may extend this to get a clear "not implemented" error for write methods they don't support yet. */
export class BaseProductDataAdapter {
  async getAllProducts() { throw new Error("getAllProducts() not implemented"); }
  async getProductBySlug(_slug) { throw new Error("getProductBySlug() not implemented"); }
  async getHierarchy() { throw new Error("getHierarchy() not implemented"); }
  async getCatalog() { throw new Error("getCatalog() not implemented"); }
  async getByproducts() { throw new Error("getByproducts() not implemented"); }
  async search(_query) { throw new Error("search() not implemented"); }
  async saveProduct(_product) { throw new Error("saveProduct() not implemented (read-only adapter)"); }
  async deleteProduct(_slug) { throw new Error("deleteProduct() not implemented (read-only adapter)"); }
}
