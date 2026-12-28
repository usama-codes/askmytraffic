const HOUR = 60 * 60 * 1000;
const used = new Map<string, number[]>();

/**
 * Questions per user per hour, to cap AI cost. Counted in this process only: with several
 * server instances the real limit is higher, so also set a budget with the AI provider.
 */
export function takeQuestion(
  userId: string,
  limit = Number(process.env.AI_HOURLY_LIMIT) || 30,
  now = Date.now(),
) {
  const recent = (used.get(userId) ?? []).filter(time => now - time < HOUR);

  if (recent.length >= limit) {
    used.set(userId, recent);
    return false;
  }

  if (used.size > 10_000) {
    used.clear();
  }

  used.set(userId, [...recent, now]);
  return true;
}
