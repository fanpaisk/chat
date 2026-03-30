import { FormEvent, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import http from "../api/http";
import { setStoredAuth } from "../utils/storage";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const sessionHint = useMemo(() => {
    const reason = new URLSearchParams(location.search).get("reason");
    if (reason === "session-expired") {
      return "后台登录状态已失效，请重新登录。";
    }
    return "";
  }, [location.search]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await http.post("/auth/login", { username, password });
      if (response.data.user.role !== "ADMIN") {
        setError("当前账号不是管理员，不能进入后台");
        return;
      }

      setStoredAuth({
        accessToken: response.data.accessToken,
        refreshToken: response.data.refreshToken,
        user: response.data.user,
      });
      navigate("/dashboard");
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "后台登录失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page auth-page">
      <div className="auth-card">
        <div>
          <p className="eyebrow">后台入口</p>
          <h1>管理员登录</h1>
          <p className="muted">只有管理员用户可以进入管理后台。</p>
        </div>
        {sessionHint ? <div className="hint-banner">{sessionHint}</div> : null}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            <span>用户名</span>
            <input value={username} onChange={(event) => setUsername(event.target.value)} />
          </label>
          <label>
            <span>密码</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error ? <div className="error-box">{error}</div> : null}
          <button type="submit" disabled={loading}>
            {loading ? "登录中..." : "进入后台"}
          </button>
        </form>
      </div>
    </div>
  );
}