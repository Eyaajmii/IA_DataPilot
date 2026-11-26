import { useTranslation } from "react-i18next";

export default function Loader({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div className="loader-wrap" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>{label ?? t("common.loading")}</p>
    </div>
  );
}
