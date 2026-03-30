import { FormEvent, useEffect, useState } from "react";

import http from "../api/http";
import AdminShell from "../components/AdminShell";

type PaymentForm = {
  gatewayCode: string;
  gatewayName: string;
  merchantId: string;
  appId: string;
  apiKey: string;
  apiSecret: string;
  notifyUrl: string;
  returnUrl: string;
  extraConfigJsonText: string;
  maskedApiKey: string | null;
  maskedApiSecret: string | null;
};

const emptyForm: PaymentForm = {
  gatewayCode: "PLAYOFFER",
  gatewayName: "PlayOffer",
  merchantId: "",
  appId: "",
  apiKey: "",
  apiSecret: "",
  notifyUrl: "",
  returnUrl: "",
  extraConfigJsonText: "{}",
  maskedApiKey: null,
  maskedApiSecret: null,
};

export default function PaymentConfigPage() {
  const [form, setForm] = useState<PaymentForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadConfig() {
      setLoading(true);
      try {
        const response = await http.get("/admin/payment-config");
        setForm({
          gatewayCode: response.data.gatewayCode ?? "PLAYOFFER",
          gatewayName: response.data.gatewayName ?? "PlayOffer",
          merchantId: response.data.merchantId ?? "",
          appId: response.data.appId ?? "",
          apiKey: "",
          apiSecret: "",
          notifyUrl: response.data.notifyUrl ?? "",
          returnUrl: response.data.returnUrl ?? "",
          extraConfigJsonText: JSON.stringify(response.data.extraConfigJson ?? {}, null, 2),
          maskedApiKey: response.data.maskedApiKey,
          maskedApiSecret: response.data.maskedApiSecret,
        });
      } catch (requestError: any) {
        setError(requestError?.response?.data?.message ?? "加载支付配置失败");
      } finally {
        setLoading(false);
      }
    }

    loadConfig();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      const payload: Record<string, unknown> = {
        gatewayCode: form.gatewayCode,
        gatewayName: form.gatewayName,
        merchantId: form.merchantId,
        appId: form.appId,
        notifyUrl: form.notifyUrl,
        returnUrl: form.returnUrl,
        extraConfigJson: JSON.parse(form.extraConfigJsonText || "{}"),
        isDefault: true,
      };

      if (form.apiKey.trim()) {
        payload.apiKey = form.apiKey;
      }

      if (form.apiSecret.trim()) {
        payload.apiSecret = form.apiSecret;
      }

      await http.put("/admin/payment-config", payload);
      setMessage("支付配置已保存");
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "保存支付配置失败，请检查 JSON 格式");
    }
  }

  return (
    <AdminShell title="支付配置" description="后台维护支付网关配置，敏感字段会以加密形式存储。">
      {loading ? <div className="panel-card">正在加载支付配置...</div> : null}
      {message ? <div className="success-box">{message}</div> : null}
      {error ? <div className="error-box">{error}</div> : null}
      {!loading ? (
        <form className="form-grid compact-form-grid payment-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="gatewayCode">网关编码</label>
            <p className="form-help">系统内部识别支付渠道的编码，通常保持固定值，例如 `PLAYOFFER`。</p>
            <input id="gatewayCode" placeholder="例如：PLAYOFFER" value={form.gatewayCode} onChange={(event) => setForm({ ...form, gatewayCode: event.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="gatewayName">网关名称</label>
            <p className="form-help">后台显示用的支付渠道名称，例如 PlayOffer 或你接入的支付平台名称。</p>
            <input id="gatewayName" placeholder="例如：PlayOffer" value={form.gatewayName} onChange={(event) => setForm({ ...form, gatewayName: event.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="merchantId">商户号</label>
            <p className="form-help">支付平台分配给你的商户编号；如果只是本地模拟支付，可以先留空。</p>
            <input id="merchantId" placeholder="填写支付平台提供的商户号" value={form.merchantId} onChange={(event) => setForm({ ...form, merchantId: event.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="appId">AppId</label>
            <p className="form-help">支付平台应用 ID；若对接的是模拟模式，也可以暂时留空。</p>
            <input id="appId" placeholder="填写支付平台提供的 AppId" value={form.appId} onChange={(event) => setForm({ ...form, appId: event.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="paymentApiKey">API Key</label>
            <p className="form-help">支付网关的访问密钥。{form.maskedApiKey ? `当前已保存：${form.maskedApiKey}。` : ""} 不修改可留空。</p>
            <input id="paymentApiKey" placeholder="填写支付平台提供的 API Key" value={form.apiKey} onChange={(event) => setForm({ ...form, apiKey: event.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="paymentApiSecret">API Secret</label>
            <p className="form-help">支付网关的签名密钥。{form.maskedApiSecret ? `当前已保存：${form.maskedApiSecret}。` : ""} 不修改可留空。</p>
            <input id="paymentApiSecret" placeholder="填写支付平台提供的 API Secret" value={form.apiSecret} onChange={(event) => setForm({ ...form, apiSecret: event.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="notifyUrl">回调地址</label>
            <p className="form-help">支付成功后，支付平台回调你后端接口的地址，通常填后端公开可访问的回调 URL。</p>
            <input id="notifyUrl" placeholder="例如：https://你的域名/api/payments/callback" value={form.notifyUrl} onChange={(event) => setForm({ ...form, notifyUrl: event.target.value })} />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="returnUrl">返回地址</label>
            <p className="form-help">支付完成后用户浏览器跳回的页面地址，本地测试可填用户端支付结果页。</p>
            <input id="returnUrl" placeholder="例如：http://localhost:5173/payment-result" value={form.returnUrl} onChange={(event) => setForm({ ...form, returnUrl: event.target.value })} />
          </div>
          <div className="form-field form-field-full">
            <label className="form-label" htmlFor="extraConfigJsonText">扩展参数 JSON</label>
            <p className="form-help">填写支付网关的额外配置，例如 `mockMode`、签名字段、成功状态列表等。测试环境可先填 <code>{'{ "mockMode": true }'}</code>。</p>
            <textarea id="extraConfigJsonText" rows={8} value={form.extraConfigJsonText} onChange={(event) => setForm({ ...form, extraConfigJsonText: event.target.value })} />
          </div>
          <button type="submit">保存支付配置</button>
        </form>
      ) : null}
    </AdminShell>
  );
}

