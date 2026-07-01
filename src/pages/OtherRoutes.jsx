import { useEffect } from "react";
import {
  ProcessingOverviewPage,
  SpoilageIDPage,
  QuizPage,
  FlashcardsPage,
  FSSAIHub,
} from "../components/legacy/PlatformComponents.jsx";
import { useLegacyNav } from "../router/useLegacyNav.js";
import { setPageMeta, makeTitle } from "../utils/seo.js";

export function ProcessingRoute() {
  const { setPage } = useLegacyNav();
  useEffect(() => {
    setPageMeta({ title: makeTitle("Processing Overview"), description: "Unit operations, processing flow sheets, and technology comparisons for Indian food products." });
  }, []);
  return <ProcessingOverviewPage setPage={setPage} />;
}

export function SpoilageRoute() {
  const { setPage } = useLegacyNav();
  useEffect(() => {
    setPageMeta({ title: makeTitle("Spoilage ID"), description: "Visual and sensory identification guide for food spoilage defects." });
  }, []);
  return <SpoilageIDPage setPage={setPage} />;
}

export function QuizRoute() {
  const { setPage } = useLegacyNav();
  useEffect(() => {
    setPageMeta({ title: makeTitle("Quiz"), description: "Test your food science knowledge with NOVA, FSSAI, microbiology, and processing questions." });
  }, []);
  return <QuizPage setPage={setPage} />;
}

export function FlashcardsRoute() {
  const { setPage } = useLegacyNav();
  useEffect(() => {
    setPageMeta({ title: makeTitle("Flashcards"), description: "Quick-review flashcards for food science exam preparation." });
  }, []);
  return <FlashcardsPage setPage={setPage} />;
}

export function FSSAIRoute() {
  const { setPage } = useLegacyNav();
  useEffect(() => {
    setPageMeta({ title: makeTitle("FSSAI Hub"), description: "FSSAI regulations, standards references, and compliance notes for Indian food products." });
  }, []);
  return <FSSAIHub setPage={setPage} />;
}
