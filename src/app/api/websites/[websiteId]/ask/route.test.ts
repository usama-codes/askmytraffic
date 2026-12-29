import { afterEach, expect, test, vi } from 'vitest';
import { ask } from '@/lib/ask/agent';
import { getWebsite } from '@/queries/prisma';
import { POST } from './route';

vi.mock('@/lib/ask/agent', () => ({ ask: vi.fn(async () => ({ answer: 'ok' })) }));
vi.mock('@/lib/ask/context', () => ({ createAskContext: vi.fn() }));
vi.mock('@/lib/ask/limit', () => ({ takeQuestion: vi.fn(async () => true) }));
vi.mock('@/lib/ask/provider', () => ({
  AiError: class extends Error {},
  createChat: vi.fn(),
  isAiEnabled: () => true,
}));
vi.mock('@/lib/prisma', () => ({ default: {} }));
vi.mock('@/lib/request', () => ({
  parseRequest: vi.fn(async () => ({ auth: { user: { id: 'u1' } }, body: { question: 'Hi?' } })),
}));
vi.mock('@/permissions', () => ({ canViewWebsite: vi.fn(async () => true) }));
vi.mock('@/queries/prisma', () => ({ getWebsite: vi.fn() }));

const send = (askEnabled: boolean) => {
  vi.mocked(getWebsite).mockResolvedValue({ name: 'Shop', askEnabled } as any);

  return POST(new Request('http://localhost', { method: 'POST' }), {
    params: Promise.resolve({ websiteId: 'w1' }),
  });
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.mocked(ask).mockClear();
});

test('sends nothing to the AI service until the owner turns Ask on', async () => {
  vi.stubEnv('HOSTED_MODE', '1');

  expect((await send(false)).status).toBe(403);
  expect(ask).not.toHaveBeenCalled();
  expect((await send(true)).status).toBe(200);
});

test('needs no permission on a private copy', async () => {
  expect((await send(false)).status).toBe(200);
});
