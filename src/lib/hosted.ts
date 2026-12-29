/**
 * Hosted mode is one copy of the app shared by several people. It adds limits, automatic
 * deletion of old data, and has each person add their own AI key.
 */
const positive = (value: string | undefined, fallback: number) => {
  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0 ? number : fallback;
};

export const isHosted = () => !!process.env.HOSTED_MODE;

export const getHostedLimits = () => ({
  /** Websites one person can add. */
  websites: positive(process.env.MAX_WEBSITES, 3),
  /** Page views and events one website can record per day. */
  dailyEvents: positive(process.env.MAX_DAILY_EVENTS, 2000),
  /** Links and pixels one person can add per day. */
  dailyItems: 20,
  retentionDays: positive(process.env.RETENTION_DAYS, 180),
});
