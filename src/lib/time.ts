export type TimeZoneMode = "UTC" | "JST";

export function formatDateTime(value: Date | string, mode: TimeZoneMode): string {
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: mode === "UTC" ? "UTC" : "Asia/Tokyo"
  }).format(new Date(value));
}

export function isWithinRange(value: Date, start: string, end: string): boolean {
  const milliseconds = value.getTime();
  return milliseconds >= Date.parse(start) && milliseconds <= Date.parse(end);
}
