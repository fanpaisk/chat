import type { ReactNode } from "react";
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import { clearStoredAuth, getStoredAuth } from "../utils/storage";

type Props = {
  title: string;
  description: string;
  children: ReactNode;
};

export default function AdminShell({ title, description, children }: Props) {
  const navigate = useNavigate();
  const auth = getStoredAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className={sidebarCollapsed ? "page dashboard-page sidebar-collapsed" : "page dashboard-page"}>
      <aside className={sidebarCollapsed ? "sidebar-card admin-sidebar shell-sidebar collapsed" : "sidebar-card admin-sidebar shell-sidebar"}>
        <div className="shell-sidebar-header">
          <div className="shell-sidebar-title-row">
            <p className="eyebrow">管理后台</p>
            <button
              type="button"
              className="secondary-button sidebar-toggle"
              onClick={() => setSidebarCollapsed((value) => !value)}
              aria-label={sidebarCollapsed ? "展开侧边栏" : "收起侧边栏"}
              title={sidebarCollapsed ? "展开侧边栏" : "收起侧边栏"}
            >
              {sidebarCollapsed ? ">>" : "<<"}
            </button>
          </div>
          {!sidebarCollapsed ? (
            <>
              <h2>{auth?.user.username}</h2>
              <p className="muted">角色：{auth?.user.role}</p>
            </>
          ) : null}
        </div>
        {!sidebarCollapsed ? (
          <>
            <nav className="nav-list">
              <NavLink to="/dashboard" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>后台首页</NavLink>
              <NavLink to="/chat" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>聊天主页</NavLink>
              <NavLink to="/users" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>用户管理</NavLink>
              <NavLink to="/plans" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>套餐管理</NavLink>
              <NavLink to="/payment-config" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>支付配置</NavLink>
              <NavLink to="/models" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>模型管理</NavLink>
              <NavLink to="/orders" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>订单管理</NavLink>
              <NavLink to="/payment-callbacks" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>回调日志</NavLink>
              <NavLink to="/operation-logs" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>操作日志</NavLink>
            </nav>
            <button
              className="secondary-button block-button"
              onClick={() => {
                clearStoredAuth();
                navigate("/login");
              }}
            >
              退出后台
            </button>
          </>
        ) : null}
      </aside>
      <main className="content-card shell-content-card">
        <div className="header-row">
          <div>

            <h1>{title}</h1>
            <p className="muted">{description}</p>
          </div>
          <span className="status-chip">ADMIN</span>
        </div>
        {children}
      </main>
    </div>
  );
}

