const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Deterministic date formatting — same output on the server and the client. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  const month = MONTHS[date.getUTCMonth()] ?? "";
  return `${String(date.getUTCDate()).padStart(2, "0")} ${month} ${date.getUTCFullYear()}`;
}

export function readingLabel(minutes: number): string {
  return `${minutes} min read`;
}

/** True when a string contains Arabic script, used to pick the Arabic face. */
export function isArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}
