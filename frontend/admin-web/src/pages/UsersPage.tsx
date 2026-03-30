import { FormEvent, useEffect, useState } from "react";

import http from "../api/http";
import AdminShell from "../components/AdminShell";

type UserItem = {
  id: number;
  username: string;
  role: "USER" | "ADMIN";
  accountStatus: "ACTIVE" | "DISABLED" | "LOCKED";
  memberExpireAt: string | null;
  isMember: boolean;
  createdAt: string;
};

export default function UsersPage() {
  const [keyword, setKeyword] = useState("");
  const [durationDays, setDurationDays] = useState(30);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadUsers(searchKeyword = "") {
    setLoading(true);
    setError("");
    try {
      const response = await http.get(`/admin/users${searchKeyword ? `?keyword=${encodeURIComponent(searchKeyword)}` : ""}`);
      setUsers(response.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "加载用户列表失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadUsers(keyword);
  }

  async function changeRole(userId: number, role: "USER" | "ADMIN") {
    setMessage("");
    await http.patch(`/admin/users/${userId}/role`, { role });
    setMessage("用户角色已更新");
    await loadUsers(keyword);
  }

  async function changeStatus(userId: number, accountStatus: "ACTIVE" | "DISABLED" | "LOCKED") {
    setMessage("");
    await http.patch(`/admin/users/${userId}/status`, { accountStatus });
    setMessage("用户状态已更新");
    await loadUsers(keyword);
  }

  async function grantMember(userId: number) {
    setMessage("");
    await http.patch(`/admin/users/${userId}/member`, {
      durationDays,
      remark: `后台补发 ${durationDays} 天会员`,
    });
    setMessage("会员已补发");
    await loadUsers(keyword);
  }

  return (
    <AdminShell title="用户管理" description="管理员可以检索用户、调整角色、修改状态并补发会员。">
      <form className="toolbar-row" onSubmit={handleSearch}>
        <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="按用户名搜索" />
        <input type="number" value={durationDays} onChange={(event) => setDurationDays(Number(event.target.value))} min={1} />
        <button type="submit">搜索</button>
      </form>
      {message ? <div className="success-box">{message}</div> : null}
      {error ? <div className="error-box">{error}</div> : null}
      <div className="table-card">
        {loading ? <div>正在加载用户列表...</div> : null}
        {!loading ? (
          <table>
            <thead>
              <tr>
                <th>用户名</th>
                <th>角色</th>
                <th>状态</th>
                <th>会员</th>
                <th>到期时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.username}</td>
                  <td>{user.role}</td>
                  <td>{user.accountStatus}</td>
                  <td>{user.isMember ? "会员" : "普通"}</td>
                  <td>{user.memberExpireAt ?? "未开通"}</td>
                  <td>
                    <div className="action-row">
                      <button type="button" className="secondary-button" onClick={() => changeRole(user.id, user.role === "ADMIN" ? "USER" : "ADMIN")}>切换角色</button>
                      <button type="button" className="secondary-button" onClick={() => changeStatus(user.id, user.accountStatus === "ACTIVE" ? "DISABLED" : "ACTIVE")}>切换状态</button>
                      <button type="button" onClick={() => grantMember(user.id)}>补发会员</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
    </AdminShell>
  );
}