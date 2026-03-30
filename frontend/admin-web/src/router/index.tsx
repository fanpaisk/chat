import type { ReactElement } from "react";
import { Navigate, createBrowserRouter } from "react-router-dom";

import ChatPage from "../pages/ChatPage";
import DashboardPage from "../pages/DashboardPage";
import LoginPage from "../pages/LoginPage";
import ModelsPage from "../pages/ModelsPage";
import OperationLogsPage from "../pages/OperationLogsPage";
import OrdersPage from "../pages/OrdersPage";
import PaymentCallbacksPage from "../pages/PaymentCallbacksPage";
import PaymentConfigPage from "../pages/PaymentConfigPage";
import PlansPage from "../pages/PlansPage";
import UsersPage from "../pages/UsersPage";
import { getStoredAuth } from "../utils/storage";

function AdminRoute({ children }: { children: ReactElement }) {
  const auth = getStoredAuth();
  if (!auth?.accessToken || auth.user.role !== "ADMIN") {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/dashboard" replace /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/dashboard", element: <AdminRoute><DashboardPage /></AdminRoute> },
  { path: "/chat", element: <AdminRoute><ChatPage /></AdminRoute> },
  { path: "/users", element: <AdminRoute><UsersPage /></AdminRoute> },
  { path: "/plans", element: <AdminRoute><PlansPage /></AdminRoute> },
  { path: "/payment-config", element: <AdminRoute><PaymentConfigPage /></AdminRoute> },
  { path: "/models", element: <AdminRoute><ModelsPage /></AdminRoute> },
  { path: "/orders", element: <AdminRoute><OrdersPage /></AdminRoute> },
  { path: "/payment-callbacks", element: <AdminRoute><PaymentCallbacksPage /></AdminRoute> },
  { path: "/operation-logs", element: <AdminRoute><OperationLogsPage /></AdminRoute> },
]);
