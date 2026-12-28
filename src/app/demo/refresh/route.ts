import { isDemo, rollDemoData } from '@/lib/demo';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Called daily by the schedule in vercel.json, which sends CRON_SECRET as a bearer token. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!isDemo() || !secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Not found', { status: 404 });
  }

  return Response.json(await rollDemoData());
}
