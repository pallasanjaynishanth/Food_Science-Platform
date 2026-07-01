import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { CatalogItemDetail } from "../components/legacy/PlatformComponents.jsx";
import { useLegacyNav } from "../router/useLegacyNav.js";
import { setPageMeta, makeTitle } from "../utils/seo.js";

export default function CatalogItemRoute() {
  const { id } = useParams();
  const { setPage } = useLegacyNav();

  useEffect(() => {
    setPageMeta({ title: makeTitle("Product Detail"), description: "Lightweight catalog entry with NOVA, shelf life, and storage information." });
  }, [id]);

  return <CatalogItemDetail itemId={id} setPage={setPage} />;
}
