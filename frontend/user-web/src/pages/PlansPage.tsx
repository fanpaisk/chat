import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import http from "../api/http";
import UserShell from "../components/UserShell";

type Plan = {
  id: number;
  planName: string;
  amountCent: number;
  durationDays: number;
  description: string | null;
  status: string;
  sortOrder: number;
};

export default function PlansPage() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadPlans() {
      setLoading(true);
      setError("");
      try {
        const response = await http.get("/plans");
        setPlans(response.data);
      } catch (requestError: any) {
        setError(requestError?.response?.data?.message ?? "加载套餐失败");
      } finally {
        setLoading(false);
      }
    }

    loadPlans();
  }, []);

  async function purchasePlan(planId: number) {
    setMessage("");
    setError("");
    try {
      const orderResponse = await http.post("/orders", { planId });
      const paymentResponse = await http.post("/payments/create", { orderId: orderResponse.data.id });
      setMessage(paymentResponse.data.payment.mockMode ? "订单已创建，当前为模拟支付模式，请到我的订单完成模拟支付。" : "订单已创建，正在跳转支付。" );
      if (paymentResponse.data.payment.payUrl && !paymentResponse.data.payment.mockMode) {
        window.open(paymentResponse.data.payment.payUrl, "_blank", "noopener,noreferrer");
      }
      navigate("/orders");
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "创建订单失败");
    }
  }

  return (
    <UserShell title="会员套餐" description="套餐内容来自后台动态配置，并支持直接创建订单和发起支付。">
      {loading ? <div className="panel-card">正在加载套餐...</div> : null}
      {error ? <div className="error-box">{error}</div> : null}
      {message ? <div className="success-box">{message}</div> : null}
      <div className="plan-grid">
        {plans.map((plan) => (
          <div key={plan.id} className="plan-card">
            <p className="eyebrow">动态套餐</p>
            <h3>{plan.planName}</h3>
            <div className="plan-price">￥{(plan.amountCent / 100).toFixed(2)}</div>
            <p>{plan.description ?? "暂无说明"}</p>
            <div className="plan-meta">有效期：{plan.durationDays} 天</div>
            <button onClick={() => purchasePlan(plan.id)}>立即购买</button>
          </div>
        ))}
      </div>
    </UserShell>
  );
}
