import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { AuthProvider } from "@/i18n/AuthContext";
import { Toaster } from "@/components/ui/toaster";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const Index = lazy(() => import("@/pages/Index"));
const District = lazy(() => import("@/pages/District"));
const BarPage = lazy(() => import("@/pages/BarPage"));
const Business = lazy(() => import("@/pages/Business"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const AdminLogin = lazy(() => import("@/pages/AdminLogin"));
const Account = lazy(() => import("@/pages/Account"));
const Community = lazy(() => import("@/pages/Community"));
const AdminLayout = lazy(() => import("@/components/admin/AdminLayout"));
const AdminOverview = lazy(() => import("@/pages/admin/AdminOverview"));
const AdminBars = lazy(() => import("@/pages/admin/AdminBars"));
const AdminAudit = lazy(() => import("@/pages/admin/AdminAudit"));
const AdminReports = lazy(() => import("@/pages/admin/AdminReports"));

const AppShell = () => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  return (
    <div className="min-h-screen bg-background text-foreground">
      {!isAdmin && <Navbar />}
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/district/:districtId" element={<District />} />
        <Route path="/bar/:barId" element={<BarPage />} />
        <Route path="/for-business" element={<Business />} />
        <Route path="/account" element={<Account />} />
        <Route path="/community" element={<Community />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverview />} />
          <Route path="bars" element={<AdminBars />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="audit" element={<AdminAudit />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
      {!isAdmin && <Footer />}
    </div>
  );
};

const App = () => (
  <LanguageProvider>
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={null}>
          <AppShell />
        </Suspense>
        <Toaster />
      </BrowserRouter>
    </AuthProvider>
  </LanguageProvider>
);

export default App;
