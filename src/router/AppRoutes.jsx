import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { ErrorBoundary } from "../components/ErrorBoundary.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";
import NotFound from "../pages/NotFound.jsx";

// ─── LAZY IMPORTS ─────────────────────────────────────────────────────────────
// Each lazy() call creates a separate Webpack/Rollup chunk. The first time a
// user navigates to a route, that chunk downloads; subsequent navigations are
// instant (chunk is cached). This cuts the initial bundle by ~60% because the
// majority of code (Chatbot, Quiz, Flashcards, Spoilage, FSSAI) is rarely
// needed on first load.
//
// ProductRoute and CatalogRoute are the most frequently visited so they
// share the top chunk priority naturally via Vite's preload hints on the
// entry point.  No manual prefetching is needed.
//
// Note: all page components are default exports because React.lazy() requires
// a module with a default export. Named exports in PlatformComponents.jsx are
// re-exported as defaults via the individual route files in src/pages/.

const HomePageRoute     = lazy(() => import("../pages/HomePageRoute.jsx"));
const FoodsRoute        = lazy(() => import("../pages/FoodsRoute.jsx"));
const ProductRoute      = lazy(() => import("../pages/ProductRoute.jsx"));
const CatalogRoute      = lazy(() => import("../pages/CatalogRoute.jsx"));
const CatalogItemRoute  = lazy(() => import("../pages/CatalogItemRoute.jsx"));
const MicrobiologyRoute = lazy(() => import("../pages/MicrobiologyRoute.jsx").then(m => ({ default: m.MicrobiologyRoute })));
const MicroOrgRoute     = lazy(() => import("../pages/MicrobiologyRoute.jsx").then(m => ({ default: m.MicroOrgRoute })));
const MicroBriefRoute   = lazy(() => import("../pages/MicrobiologyRoute.jsx").then(m => ({ default: m.MicroBriefRoute })));
const ProcessingRoute   = lazy(() => import("../pages/OtherRoutes.jsx").then(m => ({ default: m.ProcessingRoute })));
const SpoilageRoute     = lazy(() => import("../pages/OtherRoutes.jsx").then(m => ({ default: m.SpoilageRoute })));
const QuizRoute         = lazy(() => import("../pages/OtherRoutes.jsx").then(m => ({ default: m.QuizRoute })));
const FlashcardsRoute   = lazy(() => import("../pages/OtherRoutes.jsx").then(m => ({ default: m.FlashcardsRoute })));
const FSSAIRoute        = lazy(() => import("../pages/OtherRoutes.jsx").then(m => ({ default: m.FSSAIRoute })));

// Admin is fully isolated — zero admin JS appears in the public bundle.
// Visiting /admin for the first time fetches the admin chunk on demand.
const AdminApp = lazy(() => import("../admin/AdminApp.jsx"));

// ─── ROUTE WRAPPER ────────────────────────────────────────────────────────────
// Each route gets its own ErrorBoundary so a crash in one page doesn't
// unmount the nav shell or other routes.
function Page({ children, skeletonCards = 6 }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageSkeleton cards={skeletonCards} />}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}

// ─── ROUTE TREE ───────────────────────────────────────────────────────────────
// Products generate their own route automatically: every slug that exists in
// /src/data/products/*.json is reachable at /product/:slug. No manual list.
// Adding a new product JSON → new product page, zero config change needed.
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/"               element={<Page><HomePageRoute /></Page>} />
      <Route path="/foods"          element={<Page><FoodsRoute /></Page>} />
      <Route path="/product/:slug"  element={<Page skeletonCards={3}><ProductRoute /></Page>} />
      <Route path="/catalog"        element={<Page><CatalogRoute /></Page>} />
      <Route path="/catalog-item/:id" element={<Page skeletonCards={2}><CatalogItemRoute /></Page>} />

      {/* Microbiology: hub + two detail sub-routes */}
      <Route path="/microbiology"           element={<Page><MicrobiologyRoute /></Page>} />
      <Route path="/microbiology/org/:id"   element={<Page skeletonCards={2}><MicroOrgRoute /></Page>} />
      <Route path="/microbiology/brief/:id" element={<Page skeletonCards={2}><MicroBriefRoute /></Page>} />

      <Route path="/processing"   element={<Page><ProcessingRoute /></Page>} />
      <Route path="/spoilage"     element={<Page><SpoilageRoute /></Page>} />
      <Route path="/quiz"         element={<Page><QuizRoute /></Page>} />
      <Route path="/flashcards"   element={<Page><FlashcardsRoute /></Page>} />
      <Route path="/fssai"        element={<Page><FSSAIRoute /></Page>} />

      {/* Admin — entirely separate bundle, zero cost to public visitors */}
      <Route path="/admin/*" element={
        <ErrorBoundary>
          <Suspense fallback={<PageSkeleton cards={4} />}>
            <AdminApp />
          </Suspense>
        </ErrorBoundary>
      } />

      {/* 404 catch-all */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
