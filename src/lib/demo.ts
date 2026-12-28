import { DEMO_DAYS, getDemoCutoff } from '@/lib/demo-loop';
import prisma from '@/lib/prisma';

const TABLES = ['session', 'website_event', 'event_data', 'session_data', 'revenue'];

export const isDemo = () => !!process.env.DEMO_MODE;

/**
 * Keeps sample data current by looping it: the oldest rows move forward by the length of the
 * loop. Only about a day of rows changes on each run, which suits a small free database.
 */
export async function rollDemoData(now?: number) {
  if (!isDemo()) {
    throw new Error('Refusing to move dates outside demo mode.');
  }

  const cutoff = getDemoCutoff(now);
  const counts = await prisma.client.$transaction(
    TABLES.map(table =>
      prisma.client.$executeRawUnsafe(
        `update ${table} set created_at = created_at + make_interval(days => ${DEMO_DAYS}) where created_at < $1`,
        cutoff,
      ),
    ),
  );

  return Object.fromEntries(TABLES.map((table, index) => [table, counts[index]]));
}
