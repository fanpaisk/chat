import { FormEvent, useEffect, useState } from "react";

import http from "../api/http";
import AdminShell from "../components/AdminShell";

type OperationLog = {
  id: number;
  adminUsername: string;
  module: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  operationDetailJson: unknown;
  createdAt: string;
};

export default function OperationLogsPage() {
  const [logs, setLogs] = useState<OperationLog[]>([]);
  const [filters, setFilters] = useState({ module: "", action: "", username: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadLogs(nextFilters = filters) {
    setLoading(true);
    setError("");
    try {
      const response = await http.get("/admin/operation-logs", {
        params: {
          module: nextFilters.module || undefined,
          action: nextFilters.action || undefined,
          username: nextFilters.username || undefined,
        },
      });
      setLogs(response.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "加载操作日志失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLogs();
  }, []);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadLogs();
  }

  return (
    <AdminShell title="管理员操作日志" description="查看后台关键操作，包括用户、套餐、支付配置和模型配置等变更。">
      <form className="toolbar-row" onSubmit={handleSearch}>
        <input placeholder="模块" value={filters.module} onChange={(event) => setFilters({ ...filters, module: event.target.value })} />
        <input placeholder="动作" value={filters.action} onChange={(event) => setFilters({ ...filters, action: event.target.value })} />
        <input placeholder="管理员用户名" value={filters.username} onChange={(event) => setFilters({ ...filters, username: event.target.value })} />
        <button type="submit">筛选日志</button>
      </form>
      {error ? <div className="error-box">{error}</div> : null}
      <div className="table-card">
        {loading ? <div>正在加载操作日志...</div> : null}
        {!loading ? (
          <div className="log-list">
            {logs.map((log) => (
              <div key={log.id} className="log-card">
                <p><strong>{log.module}</strong> · {log.action}</p>
                <p className="muted">管理员：{log.adminUsername}，目标：{log.targetType ?? "-"} / {log.targetId ?? "-"}</p>
                <p className="muted">时间：{new Date(log.createdAt).toLocaleString("zh-CN")}</p>
                <pre>{JSON.stringify(log.operationDetailJson, null, 2)}</pre>
              </div>
            ))}
            {logs.length === 0 ? <div className="muted">当前没有匹配的管理员操作日志。</div> : null}
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}