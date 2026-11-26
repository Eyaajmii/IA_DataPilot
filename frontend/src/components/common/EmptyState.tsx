import type { ReactNode } from "react";

interface Props {
  title: string;
  text?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export default function EmptyState({ title, text, icon, action }: Props) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        {icon ?? "◌"}
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}
