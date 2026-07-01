import { useEffect } from "react";
import { useParams } from "react-router-dom";
import {
  MicrobiologyHub,
  MicroOrgProfile,
  MicroBriefProfile,
  MICROORGANISMS,
  MICRO_BRIEF,
} from "../components/legacy/PlatformComponents.jsx";
import { useLegacyNav } from "../router/useLegacyNav.js";
import { setPageMeta, makeTitle } from "../utils/seo.js";

export function MicrobiologyRoute() {
  const { setPage } = useLegacyNav();
  useEffect(() => {
    setPageMeta({
      title: makeTitle("Microbiology Hub"),
      description: "Food microbiology reference — pathogens, spoilage organisms, HACCP criteria, and thermal process data.",
    });
  }, []);
  return <MicrobiologyHub setPage={setPage} />;
}

export function MicroOrgRoute() {
  const { id } = useParams();
  const { setPage } = useLegacyNav();
  const org = MICROORGANISMS.find((o) => o.id === id);
  useEffect(() => {
    setPageMeta({
      title: makeTitle(org?.name ?? "Microorganism"),
      description: org ? `${org.name} — food safety profile, thermal resistance, isolation methods, and regulatory status.` : "Microorganism detail.",
    });
  }, [org]);
  return <MicroOrgProfile org={org} onBack={() => setPage("micro")} />;
}

export function MicroBriefRoute() {
  const { id } = useParams();
  const { setPage } = useLegacyNav();
  const org = MICRO_BRIEF.find((o) => o.id === id);
  useEffect(() => {
    setPageMeta({
      title: makeTitle(org?.name ?? "Microorganism"),
      description: org ? `Quick reference for ${org.name} in food microbiology.` : "Microorganism brief.",
    });
  }, [org]);
  return <MicroBriefProfile org={org} onBack={() => setPage("micro")} />;
}
