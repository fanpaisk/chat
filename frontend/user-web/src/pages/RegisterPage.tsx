import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import http from "../api/http";

function randomizeUsername(base: string) {
  return `${base}${Math.floor(1000 + Math.random() * 9000)}`;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [suggestion, setSuggestion] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const passwordMatched = useMemo(() => {
    if (!password && !confirmPassword) {
      return true;
    }
    return password === confirmPassword;
  }, [password, confirmPassword]);

  useEffect(() => {
    if (username.trim().length < 3) {
      setUsernameAvailable(null);
      setSuggestion("");
      return;
    }

    const timer = window.setTimeout(async () => {
      setChecking(true);
      try {
        const response = await http.get(`/auth/check-username?username=${encodeURIComponent(username)}`);
        setUsernameAvailable(response.data.available);
        setSuggestion(response.data.suggestion ?? randomizeUsername(username));
      } catch {
        setUsernameAvailable(null);
      } finally {
        setChecking(false);
      }
    }, 400);

    return () => window.clearTimeout(timer);
  }, [username]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!passwordMatched) {
      setError("两次输入的密码不一致");
      return;
    }

    if (usernameAvailable === false) {
      setError("用户名已存在，请更换用户名");
      return;
    }

    setLoading(true);
    try {
      await http.post("/auth/register", {
        username,
        password,
        confirmPassword,
      });
      navigate("/login");
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "注册失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page auth-page">
      <div className="auth-card">
        <div>

          <h1>用户注册</h1>
          <p className="muted">注册时会实时检测用户名是否重复，重复时给出随机后缀建议。</p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            <span>用户名</span>
            <div className="inline-input">
              <input value={username} onChange={(event) => setUsername(event.target.value)} />
              {usernameAvailable === false ? (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setUsername(suggestion || randomizeUsername(username))}
                >
                  随机后缀
                </button>
              ) : null}
            </div>
            <small className="hint-text">
              {checking
                ? "正在检测用户名..."
                : usernameAvailable === true
                  ? "用户名可用"
                  : usernameAvailable === false
                    ? `用户名已存在，建议使用 ${suggestion}`
                    : "用户名需至少 3 位，只能包含字母、数字和下划线"}
            </small>
          </label>
          <label>
            <span>密码</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label>
            <span>确认密码</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
            {!passwordMatched ? <small className="error-text">两次密码不一致</small> : null}
          </label>
          {error ? <div className="error-box">{error}</div> : null}
          <button type="submit" disabled={loading || usernameAvailable === false || !passwordMatched}>
            {loading ? "注册中..." : "注册"}
          </button>
        </form>
        <p className="switch-link">
          已有账号？<Link to="/login">去登录</Link>
        </p>
      </div>
    </div>
  );
}
