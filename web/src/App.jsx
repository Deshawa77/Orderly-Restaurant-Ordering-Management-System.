import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AuthLayout from "./components/layout/AuthLayout.jsx";
import AppLayout from "./components/layout/AppLayout.jsx";
import AdminLayout from "./components/layout/AdminLayout.jsx";
import ProtectedRoute from "./components/routing/ProtectedRoute.jsx";
import GuestRoute from "./components/routing/GuestRoute.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx";
import AdminUsersPage from "./pages/AdminUsersPage.jsx";
import AdminUserDetailPage from "./pages/AdminUserDetailPage.jsx";
import AdminCategoriesPage from "./pages/AdminCategoriesPage.jsx";
import AdminOrdersPage from "./pages/AdminOrdersPage.jsx";
import AdminMenuPage from "./pages/AdminMenuPage.jsx";
import AdminAnalyticsPage from "./pages/AdminAnalyticsPage.jsx";
import AdminSettingsPage from "./pages/AdminSettingsPage.jsx";
import { useReducedMotion } from "./hooks/useReducedMotion.js";
import { isWebGL2Available } from "./utils/webgl.js";

// three.js is big, so the 3D scene is loaded separately. The forms show up
// straight away and the scene fades in when it's ready.
const RestaurantScene = lazy(() => import("./components/three/RestaurantScene.jsx"));

// Which dish the 3D ring turns to for each page
function getSceneMode(pathname) {
  if (pathname.startsWith("/signup")) return "signup";
  if (pathname.startsWith("/forgot-password") || pathname.startsWith("/reset-password")) return "forgot";
  if (pathname.startsWith("/home")) return "home";
  if (pathname.startsWith("/profile")) return "profile";
  return "login";
}

export default function App() {
  const location = useLocation();
  const reducedMotion = useReducedMotion();
  const [glSupported] = useState(isWebGL2Available);
  // The admin dashboard has its own dining-room background (admin.css),
  // so the 3D scene is only loaded for the customer-facing pages
  const showScene = glSupported && !location.pathname.startsWith("/admin");

  // CSS uses this class to show a gradient instead of the 3D background
  useEffect(() => {
    document.documentElement.classList.toggle("gl-fallback", !glSupported);
  }, [glSupported]);

  return (
    <>
      {showScene && (
        <Suspense fallback={null}>
          <RestaurantScene mode={getSceneMode(location.pathname)} reducedMotion={reducedMotion} />
        </Suspense>
      )}

      <Routes>
        {/* Signed-out pages */}
        <Route
          element={
            <GuestRoute>
              <AuthLayout />
            </GuestRoute>
          }
        >
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          {/* The API's reset email links to FRONTEND_URL/reset-password?token=... */}
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        {/* Signed-in pages */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/home" element={<HomePage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* Admin dashboard with its own sidebar layout. USER_MANAGE is an
            ADMIN-only permission, so this keeps customers and staff out
            (the API checks every request again anyway). */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute permission="USER_MANAGE">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="menu" element={<AdminMenuPage />} />
          <Route
            path="categories"
            element={
              <ProtectedRoute permission="CATEGORY_MANAGE">
                <AdminCategoriesPage />
              </ProtectedRoute>
            }
          />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="users/:id" element={<AdminUserDetailPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
}
