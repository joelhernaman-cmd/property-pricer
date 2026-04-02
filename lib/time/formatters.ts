import { PERTH_TIME_ZONE } from "@/lib/time/perth-time";

export function formatPerthDateTime(value: Date) {
  return new Intl.DateTimeFormat("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone: PERTH_TIME_ZONE,
  }).format(value);
}

export function formatPerthDate(value: Date) {
  return new Intl.DateTimeFormat("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: PERTH_TIME_ZONE,
  }).format(value);
}
