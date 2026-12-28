import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  parseRequest: vi.fn(),
  comparePeriods: vi.fn(async (..._args: unknown[]) => ({})),
}));

vi.mock('@/lib/request', () => ({ parseRequest: mocks.parseRequest }));
vi.mock('@/lib/ask/compare', () => ({ comparePeriods: mocks.comparePeriods }));
vi.mock('@/lib/ask/context', () => ({ createAskContext: () => ({}) }));
vi.mock('@/permissions', () => ({
  canViewWebsite: async ({ user, shareToken }: any, id: string) =>
    !!user || shareToken?.websiteId === id,
}));

import { GET } from './route';

const get = (auth: unknown, websiteId = 'w1') => {
  mocks.parseRequest.mockResolvedValue({ auth, query: { startAt: 1, endAt: 2 } });

  return GET(new Request('http://x'), { params: Promise.resolve({ websiteId }) });
};
const share = (parameters: object) => ({ shareToken: { websiteId: 'w1', parameters } });

beforeEach(() => mocks.comparePeriods.mockClear());

test('includes team notes for signed-in users only', async () => {
  await get({ user: { id: 'u1' } });
  await get(share({ ask: true }));

  expect(mocks.comparePeriods.mock.calls.map(([input]: any) => input.includeNotes)).toEqual([
    true,
    false,
  ]);
});

test('share links need the page switched on, for that website', async () => {
  expect((await get(share({ overview: true }))).status).toBe(401);
  expect((await get(share({ ask: true }), 'w2')).status).toBe(401);
  expect((await get(share({ ask: true }))).status).toBe(200);
});
