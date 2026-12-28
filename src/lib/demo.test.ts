import { beforeEach, describe, expect, test, vi } from 'vitest';

const { execute, transaction } = vi.hoisted(() => ({
  execute: vi.fn(async (..._args: unknown[]) => 3),
  transaction: vi.fn((calls: Promise<number>[]) => Promise.all(calls)),
}));

vi.mock('@/lib/prisma', () => ({
  default: { client: { $executeRawUnsafe: execute, $transaction: transaction } },
}));

import { GET } from '@/app/demo/refresh/route';
import { rollDemoData } from './demo';
import { DEMO_DAYS, getDemoCutoff } from './demo-loop';

const DAY = 24 * 60 * 60 * 1000;
const call = (secret?: string) =>
  GET(new Request('http://x/demo/refresh', { headers: { authorization: `Bearer ${secret}` } }));

beforeEach(() => {
  vi.unstubAllEnvs();
  execute.mockClear();
});

describe('demo data loop', () => {
  test('keeps weekdays and always covers the next day', () => {
    const now = Date.UTC(2026, 11, 28);

    expect(DEMO_DAYS % 7).toBe(0);
    // The newest row that moves lands exactly one day ahead.
    expect(+getDemoCutoff(now) + DEMO_DAYS * DAY).toBe(now + DAY);
  });

  test('never touches real data outside demo mode', async () => {
    await expect(rollDemoData()).rejects.toThrow();
    vi.stubEnv('CRON_SECRET', 's3cret');
    expect((await call('s3cret')).status).toBe(404);
    expect(execute).not.toHaveBeenCalled();
  });

  test('needs the secret', async () => {
    vi.stubEnv('DEMO_MODE', '1');
    expect((await call('undefined')).status).toBe(404);
    vi.stubEnv('CRON_SECRET', 's3cret');
    expect((await call('wrong')).status).toBe(404);
    expect(execute).not.toHaveBeenCalled();
    expect((await call('s3cret')).status).toBe(200);
    expect(execute).toHaveBeenCalledTimes(5);
  });
});
