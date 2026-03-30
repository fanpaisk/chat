import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import http from "../api/http";
import UserShell from "../components/UserShell";

type OrderItem = {
  id: number;
  orderNo: string;
  planName: string | null;
  amountCent: number;
  status: string;
  createdAt: string;
  paidAt: string | null;
  extraDataJson?: {
    mockMode?: boolean;
    payUrl?: string | null;
    qrCodeText?: string | null;
  } | null;
};

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadOrders() {
    setLoading(true);
    setError("");
    try {
      const response = await http.get("/orders/my");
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

  async function createPayment(orderId: number) {
    setMessage("");
    setError("");
    try {
      const response = await http.post("/payments/create", { orderId });
      const payment = response.data.payment;
      setMessage(payment.mockMode ? "已生成模拟支付，请点击“模拟支付完成”继续" : "支付已创建");
      if (payment.payUrl && !payment.mockMode) {
        window.open(payment.payUrl, "_blank", "noopener,noreferrer");
      }
      await loadOrders();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "创建支付失败");
    }
  }

  async function completeMockPayment(orderId: number, orderNo: string) {
    setMessage("");
    setError("");
    try {
      await http.post("/payments/mock-complete", { orderId });
      setMessage("模拟支付已完成，会员状态已刷新");
      navigate(`/payment-result/${orderNo}`);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "模拟支付失败");
    }
  }

  return (
    <UserShell title="我的订单" description="这里展示你的充值订单、支付状态和支付结果。">
      {message ? <div className="success-box">{message}</div> : null}
      {error ? <div className="error-box">{error}</div> : null}
      <div className="table-card">
        {loading ? <div>正在加载订单...</div> : null}
        {!loading ? (
          <table>
            <thead>
              <tr>
                <th>订单号</th>
                <th>套餐</th>
                <th>金额</th>
                <th>状态</th>
                <th>支付时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.orderNo}</td>
                  <td>{order.planName ?? "未知套餐"}</td>
                  <td>￥{(order.amountCent / 100).toFixed(2)}</td>
                  <td>{order.status}</td>
                  <td>{order.paidAt ?? "未支付"}</td>
                  <td>
                    <div className="action-row compact-actions">
                      {order.status === "PENDING" ? (
                        <button type="button" onClick={() => createPayment(order.id)}>发起支付</button>
                      ) : null}
                      {order.status === "PENDING" && order.extraDataJson?.mockMode ? (
                        <button type="button" className="secondary-button" onClick={() => completeMockPayment(order.id, order.orderNo)}>模拟支付完成</button>
                      ) : null}
                      <button type="button" className="secondary-button" onClick={() => navigate(`/payment-result/${order.orderNo}`)}>查看结果</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
    </UserShell>
  );
}
