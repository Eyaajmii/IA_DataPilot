import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AdminRoute from "./routes/AdminRoute";
import ProtectedRoute from "./routes/ProtectedRoute";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DatasetPage from "./pages/DatasetPage";
import UploadPage from "./pages/UploadPage";
import { useEffect } from "react";
//import PublicLayout from "./components/layout/PublicLayout";
//import LandingPage from "./pages/AccueilPage";
import PublicRoute from "./routes/PublicRoute";
import AppLayout from "./components/layout/AppLayout";
import DatasetsPage from "./pages/DatasetsPage";
import PublicLayout from "./components/layout/PublicLayout";
import LandingPage from "./pages/AccueilPage";
function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  return null;
}
export default function App() {
  return (
    <>
    <ScrollToTop />
    <Routes>
      <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
      </Route>
      <Route element={<PublicRoute />}>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
       </Route>
      <Route element={<ProtectedRoute />}>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/datasets" element={<DatasetsPage />} />
        <Route path="/datasets/:id" element={<DatasetPage />} />
        </Route>
      </Route>

      <Route element={<AdminRoute />}>
        <Route path="/admin/users" element={<div>Admin : utilisateurs</div>} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
    </>
  );
}