// Counts of things done over time, as the bars of a small chart, like the
// models the moderator published each week. Weeks start on Monday, on the
// phone's own calendar.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** How many weeks or months the chart shows back from now. */
const RECENT = 6;
/** All time is by month up to this many months, then by year, so the bars stay wide enough to read. */
const MOST_MONTHS = 12;

export type ActivityRange = 'week' | 'month' | 'all';

export interface ActivityBar {
  /** Like "Nov 2", or only "9" when the bar before it is in the same month. */
  label: string;
  value: number;
}

/**
 * The bars for `timestamps` over a range, with a few words on what they show.
 * By week and by month count the last six; all time is a running total, so
 * each bar is everything up to the end of its month, or its year once there
 * are more than twelve months.
 */
export function activityBars(
  timestamps: string[],
  range: ActivityRange,
  now: Date = new Date(),
): { bars: ActivityBar[]; caption: string } {
  const times = timestamps.map((t) => new Date(t).getTime()).filter((t) => !Number.isNaN(t));

  if (range === 'week') {
    const thisWeek = startOfWeek(now);
    const starts = Array.from({ length: RECENT }, (_, i) => addDays(thisWeek, -7 * (RECENT - 1 - i)));
    const bars = starts.map((start, i) => {
      const end = addDays(start, 7);
      const newMonth = i === 0 || start.getMonth() !== starts[i - 1].getMonth();
      return {
        label: newMonth ? `${MONTHS[start.getMonth()]} ${start.getDate()}` : String(start.getDate()),
        value: countBetween(times, start, end),
      };
    });
    return { bars, caption: `Last ${RECENT} weeks` };
  }

  if (range === 'month') {
    const bars = Array.from({ length: RECENT }, (_, i) => {
      const start = new Date(now.getFullYear(), now.getMonth() - (RECENT - 1 - i), 1);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      return { label: MONTHS[start.getMonth()], value: countBetween(times, start, end) };
    });
    return { bars, caption: `Last ${RECENT} months` };
  }

  if (!times.length) return { bars: [{ label: MONTHS[now.getMonth()], value: 0 }], caption: 'Nothing yet' };
  const first = new Date(Math.min(...times));
  const months = (now.getFullYear() - first.getFullYear()) * 12 + now.getMonth() - first.getMonth() + 1;
  // Short enough to sit beside the range switch on a phone. The bars are running totals.
  const since = `Total since ${MONTHS[first.getMonth()]} ${first.getFullYear()}`;
  if (months <= MOST_MONTHS) {
    const bars = Array.from({ length: months }, (_, i) => {
      const month = new Date(first.getFullYear(), first.getMonth() + i, 1);
      const end = new Date(month.getFullYear(), month.getMonth() + 1, 1);
      return { label: MONTHS[month.getMonth()], value: countBefore(times, end) };
    });
    return { bars, caption: since };
  }
  const years = now.getFullYear() - first.getFullYear() + 1;
  const bars = Array.from({ length: years }, (_, i) => {
    const year = first.getFullYear() + i;
    return { label: String(year), value: countBefore(times, new Date(year + 1, 0, 1)) };
  });
  return { bars, caption: since };
}

/** Midnight on the Monday of the week `date` is in. */
function startOfWeek(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return addDays(start, -((start.getDay() + 6) % 7));
}

/** Built from the calendar date, so a clock change never moves it off midnight. */
function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function countBetween(times: number[], start: Date, end: Date): number {
  const from = start.getTime();
  const to = end.getTime();
  return times.filter((t) => t >= from && t < to).length;
}

function countBefore(times: number[], end: Date): number {
  const to = end.getTime();
  return times.filter((t) => t < to).length;
}
