import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { CatalogBrowser } from "../components/legacy/PlatformComponents.jsx";
import { useLegacyNav } from "../router/useLegacyNav.js";
import { setPageMeta, makeTitle } from "../utils/seo.js";

export default function CatalogRoute() {
  const { setPage } = useLegacyNav();
  const [searchParams] = useSearchParams();
  const nova = searchParams.get("nova") || "all";

  useEffect(() => {
    const label = nova !== "all" ? `NOVA ${nova} Products` : "Farm-to-Fork Product Library";
    setPageMeta({
      title: makeTitle(label),
      description: "760+ Indian food products with NOVA classification, shelf life, storage conditions, and FSSAI references.",
    });
  }, [nova]);

  return <CatalogBrowser setPage={setPage} initialNovaFilter={nova} />;
}
