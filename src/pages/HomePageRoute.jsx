import { useEffect } from "react";
import { HomePage } from "../components/legacy/PlatformComponents.jsx";
import { useLegacyNav } from "../router/useLegacyNav.js";
import { setPageMeta } from "../utils/seo.js";

export default function HomePageRoute() {
  const { setPage } = useLegacyNav();
  useEffect(() => {
    setPageMeta({
      title: "Food Science Platform — NOVA, FSSAI, Microbiology & Processing",
      description:
        "Explore 1000+ Indian food products with NOVA classification, FSSAI standards, processing flow sheets, microbiology, and adulteration detection.",
    });
  }, []);
  return <HomePage setPage={setPage} />;
}
