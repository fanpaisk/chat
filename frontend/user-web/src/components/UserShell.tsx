import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";

import { clearStoredAuth, getStoredAuth } from "../utils/storage";

type Props = {
  title: string;
  description: string;
  children: ReactNode;
};

export default function UserShell({ title, description, children }: Props) {
  const navigate = useNavigate();
  const auth = getStoredAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className={sidebarCollapsed ? "page shell-page sidebar-collapsed" : "page shell-page"}>
      <aside className={sidebarCollapsed ? "sidebar-card user-shell-sidebar shell-sidebar collapsed" : "sidebar-card user-shell-sidebar shell-sidebar"}>
        <div className="shell-sidebar-header">
          <div className="shell-sidebar-title-row">
            <p className="eyebrow">用户端</p>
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
              <NavLink to="/chat" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>聊天主页</NavLink>
              <NavLink to="/profile" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>个人中心</NavLink>
              <NavLink to="/plans" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>会员套餐</NavLink>
              <NavLink to="/orders" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>我的订单</NavLink>
            </nav>
            <button
              className="secondary-button block-button"
              onClick={() => {
                clearStoredAuth();
                navigate("/login");
              }}
            >
              退出登录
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
          <span className="status-chip">{auth?.user.isMember ? "MEMBER" : auth?.user.role}</span>
        </div>
        {children}
      </main>
    </div>
  );
}

