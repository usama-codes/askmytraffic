import { afterEach, beforeEach, expect, type Mock, test, vi } from 'vitest';
import { createChat } from '@/lib/ask/provider';
import { encrypt, secret } from '@/lib/crypto';
import prisma from '@/lib/prisma';
import { POST } from './route';

process.env.APP_SECRET = 'route-ask-test-secret';

vi.mock('@/lib/ask/agent', () => ({ ask: vi.fn(async () => ({ answer: 'ok' })) }));
vi.mock('@/lib/ask/context', () => ({ createAskContext: vi.fn() }));
vi.mock('@/lib/ask/limit', () => ({ takeQuestion: vi.fn(async () => true) }));
vi.mock('@/lib/ask/provider', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/ask/provider')>()),
  createChat: vi.fn(),
}));
vi.mock('@/lib/prisma', () => ({ default: { client: { aiKey: { findUnique: vi.fn() } } } }));
vi.mock('@/lib/request', () => ({
  parseRequest: vi.fn(async () => ({ auth: { user: { id: 'u1' } }, body: { question: 'Hi?' } })),
}));
vi.mock('@/permissions', () => ({ canViewWebsite: vi.fn(async () => true) }));
vi.mock('@/queries/prisma', () => ({ getWebsite: vi.fn(async () => ({ name: 'Shop' })) }));

const findKey = prisma.client.aiKey.findUnique as unknown as Mock;
const send = () =>
  POST(new Request('http://localhost', { method: 'POST' }), {
    params: Promise.resolve({ websiteId: 'w1' }),
  });

beforeEach(() => {
  vi.mocked(createChat).mockClear();
  vi.stubEnv('AI_BASE_URL', 'https://owner.test/v1');
  vi.stubEnv('AI_MODEL', 'owner-model');
  vi.stubEnv('AI_API_KEY', 'owner-key');
});

afterEach(() => vi.unstubAllEnvs());

test("a shared copy never spends the owner's key", async () => {
  vi.stubEnv('HOSTED_MODE', '1');
  findKey.mockResolvedValueOnce(null);

  expect((await send()).status).toBe(503);
  expect(createChat).not.toHaveBeenCalled();
});

test("a shared copy uses the person's own key", async () => {
  vi.stubEnv('HOSTED_MODE', '1');
  findKey.mockResolvedValueOnce({
    provider: 'openai',
    model: 'my-model',
    keyEncrypted: encrypt('my-key', secret()),
  });

  expect((await send()).status).toBe(200);
  expect(findKey).toHaveBeenCalledWith({ where: { userId: 'u1' } });
  expect(vi.mocked(createChat).mock.calls[0][1]).toEqual({
    baseUrl: 'https://api.openai.com/v1',
    model: 'my-model',
    key: 'my-key',
  });
});

test('a private copy uses the key in its settings', async () => {
  expect((await send()).status).toBe(200);
  expect(vi.mocked(createChat).mock.calls[0][1]).toMatchObject({ key: 'owner-key' });
});
