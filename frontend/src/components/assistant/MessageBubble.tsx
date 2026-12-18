import { useTranslation } from "react-i18next";
import type { Question } from "../../lib/assistant";
import ChatMessage from "./ChatMessage";
import ResultView from "./ResultView";

export default function MessageBubble({ q }: { q: Question }) {
  const { t } = useTranslation();
  const dir = q.language === "ar" ? "rtl" : "auto";

  const text =
    q.status === "ok"
      ? q.answer
      : q.status === "execution_error"
        ? `${t("assistant.status.execution_error")} ${q.error ?? ""}`
        : t(`assistant.status.${q.status}`);

  return (
    <>
      <ChatMessage role="user" dir="auto">
        <p className="message-text">{q.text}</p>
      </ChatMessage>

      <ChatMessage role="assistant" source={q.status === "ok" ? q.source : undefined} dir={dir}>
        <p className="message-text">{text}</p>
        {q.status === "ok" && <ResultView q={q} />}
        {q.status === "ok" && q.operation && (
          <details className="message-details">
            <summary>{t("assistant.showDetails")}</summary>
            <p className="result-meta">{t("assistant.interpreted")} :</p>
            <pre dir="ltr">{JSON.stringify(q.operation, null, 2)}</pre>
          </details>
        )}
      </ChatMessage>
    </>
  );
}