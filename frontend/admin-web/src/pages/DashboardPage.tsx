import { useEffect, useState } from "react";

import http from "../api/http";
import AdminShell from "../components/AdminShell";

type Session = {
  userId: number;
  username: string;
  role: string;
  memberExpireAt: string | null;
};

export default function DashboardPage() {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    async function loadSession() {
      try {
        const response = await http.get("/admin/session");
        setSession(response.data);
      } catch {
        setSession(null);
      }
    }

    loadSession();
  }, []);

  return (
    <AdminShell title="管理后台首页" description="这里展示当前管理员会话信息和后台入口。">
      <div className="module-grid">
        <div className="module-card">
          <h3>当前管理员</h3>
          <p>{session?.username ?? "未加载"}</p>
        </div>
        <div className="module-card">
          <h3>角色</h3>
          <p>{session?.role ?? "未加载"}</p>
        </div>
        <div className="module-card">
          <h3>会员到期</h3>
          <p>{session?.memberExpireAt ?? "管理员默认拥有会员权益"}</p>
        </div>
      </div>
    </AdminShell>
  );
}
