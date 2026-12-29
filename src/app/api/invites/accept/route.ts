import { z } from 'zod';
import { getIpAddress } from '@/lib/ip';
import { hashPassword } from '@/lib/password';
import { HOUR, takeLimit, tooManyRequests } from '@/lib/rate-limit';
import { parseRequest } from '@/lib/request';
import { badRequest, ok } from '@/lib/response';
import { acceptInvite } from '@/queries/prisma';

const MESSAGES = {
  'invalid-invite': 'This invite has expired or was already used. Ask for a new one.',
  'username-taken': 'That username is taken. Try another.',
};

export async function POST(request: Request) {
  const schema = z.object({
    token: z.string().min(20).max(100),
    username: z.string().trim().min(3).max(100),
    password: z.string().min(8).max(255),
  });

  const { body, error } = await parseRequest(request, schema, { skipAuth: true });

  if (error) {
    return error();
  }

  if (!(await takeLimit(`invite:${getIpAddress(request.headers)}`, 20, HOUR))) {
    return tooManyRequests('Too many attempts. Try again in an hour.');
  }

  const result = await acceptInvite(body.token, {
    username: body.username,
    password: hashPassword(body.password),
  });

  if (result !== 'ok') {
    return badRequest({ code: result, message: MESSAGES[result] });
  }

  return ok();
}
