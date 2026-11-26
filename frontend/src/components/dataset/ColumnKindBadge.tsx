
import { useTranslation } from "react-i18next";
import type { ColumnKind } from "../../lib/dataset";

const KIND_KEY: Record<ColumnKind, string> = {
  numeric: "profile.numeric",
  categorical: "profile.categorical",
  temporal: "profile.temporal",
  identifier: "profile.identifier",
  text: "profile.text",
};

export default function ColumnKindBadge({
  kind,
}: {
  kind: ColumnKind;
}) {
  const { t } = useTranslation();

  return (
    <span className={`kind kind-${kind}`}>
      {t(KIND_KEY[kind])}
    </span>
  );
}
