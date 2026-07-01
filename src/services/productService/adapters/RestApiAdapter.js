import { BaseProductDataAdapter } from "../ProductDataAdapter.js";

/**
 * RestApiAdapter
 * ----------------------------------------------------------------------------
 * Talks to the future backend described in Steps 11-13 (REST -> Postgres).
 * Not wired up by default yet — this is the documented target shape so that
 * switching ProductService's adapter later is a one-line config change, not
 * a rewrite. Endpoints match services/api/endpoints.js.
 * ----------------------------------------------------------------------------
 */
export class RestApiAdapter extends BaseProductDataAdapter {
  constructor({ baseUrl, fetchImpl = fetch, headers = {} } = {}) {
    super();
    if (!baseUrl) throw new Error("RestApiAdapter requires a baseUrl");
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.fetchImpl = fetchImpl;
    this.headers = headers;
  }

  async _get(path) {
    const res = await this.fetchImpl(`${this.baseUrl}${path}`, { headers: this.headers });
    if (!res.ok) throw new Error(`RestApiAdapter GET ${path} failed: ${res.status}`);
    return res.json();
  }

  async _write(path, method, body) {
    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...this.headers },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`RestApiAdapter ${method} ${path} failed: ${res.status}`);
    return res.json();
  }

  async getAllProducts() {
    const { items } = await this._get("/products?pageSize=10000");
    return items;
  }

  async getProductBySlug(slug) {
    try {
      return await this._get(`/products/${slug}`);
    } catch {
      return null;
    }
  }

  async getHierarchy() {
    return this._get("/hierarchy");
  }

  async getCatalog() {
    return this._get("/catalog");
  }

  async getByproducts() {
    return this._get("/byproducts");
  }

  async search(query = {}) {
    const params = new URLSearchParams(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== "")
    );
    return this._get(`/search?${params.toString()}`);
  }

  async saveProduct(product) {
    return product.id
      ? this._write(`/products/${product.id}`, "PUT", product)
      : this._write("/products", "POST", product);
  }

  async deleteProduct(slug) {
    await this._write(`/products/${slug}`, "DELETE");
  }
}
