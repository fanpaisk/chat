import { FormEvent, useEffect, useState } from "react";

import http from "../api/http";
import AdminShell from "../components/AdminShell";

type OrderItem = {
  id: number;
  orderNo: string;
  username: string;
  planName: string | null;
  amountCent: number;
  status: string;
  paymentChannel: string | null;
  paidAt: string | null;
  createdAt: string;
};

type OrderDetail = OrderItem & {
  currency: string;
  thirdPartyOrderNo: string | null;
  expireAt: string | null;
  updatedAt: string;
  subject: string | null;
  body: string | null;
  extraDataJson: unknown;
  paymentConfig: {
    gatewayCode: string;
    gatewayName: string;
    notifyUrl: string | null;
    returnUrl: string | null;
    status: string;
  } | null;
  callbacks: Array<{
    id: number;
    gatewayCode: string | null;
    callbackStatus: string;
    verifyResult: string | null;
    errorMessage: string | null;
    requestBodyRaw: string | null;
    responseBodyRaw: string | null;
    receivedAt: string;
    processedAt: string | null;
  }>;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [filters, setFilters] = useState({ orderNo: "", username: "", status: "" });
  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadOrders(nextFilters = filters) {
    setLoading(true);
    setError("");
    try {
      const response = await http.get("/admin/orders", {
        params: {
          orderNo: nextFilters.orderNo || undefined,
          username: nextFilters.username || undefined,
          status: nextFilters.status || undefined,
        },
      });
      setOrders(response.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "加载订单失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadOrders();
  }

  async function loadOrderDetail(orderId: number) {
    setDetailLoading(true);
    setError("");
    try {
      const response = await http.get(`/admin/orders/${orderId}`);
      setSelectedOrder(response.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "加载订单详情失败");
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <AdminShell title="订单管理" description="支持订单筛选、详情查看和支付回调关联查询。">
      <form className="toolbar-row" onSubmit={handleSearch}>
        <input placeholder="订单号" value={filters.orderNo} onChange={(event) => setFilters({ ...filters, orderNo: event.target.value })} />
        <input placeholder="用户名" value={filters.username} onChange={(event) => setFilters({ ...filters, username: event.target.value })} />
        <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
          <option value="">全部状态</option>
          <option value="PENDING">PENDING</option>
          <option value="PAID">PAID</option>
          <option value="FAILED">FAILED</option>
        </select>
        <button type="submit">筛选订单</button>
      </form>
      {error ? <div className="error-box">{error}</div> : null}
      <div className="table-card">
        {loading ? <div>正在加载订单...</div> : null}
        {!loading ? (
          <table>
            <thead>
              <tr>
                <th>订单号</th>
                <th>用户</th>
                <th>套餐</th>
                <th>金额</th>
                <th>状态</th>
                <th>支付渠道</th>
                <th>支付时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.orderNo}</td>
                  <td>{order.username}</td>
                  <td>{order.planName ?? "未知套餐"}</td>
                  <td>￥{(order.amountCent / 100).toFixed(2)}</td>
                  <td>{order.status}</td>
                  <td>{order.paymentChannel ?? "未创建"}</td>
                  <td>{order.paidAt ? new Date(order.paidAt).toLocaleString("zh-CN") : "未支付"}</td>
                  <td><button type="button" className="secondary-button" onClick={() => loadOrderDetail(order.id)}>查看详情</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
      <div className="panel-card detail-card">
        <div className="detail-header">
          <h3>订单详情</h3>
          {detailLoading ? <span className="muted">加载中...</span> : null}
        </div>
        {!selectedOrder && !detailLoading ? <div className="muted">点击上方“查看详情”后可查看订单、支付配置和回调处理结果。</div> : null}
        {selectedOrder ? (
          <div className="detail-grid">
            <div className="info-item"><strong>订单号</strong><span>{selectedOrder.orderNo}</span></div>
            <div className="info-item"><strong>用户</strong><span>{selectedOrder.username}</span></div>
            <div className="info-item"><strong>金额</strong><span>￥{(selectedOrder.amountCent / 100).toFixed(2)} {selectedOrder.currency}</span></div>
            <div className="info-item"><strong>状态</strong><span>{selectedOrder.status}</span></div>
            <div className="info-item"><strong>第三方单号</strong><span>{selectedOrder.thirdPartyOrderNo ?? "-"}</span></div>
            <div className="info-item"><strong>支付渠道</strong><span>{selectedOrder.paymentChannel ?? "-"}</span></div>
            <div className="info-item wide"><strong>订单主题</strong><span>{selectedOrder.subject ?? "-"}</span></div>
            <div className="info-item wide"><strong>订单说明</strong><span>{selectedOrder.body ?? "-"}</span></div>
            <div className="info-item wide"><strong>支付配置</strong><span>{selectedOrder.paymentConfig ? `${selectedOrder.paymentConfig.gatewayName} / ${selectedOrder.paymentConfig.gatewayCode}` : "未关联配置"}</span></div>
          </div>
        ) : null}
        {selectedOrder?.callbacks.length ? (
          <div className="subpanel">
            <h3>回调记录</h3>
            <div className="callback-list">
              {selectedOrder.callbacks.map((callback) => (
                <div key={callback.id} className="log-card">
                  <p><strong>{callback.callbackStatus}</strong> · {callback.gatewayCode ?? "-"}</p>
                  <p className="muted">验签：{callback.verifyResult ?? "-"}，接收时间：{new Date(callback.receivedAt).toLocaleString("zh-CN")}</p>
                  {callback.errorMessage ? <p className="error-text">{callback.errorMessage}</p> : null}
                  <pre>{callback.requestBodyRaw ?? ""}</pre>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
