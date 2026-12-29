import { z } from 'zod';
import { ask } from '@/lib/ask/agent';
import { createAskContext } from '@/lib/ask/context';
import { takeQuestion } from '@/lib/ask/limit';
import { AiError, createChat, isAiEnabled } from '@/lib/ask/provider';
import { isAskAllowed } from '@/lib/hosted';
import { tooManyRequests } from '@/lib/rate-limit';
import { parseRequest } from '@/lib/request';
import { forbidden, json, serviceUnavailable, unauthorized } from '@/lib/response';
import { canViewWebsite } from '@/permissions';
import { getWebsite } from '@/queries/prisma';

export const maxDuration = 120;

const schema = z
  .object({
    question: z.string().trim().min(2).max(500),
    startAt: z.number().int(),
    endAt: z.number().int(),
    timezone: z.string().max(60).default('UTC'),
    history: z
      .array(z.object({ question: z.string().max(500), answer: z.string().max(4000) }))
      .max(4)
      .optional(),
  })
  .refine(value => value.startAt < value.endAt, 'startAt must be before endAt');

export async function POST(
  request: Request,
  { params }: { params: Promise<{ websiteId: string }> },
) {
  const { auth, body, error } = await parseRequest(request, schema);

  if (error) {
    return error();
  }

  const { websiteId } = await params;

  // Signed-in users only: a public share link must not be able to spend the AI budget.
  if (!auth.user || !(await canViewWebsite({ user: auth.user }, websiteId))) {
    return unauthorized();
  }

  if (!isAiEnabled()) {
    return serviceUnavailable({
      code: 'ai-not-configured',
      message: 'No AI model is connected yet.',
    });
  }

  const website = await getWebsite(websiteId);

  if (!isAskAllowed(website)) {
    return forbidden({ code: 'ask-off', message: 'Ask is turned off for this website.' });
  }

  if (!(await takeQuestion(auth.user.id))) {
    return tooManyRequests(
      'You have reached the hourly question limit. Try again later.',
      'too-many-questions',
    );
  }

  try {
    return json(
      await ask(
        { ...body, websiteId, websiteName: website?.name ?? '' },
        createAskContext(request),
        createChat(request.signal),
      ),
    );
  } catch (e) {
    if (e instanceof AiError) {
      return serviceUnavailable({ code: e.code, message: e.message });
    }

    throw e;
  }
}
