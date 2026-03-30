import type { ReactElement } from "react";
import { Navigate, createBrowserRouter } from "react-router-dom";

import ChatPage from "../pages/ChatPage";
import LoginPage from "../pages/LoginPage";
import OrdersPage from "../pages/OrdersPage";
import PaymentResultPage from "../pages/PaymentResultPage";
import PlansPage from "../pages/PlansPage";
import ProfilePage from "../pages/ProfilePage";
import RegisterPage from "../pages/RegisterPage";
import { getStoredAuth } from "../utils/storage";

function ProtectedRoute({ children }: { children: ReactElement }) {
  const auth = getStoredAuth();
  if (!auth?.accessToken) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/chat" replace /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  { path: "/chat", element: <ProtectedRoute><ChatPage /></ProtectedRoute> },
  { path: "/profile", element: <ProtectedRoute><ProfilePage /></ProtectedRoute> },
  { path: "/plans", element: <ProtectedRoute><PlansPage /></ProtectedRoute> },
  { path: "/orders", element: <ProtectedRoute><OrdersPage /></ProtectedRoute> },
  { path: "/payment-result/:orderNo", element: <ProtectedRoute><PaymentResultPage /></ProtectedRoute> },
]);