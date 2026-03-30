import { FormEvent, useEffect, useState } from "react";

import http from "../api/http";
import AdminShell from "../components/AdminShell";

type CallbackLog = {
  id: number;
  orderNo: string | null;
  thirdPartyOrderNo: string | null;
  gatewayCode: string | null;
  callbackStatus: string;
  verifyResult: string | null;
  username: string | null;
  orderStatus: string | null;
  errorMessage: string | null;
  requestBodyRaw: string | null;
  responseBodyRaw: string | null;
  receivedAt: string;
  processedAt: string | null;
};

export default function PaymentCallbacksPage() {
  const [logs, setLogs] = useState<CallbackLog[]>([]);
  const [filters, setFilters] = useState({ orderNo: "", gatewayCode: "", callbackStatus: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadLogs(nextFilters = filters) {
    setLoading(true);
    setError("");
    try {
      const response = await http.get("/admin/payment-callbacks", {
        params: {
          orderNo: nextFilters.orderNo || undefined,
          gatewayCode: nextFilters.gatewayCode || undefined,
          callbackStatus: nextFilters.callbackStatus || undefined,
        },
      });
      setLogs(response.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "加载回调日志失败");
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
    <AdminShell title="支付回调日志" description="后台查看支付网关回调处理结果、验签状态和原始回调内容。">
      <form className="toolbar-row" onSubmit={handleSearch}>
        <input placeholder="订单号" value={filters.orderNo} onChange={(event) => setFilters({ ...filters, orderNo: event.target.value })} />
        <input placeholder="网关编码" value={filters.gatewayCode} onChange={(event) => setFilters({ ...filters, gatewayCode: event.target.value })} />
        <select value={filters.callbackStatus} onChange={(event) => setFilters({ ...filters, callbackStatus: event.target.value })}>
          <option value="">全部状态</option>
          <option value="RECEIVED">RECEIVED</option>
          <option value="PROCESSED">PROCESSED</option>
          <option value="FAILED">FAILED</option>
          <option value="REJECTED">REJECTED</option>
        </select>
        <button type="submit">筛选日志</button>
      </form>
      {error ? <div className="error-box">{error}</div> : null}
      <div className="table-card">
        {loading ? <div>正在加载回调日志...</div> : null}
        {!loading ? (
          <div className="log-list">
            {logs.map((log) => (
              <div key={log.id} className="log-card">
                <p><strong>{log.callbackStatus}</strong> · 订单 {log.orderNo ?? "-"}</p>
                <p className="muted">用户：{log.username ?? "-"}，网关：{log.gatewayCode ?? "-"}，验签：{log.verifyResult ?? "-"}</p>
                <p className="muted">订单状态：{log.orderStatus ?? "-"}，接收时间：{new Date(log.receivedAt).toLocaleString("zh-CN")}</p>
                {log.errorMessage ? <p className="error-text">{log.errorMessage}</p> : null}
                <pre>{log.requestBodyRaw ?? ""}</pre>
              </div>
            ))}
            {logs.length === 0 ? <div className="muted">当前没有匹配的回调日志。</div> : null}
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}