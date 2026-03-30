import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import http from "../api/http";
import UserShell from "../components/UserShell";
import { getStoredAuth, updateStoredUser } from "../utils/storage";

type PaymentResult = {
  orderNo: string;
  amountCent: number;
  status: string;
  paidAt: string | null;
  planName: string | null;
  username: string;
  userId: number;
  isMember: boolean;
  memberExpireAt: string | null;
};

export default function PaymentResultPage() {
  const { orderNo = "" } = useParams();
  const auth = getStoredAuth();
  const [result, setResult] = useState<PaymentResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadResult() {
      setLoading(true);
      setError("");
      try {
        const response = await http.get(`/payments/result/${orderNo}`);
        setResult(response.data);
        if (auth?.user && auth.user.id === response.data.userId) {
          updateStoredUser({
            ...auth.user,
            isMember: response.data.isMember,
            memberExpireAt: response.data.memberExpireAt,
          });
        }
      } catch (requestError: any) {
        setError(requestError?.response?.data?.message ?? "加载支付结果失败");
      } finally {
        setLoading(false);
      }
    }

    if (orderNo) {
      loadResult();
    }
  }, [orderNo]);

  return (
    <UserShell title="支付结果" description="支付完成后可以在这里查看订单状态和会员开通结果。">
      {loading ? <div className="panel-card">正在加载支付结果...</div> : null}
      {error ? <div className="error-box">{error}</div> : null}
      {!loading && result ? (
        <div className="info-grid">
          <div className="info-item">
            <span>订单号</span>
            <strong>{result.orderNo}</strong>
          </div>
          <div className="info-item">
            <span>订单状态</span>
            <strong>{result.status}</strong>
          </div>
          <div className="info-item">
            <span>支付金额</span>
            <strong>￥{(result.amountCent / 100).toFixed(2)}</strong>
          </div>
          <div className="info-item">
            <span>套餐名称</span>
            <strong>{result.planName ?? "未知套餐"}</strong>
          </div>
          <div className="info-item">
            <span>会员状态</span>
            <strong>{result.isMember ? "已开通" : "未开通"}</strong>
          </div>
          <div className="info-item">
            <span>会员到期时间</span>
            <strong>{result.memberExpireAt ?? "未开通"}</strong>
          </div>
        </div>
      ) : null}
    </UserShell>
  );
}