import { HOUR, takeLimit } from '@/lib/rate-limit';

/** Questions per person per hour, to cap AI cost. */
export const takeQuestion = (userId: string) =>
  takeLimit(`ask:${userId}`, Number(process.env.AI_HOURLY_LIMIT) || 30, HOUR);
