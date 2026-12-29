/**
 * PART 2 - implement this.
 *
 * Return the UK calendar date ("YYYY-MM-DD") on which an order that our
 * prescriber approved at `approvedAt` will be dispatched by the pharmacy.
 *
 * Rules:
 *  - The pharmacy dispatches Monday to Friday only.
 *  - Orders approved BEFORE 12:00 (midday) UK time on a dispatch day go out
 *    the same day. At 12:00 or later, they go out on the next dispatch day.
 *  - `closures` lists extra closed dates ("YYYY-MM-DD", UK dates), e.g. bank
 *    holidays and Christmas. A closed date is never a dispatch day.
 *  - "UK time" means Europe/London, so remember GMT in winter and BST
 *    (GMT+1) in summer. The server itself runs in UTC.
 *
 * You may not add new npm dependencies for this part.
 */
export function nextDispatchDate(
  approvedAt: Date,
  closures: string[] = [],
): string {
  const uk = ukDateAndHour(approvedAt);
  const closed = new Set(closures);

  // Before midday, today is the first day to try. From 12:00, it is tomorrow.
  let date = uk.hour < CUTOFF_HOUR ? uk.date : nextDay(uk.date);
  while (isWeekend(date) || closed.has(date)) {
    date = nextDay(date);
  }
  return date;
}

/** Approvals at or after this UK hour miss the same-day dispatch. */
const CUTOFF_HOUR = 12;

const ukFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

/** The calendar date and hour on a UK clock, with GMT/BST handled by Intl. */
function ukDateAndHour(instant: Date): { date: string; hour: number } {
  const parts = Object.fromEntries(
    ukFormat.formatToParts(instant).map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
  };
}

// From here a date is only a calendar date. Reading it as midnight UTC is safe
// because UTC has no clock changes, so every day is exactly 24 hours.
function nextDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function isWeekend(date: string): boolean {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}