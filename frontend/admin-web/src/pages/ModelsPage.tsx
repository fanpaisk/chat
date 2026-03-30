import { FormEvent, useEffect, useState } from "react";

import http from "../api/http";
import AdminShell from "../components/AdminShell";

type ModelItem = {
  id: number;
  modelName: string;
  baseUrl: string;
  modelCode: string;
  status: "ENABLED" | "DISABLED";
  sortOrder: number;
  isDefault: boolean;
  maskedApiKey: string | null;
};

const emptyForm = {
  id: 0,
  modelName: "",
  baseUrl: "mock://chat",
  apiKey: "",
  modelCode: "mock-chat-v1",
  status: "ENABLED",
  sortOrder: 0,
};

export default function ModelsPage() {
  const [models, setModels] = useState<ModelItem[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadModels() {
    setLoading(true);
    setError("");
    try {
      const response = await http.get("/admin/models");
      setModels(response.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "加载模型失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadModels();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    const payload = {
      modelName: form.modelName,
      baseUrl: form.baseUrl,
      apiKey: form.apiKey,
      modelCode: form.modelCode,
      status: form.status,
      sortOrder: form.sortOrder,
    };

    try {
      if (form.id) {
        await http.put(`/admin/models/${form.id}`, payload);
        setMessage("模型已更新");
      } else {
        await http.post("/admin/models", payload);
        setMessage("模型已创建");
      }
      setForm(emptyForm);
      await loadModels();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "保存模型失败");
    }
  }

  async function setDefaultModel(id: number) {
    setMessage("");
    setError("");
    try {
      await http.patch(`/admin/models/${id}/default`);
      setMessage("默认模型已更新");
      await loadModels();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "设置默认模型失败");
    }
  }

  async function deleteModel(id: number, modelName: string) {
    setMessage("");
    setError("");

    const confirmed = window.confirm(`确定要删除模型“${modelName}”吗？`);
    if (!confirmed) {
      return;
    }

    try {
      await http.delete(`/admin/models/${id}`);
      if (form.id === id) {
        setForm(emptyForm);
      }
      setMessage("模型已删除");
      await loadModels();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "删除模型失败");
    }
  }

  return (
    <AdminShell title="模型管理" description="后台配置聊天模型，前台聊天页会直接读取启用中的模型列表。">
      <form className="form-grid compact-form-grid" onSubmit={handleSubmit}>
        <div className="form-field">
          <label className="form-label" htmlFor="modelName">模型名称</label>
          <p className="form-help">前台下拉框显示给用户看的名字，例如“GPT-4.1”或“DeepSeek Chat”。</p>
          <input id="modelName" placeholder="例如：默认模拟模型" value={form.modelName} onChange={(event) => setForm({ ...form, modelName: event.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="baseUrl">Base URL</label>
          <p className="form-help">模型服务的基础地址，例如接口域名；模拟模型可继续使用 `mock://chat`。</p>
          <input id="baseUrl" placeholder="例如：https://api.openai.com/v1" value={form.baseUrl} onChange={(event) => setForm({ ...form, baseUrl: event.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="apiKey">API Key</label>
          <p className="form-help">模型平台分配的密钥。编辑已有模型时，不改密钥可以留空。</p>
          <input id="apiKey" placeholder="填写模型平台提供的 API Key" value={form.apiKey} onChange={(event) => setForm({ ...form, apiKey: event.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="modelCode">模型编码</label>
          <p className="form-help">真实请求时传给模型平台的模型标识，例如 `gpt-4.1-mini`、`deepseek-chat`。</p>
          <input id="modelCode" placeholder="例如：mock-chat-v1" value={form.modelCode} onChange={(event) => setForm({ ...form, modelCode: event.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="sortOrder">排序</label>
          <p className="form-help">数字越小越靠前，前台模型下拉框会按这个顺序展示。</p>
          <input id="sortOrder" type="number" placeholder="例如：0" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: Number(event.target.value) })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="modelStatus">状态</label>
          <p className="form-help">启用后前台可选，停用后前台不会显示该模型。</p>
          <select id="modelStatus" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as "ENABLED" | "DISABLED" })}>
            <option value="ENABLED">启用</option>
            <option value="DISABLED">停用</option>
          </select>
        </div>
        <button type="submit">{form.id ? "更新模型" : "创建模型"}</button>
        {form.id ? <button type="button" className="secondary-button" onClick={() => setForm(emptyForm)}>取消编辑</button> : null}
      </form>
      {message ? <div className="success-box">{message}</div> : null}
      {error ? <div className="error-box">{error}</div> : null}
      <div className="table-card">
        {loading ? <div>正在加载模型...</div> : null}
        {!loading ? (
          <table>
            <thead>
              <tr>
                <th>模型名称</th>
                <th>编码</th>
                <th>状态</th>
                <th>默认</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {models.map((model) => (
                <tr key={model.id}>
                  <td>{model.modelName}</td>
                  <td>{model.modelCode}</td>
                  <td>{model.status}</td>
                  <td>{model.isDefault ? "是" : "否"}</td>
                  <td>
                    <div className="action-row compact-actions">
                      <button type="button" className="secondary-button" onClick={() => setForm({
                        id: model.id,
                        modelName: model.modelName,
                        baseUrl: model.baseUrl,
                        apiKey: "",
                        modelCode: model.modelCode,
                        status: model.status,
                        sortOrder: model.sortOrder,
                      })}>编辑</button>
                      <button type="button" onClick={() => setDefaultModel(model.id)}>设为默认</button>
                      <button type="button" className="secondary-button" onClick={() => deleteModel(model.id, model.modelName)}>删除</button>
                    </div>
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
