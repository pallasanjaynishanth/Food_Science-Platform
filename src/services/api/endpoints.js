/**
 * Future backend endpoint map. Not called by anything yet — RestApiAdapter
 * builds its own paths today, but as the API grows (auth, bulk import,
 * AI generation, admin review queue) this becomes the single source of
 * truth both the adapter and the admin panel import from.
 */
export const API_ENDPOINTS = {
  products: "/products",
  productBySlug: (slug) => `/products/${slug}`,
  categories: "/categories",
  hierarchy: "/hierarchy",
  catalog: "/catalog",
  byproducts: "/byproducts",
  search: "/search",
  nova: "/nova",
  bulkImport: "/import/bulk",
  aiGenerate: "/ai/generate-product",
  reviewQueue: "/admin/review-queue",
};
