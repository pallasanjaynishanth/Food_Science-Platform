import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { ProductDetailPage } from "../components/legacy/PlatformComponents.jsx";
import { useLegacyNav } from "../router/useLegacyNav.js";
import { setPageMeta, makeTitle } from "../utils/seo.js";
import { useProductData } from "../context/ProductDataContext.jsx";

export default function ProductRoute() {
  const { slug } = useParams();
  const { setPage } = useLegacyNav();
  const { PRODUCTS } = useProductData();
  const prod = PRODUCTS[slug];

  useEffect(() => {
    if (prod) {
      setPageMeta({
        title: makeTitle(prod.name),
        description: prod.overview
          ? prod.overview.replace(/<[^>]+>/g, "").slice(0, 155) + "…"
          : `Full scientific profile for ${prod.name} — NOVA ${prod.nova}, processing flow, microbiology, FSSAI.`,
        image: prod.image || null,
        type: "article",
      });
    } else {
      setPageMeta({ title: makeTitle("Product"), description: "Food product deep-dive." });
    }
  }, [prod, slug]);

  return <ProductDetailPage productKey={slug} setPage={setPage} />;
}
