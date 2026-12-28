const HOUR = 60 * 60 * 1000;

/** A whole number of weeks, so weekday patterns survive. Seed the demo with this many days. */
export const DEMO_DAYS = 63;

/** Rows older than this move to the front. Leaves a day in hand, because the job runs daily. */
export function getDemoCutoff(now = Date.now()) {
  return new Date(now + 24 * HOUR - DEMO_DAYS * 24 * HOUR);
}
