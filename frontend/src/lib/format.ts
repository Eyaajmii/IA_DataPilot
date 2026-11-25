import type { Language } from "../lib/dash";

const LOCALES: Record<Language, string> = {
  fr: "fr-FR",
  en: "en-GB",
  ar: "ar-TN",
};

export function localeOf(language: string): string {
  return LOCALES[language as Language] ?? LOCALES.fr;
}

export function formatNumber(
  value: number | null | undefined,
  language = "fr",
  maximumFractionDigits = 2
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return new Intl.NumberFormat(localeOf(language), {
    maximumFractionDigits,
  }).format(value);
}

export function formatPercent(
  value: number | null | undefined,
  language = "fr",
  maximumFractionDigits = 1
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return `${new Intl.NumberFormat(localeOf(language), {
    maximumFractionDigits,
  }).format(value)} %`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 o";
  if (bytes < 1024) return `${Math.round(bytes)} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} Go`;
}

export function formatDate(
  value: string | Date | null | undefined,
  language = "fr"
): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(localeOf(language), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(
  value: string | Date | null | undefined,
  language = "fr"
): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(localeOf(language), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?)?$/;

/**
 * Formats a raw table cell for display. ISO dates returned by the API are
 * rendered with the current locale instead of their technical representation.
 */
export function formatCellValue(value: unknown, language = "fr"): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" && ISO_DATE.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      const hasTime = /[T ](?!00:00:00(?:\.0+)?$)\d{2}:\d{2}/.test(value);
      return hasTime ? formatDateTime(value, language) : formatDate(value, language);
    }
  }
  return String(value);
}

export function formatRelative(
  value: string | Date,
  language = "fr"
): string {
  const date = value instanceof Date ? value : new Date(value);
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(localeOf(language), {
    numeric: "auto",
  });
  const ranges: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
  ];
  for (const [unit, secondsInUnit] of ranges) {
    if (Math.abs(seconds) >= secondsInUnit) {
      return formatter.format(Math.round(seconds / secondsInUnit), unit);
    }
  }
  return formatter.format(seconds, "second");
}

export function truncate(value: string, length = 40): string {
  return value.length > length ? `${value.slice(0, length - 1)}…` : value;
}
