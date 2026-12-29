import prisma from '@/lib/prisma';

export const MINUTE = 60;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/**
 * Counts one use of `key` and returns false once it is over `limit`. Kept in the database, so the
 * limit holds when several server instances are running.
 */
export async function takeLimit(key: string, limit: number, seconds: number) {
  const [row] = await prisma.writeRawQuery(
    `insert into rate_limit (key, count, expires_at)
     values ({{key}}, 1, now() + make_interval(secs => {{seconds::int}}))
     on conflict (key) do update set
       count = case when rate_limit.expires_at <= now() then 1
         else least(rate_limit.count, 1000000) + 1 end,
       expires_at = case when rate_limit.expires_at <= now() then excluded.expires_at
         else rate_limit.expires_at end
     returning count`,
    { key: key.slice(0, 200), seconds },
  );

  return Number(row.count) <= limit;
}

export async function clearLimit(key: string) {
  await prisma.client.rateLimit.deleteMany({ where: { key: key.slice(0, 200) } });
}

export function tooManyRequests(message: string, code = 'too-many-requests') {
  return Response.json({ error: { message, code, status: 429 } }, { status: 429 });
}
