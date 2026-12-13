import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AuthLayout from "./components/layout/AuthLayout.jsx";
import ProtectedRoute from "./components/routing/ProtectedRoute.jsx";
import GuestRoute from "./components/routing/GuestRoute.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import { useReducedMotion } from "./hooks/useReducedMotion.js";
import { isWebGL2Available } from "./utils/webgl.js";

// three.js is big, so the 3D scene is loaded separately. The forms show up
// straight away and the scene fades in when it's ready.
const RestaurantScene = lazy(() => import("./components/three/RestaurantScene.jsx"));

function getSceneMode(pathname) {
  if (pathname.startsWith("/signup")) return "signup";
  if (pathname.startsWith("/home")) return "home";
  return "login";
}

export default function App() {
  const location = useLocation();
  const reducedMotion = useReducedMotion();
  const [glSupported] = useState(isWebGL2Available);

  // CSS uses this class to show a gradient instead of the 3D background
  useEffect(() => {
    document.documentElement.classList.toggle("gl-fallback", !glSupported);
  }, [glSupported]);

  return (
    <>
      {glSupported && (
        <Suspense fallback={null}>
          <RestaurantScene mode={getSceneMode(location.pathname)} reducedMotion={reducedMotion} />
        </Suspense>
      )}

      <Routes>
        <Route
          element={
            <GuestRoute>
              <AuthLayout />
            </GuestRoute>
          }
        >
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
        </Route>

        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
}
