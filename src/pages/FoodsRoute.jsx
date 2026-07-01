import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { HierarchicalBrowser } from "../components/legacy/PlatformComponents.jsx";
import { useLegacyNav } from "../router/useLegacyNav.js";
import { setPageMeta, makeTitle } from "../utils/seo.js";

export default function FoodsRoute() {
  const { setPage } = useLegacyNav();
  const navigate = useNavigate();
  useEffect(() => {
    setPageMeta({ title: makeTitle("Food Library"), description: "Browse 1000+ food products organised by NOVA group, subclass, and category." });
  }, []);
  // HierarchicalBrowser's product card calls setSelectedProduct(slug) and
  // then setPage("product") as two separate calls. In the router world
  // those merge into a single navigate("/product/slug"), so we pass a
  // combined handler for setSelectedProduct.
  const handleSelectProduct = (slug) => navigate(`/product/${encodeURIComponent(slug)}`);
  return <HierarchicalBrowser setPage={setPage} setSelectedProduct={handleSelectProduct} />;
}
