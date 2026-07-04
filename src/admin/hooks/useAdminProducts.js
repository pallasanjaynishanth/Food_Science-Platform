import { useState, useEffect, useCallback, useRef } from "react";
import { adminProductService, adminAdapter } from "../services/adminProductService.js";
import { validateProduct } from "../services/validateProduct.js";

/**
 * useAdminProducts
 * -----------------------------------------------------------------------
 * Central hook for admin product management. Provides:
 *   products     – current list (merged base + overrides)
 *   loading      – initial load flag
 *   error        – load error
 *   save(p)      – create or update a product (validates first)
 *   remove(slug) – soft-delete
 *   duplicate(p) – copy with a new slug
 *   refresh()    – reload from service
 *   stats        – dashboard statistics
 * -----------------------------------------------------------------------
 */
export function useAdminProducts() {
  const [products, setProducts]   = useState([]);
  const [loading,  setLoading]    = useState(true);
  const [error,    setError]      = useState(null);
  const loadedRef = useRef(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // adminProductService shares the same base data but overlays overrides
      const all = await adminProductService.getAllProducts();
      setProducts(all);
    } catch (e) {
      setError(e.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    refresh();
  }, [refresh]);

  const save = useCallback(async (product) => {
    const slugs = products.map(p => p.slug);
    const originalSlug = product._originalSlug || null;
    const { valid, errors, warnings } = validateProduct(product, { existingSlugs: slugs, originalSlug });
    if (!valid) return { ok: false, errors, warnings };

    try {
      const saved = await adminProductService.saveProduct(product);
      setProducts(prev => {
        const idx = prev.findIndex(p => p.slug === saved.slug);
        return idx >= 0
          ? prev.map(p => p.slug === saved.slug ? saved : p)
          : [...prev, saved];
      });
      return { ok: true, product: saved, warnings };
    } catch (e) {
      return { ok: false, errors: [{ field: "general", message: e.message }], warnings: [] };
    }
  }, [products]);

  const remove = useCallback(async (slug) => {
    await adminProductService.deleteProduct(slug);
    setProducts(prev => prev.filter(p => p.slug !== slug));
  }, []);

  const duplicate = useCallback(async (product) => {
    const newSlug = `${product.slug}_copy`;
    const copy = {
      ...product,
      slug:      newSlug,
      id:        newSlug,
      name:      `${product.name} (Copy)`,
      source:    "admin-duplicate",
      _adminSavedAt: undefined,
      _originalSlug: undefined,
    };
    return save(copy);
  }, [save]);

  const stats = useCallback(() => {
    const total         = products.length;
    const noImage       = products.filter(p => !p.image && !p.images?.length).length;
    const noNutrition   = products.filter(p => !p.labValues || Object.keys(p.labValues || {}).length === 0).length;
    const noScientific  = products.filter(p => !p.scientificName).length;
    const noFssai       = products.filter(p => !p.fssai?.reference).length;
    const noProcessing  = products.filter(p => !p.processingFlow?.length).length;
    const categories    = [...new Set(products.map(p => p.category).filter(Boolean))].length;
    const novaGroups    = [...new Set(products.map(p => p.nova).filter(Boolean))];
    const overrideStats = adminAdapter.getStoreStats();
    const recent        = [...products]
      .filter(p => p._adminSavedAt)
      .sort((a, b) => new Date(b._adminSavedAt) - new Date(a._adminSavedAt))
      .slice(0, 5);

    return { total, noImage, noNutrition, noScientific, noFssai, noProcessing, categories, novaGroups, overrideStats, recent };
  }, [products]);

  return { products, loading, error, save, remove, duplicate, refresh, stats };
}
