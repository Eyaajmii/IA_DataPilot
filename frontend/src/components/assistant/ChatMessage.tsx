import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import Icon from "../common/Icon";
import type { QuestionSource } from "../../lib/assistant";

interface Props {
  role: "user" | "assistant";
  source?: QuestionSource;
  dir?: "rtl" | "ltr" | "auto";
  children: ReactNode;
}

export default function ChatMessage({ role, source, dir = "auto", children }: Props) {
  const { t } = useTranslation();
  return (
    <div className={`message message-${role}`}>
      <span className="message-avatar" aria-hidden="true">
        <Icon name={role === "user" ? "user" : "spark"} size={16} />
      </span>
      <div className="message-body" dir={dir}>
        <div className="message-meta">
          <strong>{role === "user" ? t("assistant.you") : t("assistant.assistantName")}</strong>
          {source && <span className={`badge source-${source}`}>{t(`assistant.source.${source}`)}</span>}
        </div>
        {children}
      </div>
    </div>
  );
}