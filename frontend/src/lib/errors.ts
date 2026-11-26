import { isAxiosError } from "axios";

export function extractError(err: unknown, fallback = "Une erreur est survenue. Réessayez."): string {
  if (isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail.map((d: { msg: string }) => d.msg).join(" · ");
    }
  }
  return fallback;
}
export function isNotFound(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}