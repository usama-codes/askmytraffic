import { z } from 'zod';
import { deleteAiKey, getAiKeyInfo, saveAiKey } from '@/lib/ask/key';
import { AiError, createChat } from '@/lib/ask/provider';
import { AI_SERVICES } from '@/lib/ask/services';
import { isHosted } from '@/lib/hosted';
import { HOUR, takeLimit, tooManyRequests } from '@/lib/rate-limit';
import { parseRequest } from '@/lib/request';
import { badRequest, json, notFound, ok } from '@/lib/response';

export const maxDuration = 90;

export async function GET(request: Request) {
  const { auth, error } = await parseRequest(request);

  if (error) {
    return error();
  }

  return json(auth.user ? await getAiKeyInfo(auth.user.id) : null);
}

export async function POST(request: Request) {
  const schema = z.object({
    provider: z.enum(['gemini', 'openai', 'openrouter']),
    model: z
      .string()
      .trim()
      .regex(/^[\w.:/-]{1,100}$/),
    key: z
      .string()
      .trim()
      .regex(/^[\x21-\x7e]{10,300}$/),
  });

  const { auth, body, error } = await parseRequest(request, schema);

  if (error) {
    return error();
  }

  // A private copy uses the key in its own settings.
  if (!isHosted() || !auth.user) {
    return notFound();
  }

  if (!(await takeLimit(`ai-key:${auth.user.id}`, 20, HOUR))) {
    return tooManyRequests('Too many attempts. Try again in an hour.');
  }

  const { provider, model, key } = body;

  try {
    const { baseUrl } = AI_SERVICES[provider as keyof typeof AI_SERVICES];

    await createChat(request.signal, { baseUrl, model, key })(
      [{ role: 'user', content: 'Reply with OK.' }],
      [],
    );
  } catch (e) {
    if (e instanceof AiError) {
      return badRequest({ code: e.code, message: e.message });
    }

    throw e;
  }

  return json(await saveAiKey(auth.user.id, { provider, model, key }));
}

export async function DELETE(request: Request) {
  const { auth, error } = await parseRequest(request);

  if (error) {
    return error();
  }

  if (auth.user) {
    await deleteAiKey(auth.user.id);
  }

  return ok();
}
