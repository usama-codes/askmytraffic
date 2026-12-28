import { z } from 'zod';
import { comparePeriods } from '@/lib/ask/compare';
import { createAskContext } from '@/lib/ask/context';
import { parseRequest } from '@/lib/request';
import { json, unauthorized } from '@/lib/response';
import { canViewWebsite } from '@/permissions';

const schema = z
  .object({ startAt: z.coerce.number().int(), endAt: z.coerce.number().int() })
  .refine(value => value.startAt < value.endAt, 'startAt must be before endAt')
  .refine(value => value.startAt < Date.now(), 'startAt must be in the past');

export async function GET(
  request: Request,
  { params }: { params: Promise<{ websiteId: string }> },
) {
  const { auth, query, error } = await parseRequest(request, schema);

  if (error) {
    return error();
  }

  const { websiteId } = await params;

  if (!auth.user || !(await canViewWebsite({ user: auth.user }, websiteId))) {
    return unauthorized();
  }

  return json(await comparePeriods({ websiteId, ...query }, createAskContext(request)));
}
