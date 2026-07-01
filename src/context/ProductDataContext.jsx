import { createContext, useContext, useEffect, useState } from "react";
import { productService } from "../services/productService";

/**
 * ProductDataContext
 * ----------------------------------------------------------------------------
 * Single loading gate for the whole app. On mount, App calls productService
 * .init() (hierarchy + catalog + byproducts — cheap) and getAllProducts()
 * (the 7-to-100,000 detailed product JSON files — code-split, parallel).
 * Once both resolve, this context exposes the data in the SAME shape the
 * legacy module-level consts had:
 *
 *   PRODUCTS   -> { [slug]: productObject }   (was: const PRODUCTS = {...})
 *   CATALOG    -> productObject[]             (was: const CATALOG = [...])
 *   HIERARCHY  -> nova tree object            (was: const HIERARCHY = {...})
 *   BYPRODUCTS -> productObject[]             (was: const BYPRODUCTS = [...])
 *
 * This is what makes Milestone 3 a low-risk, mechanical change: every
 * component keeps reading PRODUCTS[x], CATALOG.find(...), HIERARCHY[nova]
 * exactly as before — they just pull `{ PRODUCTS, CATALOG, HIERARCHY }`
 * from useProductData() instead of closing over module constants.
 *
 * Swapping to a real backend later only changes what productService is
 * configured with (see ProductService.configure) — this context, and every
 * component using it, stays untouched.
 * ----------------------------------------------------------------------------
 */
const ProductDataContext = createContext(null);

export function ProductDataProvider({ children, loadingFallback = null }) {
  const [state, setState] = useState({
    ready: false,
    error: null,
    PRODUCTS: {},
    CATALOG: [],
    HIERARCHY: {},
    BYPRODUCTS: [],
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await productService.init();
        await productService.getAllProducts(); // populates cache for getProductsMapSync()
        if (cancelled) return;
        setState({
          ready: true,
          error: null,
          PRODUCTS: productService.getProductsMapSync(),
          CATALOG: productService.getCatalogSync(),
          HIERARCHY: productService.getHierarchySync(),
          BYPRODUCTS: productService.getByproductsSync(),
        });
      } catch (err) {
        if (!cancelled) setState((s) => ({ ...s, error: err }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!state.ready) {
    return loadingFallback;
  }

  if (state.error) {
    throw state.error; // let an error boundary (or dev overlay) surface it
  }

  return (
    <ProductDataContext.Provider value={state}>
      {children}
    </ProductDataContext.Provider>
  );
}

export function useProductData() {
  const ctx = useContext(ProductDataContext);
  if (!ctx) {
    throw new Error("useProductData() must be used within <ProductDataProvider>");
  }
  return ctx;
}
