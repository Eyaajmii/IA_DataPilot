import {
  useCallback, useEffect, useMemo, useRef, useState,
  type FormEvent, type KeyboardEvent,
} from "react";
import { useTranslation } from "react-i18next";
import Icon from "../common/Icon";
import { extractError } from "../../lib/errors";
import type { ColumnInfo } from "../../lib/dataset";
import type { AssistantStatus, Question } from "../../lib/assistant";
import {
  askQuestion, deleteQuestion, getAssistantStatus, listQuestions,
} from "../../services/assistant";
import ChatMessage from "./ChatMessage";
import MessageBubble from "./MessageBubble";

interface Props {
  datasetId: string;
  datasetName: string;
  columns: ColumnInfo[];
}

export default function ChatBox({ datasetId, datasetName, columns }: Props) {
  const { t } = useTranslation();
  const [items, setItems] = useState<Question[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<AssistantStatus | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const refreshStatus = useCallback(() => {
    getAssistantStatus().then(setStatus).catch(() => setStatus(null));
  }, []);

  useEffect(() => {
    listQuestions(datasetId)
      .then(setItems)
      .catch(() => undefined)
      .finally(() => setLoading(false));
    refreshStatus();
  }, [datasetId, refreshStatus]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [items, pending]);

  const examples = useMemo(() => {
    const num = columns.filter((c) => c.kind === "numeric");
    const cat = columns.find((c) => c.kind === "categorical");
    const date = columns.find((c) => c.kind === "temporal");
    const out = [t("assistant.ex.count")];
    if (num[0]) out.push(t("assistant.ex.mean", { col: num[0].name }));
    if (cat) out.push(t("assistant.ex.freq", { col: cat.name }));
    if (date) out.push(t("assistant.ex.trend", { col: num[0]?.name ?? date.name }));
    if (num.length >= 2) out.push(t("assistant.ex.corr", { a: num[0].name, b: num[1].name }));
    if (columns.some((c) => c.missing > 0)) out.push(t("assistant.ex.missing"));
    return out;
  }, [columns, t]);

  const send = async (raw: string) => {
    const question = raw.trim();
    if (question.length < 2 || pending) return;
    setError("");
    setPending(question);
    setText("");
    try {
      const q = await askQuestion(datasetId, question);
      setItems((list) => [...list, q]);
      refreshStatus();
    } catch (e) {
      setError(extractError(e, t("assistant.error")));
      setText(question);
    } finally {
      setPending(null);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(text);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(text);
    }
  };

  const remove = async (q: Question) => {
    if (!window.confirm(t("assistant.deleteConfirm"))) return;
    try {
      await deleteQuestion(datasetId, q.id);
      setItems((list) => list.filter((x) => x.id !== q.id));
    } catch (e) {
      setError(extractError(e, t("assistant.error")));
    }
  };

  const reuse = (question: string) => {
    setText(question);
    inputRef.current?.focus();
  };

  return (
    <div className="assistant-layout">
      <section className="card assistant-chat">
        <div className="assistant-head">
          <div className="assistant-head-row">
            <h3>{t("assistant.title")}</h3>
            {status && (
              <span className={`status-pill ${status.llm_available ? "status-online" : "status-offline"}`}>
                <span className="status-dot" />
                {status.llm_available ? t("assistant.online") : t("assistant.offline")}
              </span>
            )}
          </div>
          <p className="muted">{t("assistant.subtitle", { name: datasetName })}</p>
        </div>

        <div className="chat-messages" ref={listRef} aria-live="polite">
          <ChatMessage role="assistant">
            <p className="message-text">{t("assistant.welcome")}</p>
          </ChatMessage>

          {items.map((q) => <MessageBubble key={q.id} q={q} />)}

          {pending && (
            <>
              <ChatMessage role="user"><p className="message-text">{pending}</p></ChatMessage>
              <ChatMessage role="assistant">
                <div className="typing" aria-label={t("assistant.thinking")}>
                  <span /><span /><span />
                </div>
              </ChatMessage>
            </>
          )}
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <div className="alert-body"><p>{error}</p></div>
          </div>
        )}

        <div className="assistant-suggestions">
          <span className="muted">{t("assistant.suggestions")}</span>
          <div className="suggestion-chips">
            {examples.map((ex) => (
              <button key={ex} type="button" className="chip-button"
                disabled={!!pending} onClick={() => void send(ex)}>
                {ex}
              </button>
            ))}
          </div>
        </div>

        <form className="assistant-input" onSubmit={onSubmit}>
          <textarea
            ref={inputRef}
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t("assistant.placeholder")}
            maxLength={500}
            dir="auto"
            disabled={!!pending}
          />
          <button type="submit" className="btn btn-primary"
            disabled={!!pending || text.trim().length < 2}>
            <Icon name="send" size={16} />
            {t("assistant.send")}
          </button>
        </form>

        <p className="assistant-disclaimer">
          <Icon name="shield" size={12} />
          {t("assistant.disclaimer")}
        </p>
      </section>

      <aside className="card assistant-history">
        <div className="assistant-head-row">
          <h3>{t("assistant.history")}</h3>
          <span className="badge">{items.length}</span>
        </div>

        {!loading && items.length === 0 ? (
          <p className="muted">{t("assistant.noHistory")}</p>
        ) : (
          <ul className="question-list">
            {[...items].reverse().map((q) => (
              <li key={q.id}>
                <button type="button" className="question-link" title={q.text}
                  onClick={() => reuse(q.text)}>
                  <Icon name="search" size={14} />
                  <span>{q.text}</span>
                </button>
                <button type="button" className="q-delete" title={t("assistant.delete")}
                  aria-label={t("assistant.delete")} onClick={() => void remove(q)}>
                  <Icon name="trash" size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}

        {status && (
          <div className="assistant-model">
            <span>{t("assistant.localModel")}</span>
            <strong>{status.model}</strong>
          </div>
        )}
      </aside>
    </div>
  );
}