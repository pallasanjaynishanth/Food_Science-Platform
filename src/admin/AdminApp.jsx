import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import AdminLayout from "./components/AdminLayout.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";
import { ErrorBoundary } from "../components/ErrorBoundary.jsx";

// All admin pages are lazy — none of this code appears in the public bundle.
// A visitor who never goes to /admin downloads zero admin JS.
const DashboardPage   = lazy(() => import("./pages/DashboardPage.jsx"));
const ProductListPage = lazy(() => import("./pages/ProductListPage.jsx"));
const ProductWizard   = lazy(() => import("./pages/ProductWizard.jsx"));
const ImportPage      = lazy(() => import("./pages/ImportPage.jsx"));
const CategoryPage    = lazy(() => import("./pages/CategoryPage.jsx").then(m => ({ default: m.CategoryPage })));
const NovaPage        = lazy(() => import("./pages/OtherAdminPages.jsx").then(m => ({ default: m.NovaPage })));
const ImageManagerPage= lazy(() => import("./pages/OtherAdminPages.jsx").then(m => ({ default: m.ImageManagerPage })));
const AIQueuePage     = lazy(() => import("./pages/OtherAdminPages.jsx").then(m => ({ default: m.AIQueuePage })));
const SettingsPage    = lazy(() => import("./pages/OtherAdminPages.jsx").then(m => ({ default: m.SettingsPage })));

function AdminPage({ children, skeletonCards = 4 }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageSkeleton cards={skeletonCards} />}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}

export default function AdminApp() {
  return (
    <AdminLayout>
      <Routes>
        <Route index element={<AdminPage><DashboardPage /></AdminPage>} />

        <Route path="products" element={<AdminPage><ProductListPage /></AdminPage>} />
        <Route path="products/new" element={<AdminPage skeletonCards={2}><ProductWizard /></AdminPage>} />
        <Route path="products/:slug/edit" element={<AdminPage skeletonCards={2}><ProductWizard /></AdminPage>} />

        <Route path="categories" element={<AdminPage><CategoryPage /></AdminPage>} />
        <Route path="nova"       element={<AdminPage><NovaPage /></AdminPage>} />
        <Route path="import"     element={<AdminPage skeletonCards={2}><ImportPage /></AdminPage>} />
        <Route path="images"     element={<AdminPage><ImageManagerPage /></AdminPage>} />
        <Route path="ai-queue"   element={<AdminPage><AIQueuePage /></AdminPage>} />
        <Route path="settings"   element={<AdminPage skeletonCards={2}><SettingsPage /></AdminPage>} />

        {/* Catch unknown /admin/* paths */}
        <Route path="*" element={
          <div style={{ textAlign: "center", padding: 60 }}>
            <div style={{ fontSize: 40 }}>🔍</div>
            <h2 style={{ fontWeight: 700, marginTop: 12 }}>Admin page not found</h2>
          </div>
        } />
      </Routes>
    </AdminLayout>
  );
}
