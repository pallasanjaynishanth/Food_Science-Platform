import { ProductService } from "../../services/productService/ProductService.js";
import { LocalStorageAdminAdapter } from "./LocalStorageAdminAdapter.js";

/**
 * adminProductService
 * -----------------------------------------------------------------------
 * A separate ProductService instance from the public `productService`.
 * Same stable API (.getProduct, .search, .saveProduct, .deleteProduct)
 * but backed by LocalStorageAdminAdapter which can write.
 *
 * To move to a real backend, one line changes here:
 *   adminProductService.configure(new RestApiAdapter({ baseUrl: "/api" }));
 * Nothing in any admin component changes.
 * -----------------------------------------------------------------------
 */
export const adminAdapter = new LocalStorageAdminAdapter();
export const adminProductService = new ProductService(adminAdapter);
