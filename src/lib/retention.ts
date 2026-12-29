import { getHostedLimits, isHosted } from '@/lib/hosted';
import prisma from '@/lib/prisma';

const OLD_EVENTS = 'select event_id from website_event where created_at < $1';

/** Children first, so foreign keys never block the delete. */
const STATEMENTS: [string, string][] = [
  ['event_data', `delete from event_data where website_event_id in (${OLD_EVENTS})`],
  ['revenue', 'delete from revenue where created_at < $1'],
  ['session_data', 'delete from session_data where created_at < $1'],
  ['website_event', 'delete from website_event where created_at < $1'],
  ['session_replay', 'delete from session_replay where created_at < $1'],
  ['heatmap_event', 'delete from heatmap_event where created_at < $1'],
  ['error_event', 'delete from error_event where created_at < $1'],
  [
    'error_issue',
    `delete from error_issue i where created_at < $1
       and not exists (select 1 from error_event e where e.issue_id = i.issue_id)`,
  ],
  ['session_link', 'delete from session_link where created_at < $1'],
  // A visitor who came back recently keeps their session.
  [
    'session',
    `delete from session s where created_at < $1
       and not exists (select 1 from website_event e where e.session_id = s.session_id)
       and not exists (select 1 from session_data d where d.session_id = s.session_id)
       and not exists (select 1 from revenue r where r.session_id = s.session_id)`,
  ],
];

export async function deleteOldData(now = Date.now()) {
  if (!isHosted()) {
    throw new Error('Refusing to delete data outside hosted mode.');
  }

  const cutoff = new Date(now - getHostedLimits().retentionDays * 24 * 60 * 60 * 1000);
  const counts = await prisma.client.$transaction([
    ...STATEMENTS.map(([, sql]) => prisma.client.$executeRawUnsafe(sql, cutoff)),
    prisma.client.$executeRawUnsafe('delete from rate_limit where expires_at < now()'),
    prisma.client.$executeRawUnsafe(
      `delete from invite where expires_at < now() - interval '30 days'`,
    ),
  ]);

  return Object.fromEntries(STATEMENTS.map(([table], index) => [table, counts[index]]));
}
