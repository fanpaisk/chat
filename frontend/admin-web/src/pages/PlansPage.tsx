import { FormEvent, useEffect, useState } from "react";

import http from "../api/http";
import AdminShell from "../components/AdminShell";

type Plan = {
  id: number;
  planName: string;
  amountCent: number;
  durationDays: number;
  description: string | null;
  status: "ENABLED" | "DISABLED";
  sortOrder: number;
};

const emptyForm = {
  id: 0,
  planName: "",
  amountCent: 2990,
  durationDays: 30,
  description: "",
  status: "ENABLED",
  sortOrder: 0,
};

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadPlans() {
    setLoading(true);
    setError("");
    try {
      const response = await http.get("/admin/plans");
      setPlans(response.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "加载套餐失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlans();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    const payload = {
      planName: form.planName,
      amountCent: form.amountCent,
      durationDays: form.durationDays,
      description: form.description,
      status: form.status,
      sortOrder: form.sortOrder,
    };

    try {
      if (form.id) {
        await http.put(`/admin/plans/${form.id}`, payload);
        setMessage("套餐已更新");
      } else {
        await http.post("/admin/plans", payload);
        setMessage("套餐已创建");
      }
      setForm(emptyForm);
      await loadPlans();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "保存套餐失败");
    }
  }

  return (
    <AdminShell title="套餐管理" description="后台维护会员套餐，用户端套餐页会直接读取这里的配置。">
      <form className="form-grid compact-form-grid" onSubmit={handleSubmit}>
        <div className="form-field">
          <label className="form-label" htmlFor="planName">套餐名称</label>
          <p className="form-help">用户端看到的套餐标题，例如“月卡会员”“季卡会员”。</p>
          <input id="planName" placeholder="例如：月卡会员" value={form.planName} onChange={(event) => setForm({ ...form, planName: event.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="amountCent">金额（分）</label>
          <p className="form-help">这里填“分”不是“元”。例如 29.90 元要填 `2990`。</p>
          <input id="amountCent" type="number" placeholder="例如：2990" value={form.amountCent} onChange={(event) => setForm({ ...form, amountCent: Number(event.target.value) })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="durationDays">有效期天数</label>
          <p className="form-help">会员时长，按天计算。例如月卡填 `30`，季卡填 `90`。</p>
          <input id="durationDays" type="number" placeholder="例如：30" value={form.durationDays} onChange={(event) => setForm({ ...form, durationDays: Number(event.target.value) })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="planDescription">说明文字</label>
          <p className="form-help">显示在用户端套餐卡片上的补充说明，例如“开通 30 天会员对话权限”。</p>
          <input id="planDescription" placeholder="填写套餐说明" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="planSortOrder">排序</label>
          <p className="form-help">数字越小越靠前，用户端套餐列表会按这个顺序展示。</p>
          <input id="planSortOrder" type="number" placeholder="例如：1" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: Number(event.target.value) })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="planStatus">状态</label>
          <p className="form-help">启用后用户端可见，停用后用户端不再展示该套餐。</p>
          <select id="planStatus" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as "ENABLED" | "DISABLED" })}>
            <option value="ENABLED">启用</option>
            <option value="DISABLED">停用</option>
          </select>
        </div>
        <button type="submit">{form.id ? "更新套餐" : "创建套餐"}</button>
        {form.id ? <button type="button" className="secondary-button" onClick={() => setForm(emptyForm)}>取消编辑</button> : null}
      </form>
      {message ? <div className="success-box">{message}</div> : null}
      {error ? <div className="error-box">{error}</div> : null}
      <div className="table-card">
        {loading ? <div>正在加载套餐...</div> : null}
        {!loading ? (
          <table>
            <thead>
              <tr>
                <th>名称</th>
                <th>金额</th>
                <th>天数</th>
                <th>状态</th>
                <th>排序</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => (
                <tr key={plan.id}>
                  <td>{plan.planName}</td>
                  <td>￥{(plan.amountCent / 100).toFixed(2)}</td>
                  <td>{plan.durationDays}</td>
                  <td>{plan.status}</td>
                  <td>{plan.sortOrder}</td>
                  <td>
                    <button type="button" className="secondary-button" onClick={() => setForm({
                      id: plan.id,
                      planName: plan.planName,
                      amountCent: plan.amountCent,
                      durationDays: plan.durationDays,
                      description: plan.description ?? "",
                      status: plan.status,
                      sortOrder: plan.sortOrder,
                    })}>
                      编辑
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
    </AdminShell>
  );
}
