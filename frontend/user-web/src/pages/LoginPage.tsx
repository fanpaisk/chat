import { FormEvent, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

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
      return "登录状态已失效，请重新登录后继续操作。";
    }
    return "";
  }, [location.search]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await http.post("/auth/login", { username, password });
      setStoredAuth({
        accessToken: response.data.accessToken,
        refreshToken: response.data.refreshToken,
        user: response.data.user,
      });
      navigate("/chat");
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "登录失败，请检查用户名和密码");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page auth-page">
      <div className="auth-card">
        <div>

          <h1>用户登录</h1>
          <p className="muted">使用用户名和密码登录，登录成功后进入聊天主界面。</p>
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
            {loading ? "登录中..." : "登录"}
          </button>
        </form>
        <p className="switch-link">
          还没有账号？<Link to="/register">去注册</Link>
        </p>
      </div>
    </div>
  );
}
