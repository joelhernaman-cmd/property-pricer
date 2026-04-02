export const PERTH_TIME_ZONE = "Australia/Perth";
export const PERTH_UTC_OFFSET_HOURS = 8;
export const PERTH_UTC_OFFSET_MINUTES = PERTH_UTC_OFFSET_HOURS * 60;

export function getPerthTimeZone() {
  return PERTH_TIME_ZONE;
}

export function createUtcDateFromPerthParts(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
) {
  return new Date(
    Date.UTC(year, month - 1, day, hour - PERTH_UTC_OFFSET_HOURS, minute, 0, 0),
  );
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

export function addHours(date: Date, hours: number) {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

export function formatPerthDateKey(date: Date) {
  const perthShifted = new Date(
    date.getTime() + PERTH_UTC_OFFSET_MINUTES * 60_000,
  );
  const year = perthShifted.getUTCFullYear();
  const month = String(perthShifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(perthShifted.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function getCurrentPerthMondayDateKey(referenceDate = new Date()) {
  const perthShifted = new Date(
    referenceDate.getTime() + PERTH_UTC_OFFSET_MINUTES * 60_000,
  );
  const perthDay = perthShifted.getUTCDay();
  const distanceToMonday = perthDay === 0 ? -6 : 1 - perthDay;
  const perthMonday = new Date(
    Date.UTC(
      perthShifted.getUTCFullYear(),
      perthShifted.getUTCMonth(),
      perthShifted.getUTCDate() + distanceToMonday,
      0,
      0,
      0,
      0,
    ),
  );

  return formatPerthDateKey(
    new Date(perthMonday.getTime() - PERTH_UTC_OFFSET_MINUTES * 60_000),
  );
}
