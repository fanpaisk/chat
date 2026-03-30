import { Fragment, FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";

import http from "../api/http";
import UserShell from "../components/UserShell";
import { getStoredAuth, updateStoredUser } from "../utils/storage";

type ModelOption = {
  id: number;
  modelName: string;
  providerName: string;
  providerCode: string;
  modelCode: string;
  isDefault: boolean;
};

type Conversation = {
  id: number;
  title: string;
  modelId: number | null;
  status: string;
  messageCount: number;
  lastMessageAt: string | null;
};

type Message = {
  id: number;
  role: "user" | "assistant" | "system";
  content: string;
  seq: number;
  roundNo: number | null;
  createdAt: string;
};

type RetryPayload = {
  conversationId: number | null;
  content: string;
};

function sortConversations(items: Conversation[]) {
  return [...items].sort((a, b) => {
    const timeA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
    const timeB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
    return timeB - timeA;
  });
}

function formatDateTime(value: string | null) {
  if (!value) {
    return "暂无消息";
  }
  return new Date(value).toLocaleString("zh-CN");
}

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\((https?:\/\/[^\s)]+)\))/g;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(<strong key={`${keyPrefix}-${match.index}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(<code key={`${keyPrefix}-${match.index}`}>{token.slice(1, -1)}</code>);
    } else {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (linkMatch) {
        nodes.push(
          <a key={`${keyPrefix}-${match.index}`} href={linkMatch[2]} target="_blank" rel="noreferrer">
            {linkMatch[1]}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderTextBlock(text: string, key: string) {
  const lines = text.split("\n");
  return (
    <p key={key}>
      {lines.map((line, index) => (
        <Fragment key={`${key}-${index}`}>
          {index > 0 ? <br /> : null}
          {renderInlineMarkdown(line, `${key}-${index}`)}
        </Fragment>
      ))}
    </p>
  );
}

function renderMarkdown(content: string) {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return null;
  }

  return normalized.split(/\n{2,}/).map((block, index) => {
    const key = `block-${index}`;

    if (block.startsWith("```") && block.endsWith("```")) {
      const code = block.replace(/^```[\w-]*\n?/, "").replace(/\n?```$/, "");
      return (
        <pre key={key}>
          <code>{code}</code>
        </pre>
      );
    }

    const headingMatch = block.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch && !headingMatch[2].includes("\n")) {
      const HeadingTag = headingMatch[1].length === 1 ? "h1" : headingMatch[1].length === 2 ? "h2" : "h3";
      return <HeadingTag key={key}>{headingMatch[2]}</HeadingTag>;
    }

    const lines = block.split("\n");
    if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
      return (
        <ul key={key}>
          {lines.map((line, lineIndex) => (
            <li key={`${key}-${lineIndex}`}>{renderInlineMarkdown(line.replace(/^\s*[-*]\s+/, ""), `${key}-${lineIndex}`)}</li>
          ))}
        </ul>
      );
    }

    if (lines.every((line) => /^\s*\d+\.\s+/.test(line))) {
      return (
        <ol key={key}>
          {lines.map((line, lineIndex) => (
            <li key={`${key}-${lineIndex}`}>{renderInlineMarkdown(line.replace(/^\s*\d+\.\s+/, ""), `${key}-${lineIndex}`)}</li>
          ))}
        </ol>
      );
    }

    return renderTextBlock(block, key);
  });
}

export default function ChatPage() {
  const auth = getStoredAuth();
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<number | "">("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [retryPayload, setRetryPayload] = useState<RetryPayload | null>(null);
  const [canChat, setCanChat] = useState(Boolean(auth?.user.isMember || auth?.user.role === "ADMIN"));

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId) ?? null,
    [activeConversationId, conversations],
  );

  useEffect(() => {
    async function initialize() {
      setLoading(true);
      setError("");
      try {
        const [modelResponse, conversationResponse, memberResponse] = await Promise.all([
          http.get("/models/available"),
          http.get("/conversations"),
          http.get("/users/member-status"),
        ]);

        setModels(modelResponse.data);
        setConversations(conversationResponse.data);
        const defaultModel = modelResponse.data.find((item: ModelOption) => item.isDefault) ?? modelResponse.data[0];
        setSelectedModelId(defaultModel?.id ?? "");
        setCanChat(Boolean(memberResponse.data.isMember || auth?.user.role === "ADMIN"));

        if (auth?.user) {
          updateStoredUser({
            ...auth.user,
            isMember: memberResponse.data.isMember,
            memberExpireAt: memberResponse.data.memberExpireAt,
          });
        }

        if (conversationResponse.data.length > 0) {
          await loadMessages(conversationResponse.data[0].id);
        }
      } catch (requestError: any) {
        setError(requestError?.response?.data?.message ?? "初始化聊天页面失败");
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pendingPrompt, sending]);

  async function loadMessages(conversationId: number) {
    setMessagesLoading(true);
    setError("");
    try {
      const response = await http.get(`/conversations/${conversationId}/messages`);
      setActiveConversationId(conversationId);
      setMessages(response.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "加载消息失败");
    } finally {
      setMessagesLoading(false);
    }
  }

  async function createConversation() {
    setInfo("");
    setError("");
    try {
      const response = await http.post("/conversations", {
        modelId: selectedModelId || undefined,
      });
      const nextConversations = sortConversations([response.data, ...conversations]);
      setConversations(nextConversations);
      setActiveConversationId(response.data.id);
      setMessages([]);
      setRetryPayload(null);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "创建会话失败");
    }
  }

  async function deleteConversation(conversationId: number) {
    setInfo("");
    setError("");
    try {
      await http.delete(`/conversations/${conversationId}`);
      const nextConversations = conversations.filter((item) => item.id !== conversationId);
      setConversations(nextConversations);
      if (activeConversationId === conversationId) {
        setActiveConversationId(nextConversations[0]?.id ?? null);
        if (nextConversations[0]) {
          await loadMessages(nextConversations[0].id);
        } else {
          setMessages([]);
        }
      }
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "删除会话失败");
    }
  }

  async function sendMessage(text: string, presetConversationId?: number | null) {
    const nextContent = text.trim();
    if (!nextContent) {
      return;
    }

    setInfo("");
    setError("");
    setPendingPrompt(nextContent);
    setRetryPayload({
      conversationId: presetConversationId ?? activeConversationId,
      content: nextContent,
    });
    setSending(true);

    try {
      let conversationId = presetConversationId ?? activeConversationId;
      if (!conversationId) {
        const newConversation = await http.post("/conversations", {
          modelId: selectedModelId || undefined,
        });
        conversationId = newConversation.data.id;
        setConversations((prev) => [newConversation.data, ...prev.filter((item) => item.id !== newConversation.data.id)]);
        setActiveConversationId(conversationId);
      }

      const response = await http.post(`/conversations/${conversationId}/chat`, {
        content: nextContent,
        modelId: selectedModelId || undefined,
      });

      setContent("");
      setPendingPrompt("");
      setRetryPayload(null);
      setMessages((prev) => [...prev, response.data.userMessage, response.data.assistantMessage]);
      setConversations((prev) => {
        const exists = prev.find((item) => item.id === response.data.conversation.id);
        const next = exists
          ? prev.map((item) => item.id === response.data.conversation.id ? response.data.conversation : item)
          : [response.data.conversation, ...prev];
        return sortConversations(next);
      });
      setInfo(`本次请求已按最近 ${response.data.contextWindowRounds} 轮上下文构造。`);
    } catch (requestError: any) {
      setPendingPrompt("");
      setError(requestError?.response?.data?.message ?? "发送消息失败");
    } finally {
      setSending(false);
    }
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await sendMessage(content);
  }

  return (
    <UserShell title="聊天主页" description="支持会话管理、消息加载、错误重试和基础 Markdown 展示。">
      {loading ? <div className="panel-card">正在初始化聊天页面...</div> : null}
      {error ? (
        <div className="error-box action-banner">
          <span>{error}</span>
          {retryPayload ? (
            <button type="button" className="secondary-button" onClick={() => sendMessage(retryPayload.content, retryPayload.conversationId)}>
              重试发送
            </button>
          ) : null}
        </div>
      ) : null}
      {info ? <div className="success-box">{info}</div> : null}
      {!loading ? (
        <div className="chat-layout">
          <aside className="conversation-list-card">
            <button className="block-button conversation-create-button" onClick={createConversation} disabled={sending}>
              新建对话
            </button>
            <div className="conversation-list">
              {conversations.length === 0 ? <div className="empty-chat compact">还没有历史会话</div> : null}
              {conversations.map((conversation) => (
                <div key={conversation.id} className={conversation.id === activeConversationId ? "conversation-item active" : "conversation-item"}>
                  <button type="button" className="conversation-main" onClick={() => loadMessages(conversation.id)} disabled={messagesLoading && activeConversationId === conversation.id}>
                    <strong>{conversation.title}</strong>
                    <span>{formatDateTime(conversation.lastMessageAt)}</span>
                  </button>
                  <button type="button" className="conversation-delete" onClick={() => deleteConversation(conversation.id)} disabled={sending}>删</button>
                </div>
              ))}
            </div>
          </aside>
          <section className="chat-panel-card">
            <div className="chat-panel-header">
              <div>
                <h3>{activeConversation?.title ?? "新对话"}</h3>
                <p className="muted">{activeConversation ? `消息数 ${activeConversation.messageCount}` : "发送首条消息后会自动生成会话标题"}</p>
              </div>
              <span className="status-chip">{canChat ? "可聊天" : "需开通会员"}</span>
            </div>
            <div className="messages-panel">
              {messagesLoading ? <div className="empty-chat">正在加载当前会话消息...</div> : null}
              {!messagesLoading && messages.length === 0 ? <div className="empty-chat">当前还没有消息，发送第一句开始对话。</div> : null}
              {messages.map((message) => (
                <div key={message.id} className={message.role === "user" ? "message-bubble user" : "message-bubble assistant"}>
                  <div className="message-role">{message.role === "user" ? "你" : "模型"}</div>
                  <div className="message-content markdown-body">
                    {message.role === "assistant" ? renderMarkdown(message.content) : <p>{message.content}</p>}
                  </div>
                  <div className="message-time">{formatDateTime(message.createdAt)}</div>
                </div>
              ))}
              {sending && pendingPrompt ? (
                <>
                  <div className="message-bubble user pending">
                    <div className="message-role">你</div>
                    <div className="message-content"><p>{pendingPrompt}</p></div>
                    <div className="message-time">发送中...</div>
                  </div>
                  <div className="message-bubble assistant loading">
                    <div className="message-role">模型</div>
                    <div className="typing-indicator">
                      <span />
                      <span />
                      <span />
                    </div>
                    <div className="message-time">正在生成回复...</div>
                  </div>
                </>
              ) : null}
              <div ref={messagesEndRef} />
            </div>
            <form className="chat-form" onSubmit={handleSend}>
              <div className="chat-toolbar">
                <select value={selectedModelId} onChange={(event) => setSelectedModelId(event.target.value ? Number(event.target.value) : "")} disabled={sending}>
                  {models.map((model) => (
                    <option key={model.id} value={model.id}>{model.modelName}</option>
                  ))}
                </select>
                <span className="muted">只有会员和管理员可以发送消息</span>
              </div>
              <textarea
                rows={5}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder={canChat ? "输入你的问题，支持基础 Markdown 回复展示..." : "当前账号不是会员，请先开通会员后再聊天"}
                disabled={!canChat || sending}
              />
              <div className="chat-actions spaced">
                {!canChat ? <a className="nav-item ghost-link" href="/plans">去开通会员</a> : null}
                <button type="submit" disabled={!canChat || sending || !content.trim()}>
                  {sending ? "发送中..." : "发送"}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </UserShell>
  );
}

