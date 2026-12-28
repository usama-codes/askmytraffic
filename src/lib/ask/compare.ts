import { coreTools, type ToolContext } from '@umami/mcp';

/**
 * Explains a change in traffic with arithmetic alone: no AI model involved. It powers the
 * "What changed" card and is also offered to the model as a tool, so percentages come from
 * code and not from the model.
 */

export interface Row {
  name: string;
  value: number;
}

export interface Change extends Row {
  previous: number;
  change: number;
}

export interface Totals {
  visitors: number;
  pageviews: number;
  visits: number;
  bounceRate: number;
  averageVisitDurationSeconds: number;
}

export interface Comparison {
  range: { startAt: string; endAt: string };
  previousRange: { startAt: string; endAt: string };
  current: Totals;
  previous: Totals;
  changePercent: { visitors: number | null; pageviews: number | null; visits: number | null };
  drivers: Record<Dimension, Change[]>;
  notes: { date: string | null; note: string }[];
  /** Too few visitors for a percentage to mean much. */
  lowTraffic: boolean;
}

export const DIMENSIONS = ['channel', 'referrer', 'country', 'device', 'path'] as const;
export type Dimension = (typeof DIMENSIONS)[number];

const LOW_TRAFFIC = 50;
const MAX_DRIVERS = 5;

export function percentChange(current: number, previous: number) {
  return previous ? Math.round(((current - previous) / previous) * 1000) / 10 : null;
}

/** Rows ranked by how much they moved, in either direction. */
export function rankChanges(current: Row[], previous: Row[], limit = MAX_DRIVERS): Change[] {
  const before = new Map(previous.map(row => [row.name, row.value]));
  const names = new Set([...current, ...previous].map(row => row.name));
  const now = new Map(current.map(row => [row.name, row.value]));

  return [...names]
    .map(name => {
      const value = now.get(name) ?? 0;
      const old = before.get(name) ?? 0;

      return { name, value, previous: old, change: value - old };
    })
    .filter(row => row.change !== 0)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change) || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** The equally long period before this one. An unfinished period is compared up to now. */
export function getPeriods(startAt: number, endAt: number, now = Date.now()) {
  const end = Math.min(endAt, now);
  const length = end - startAt;

  return {
    current: { startAt, endAt: end },
    previous: { startAt: startAt - length, endAt: startAt - 1 },
  };
}

const toIso = (range: { startAt: number; endAt: number }) => ({
  startAt: new Date(range.startAt).toISOString(),
  endAt: new Date(range.endAt).toISOString(),
});

export async function comparePeriods(
  {
    websiteId,
    startAt,
    endAt,
    includeNotes = true,
  }: {
    websiteId: string;
    startAt: number;
    endAt: number;
    /** Team notes are written for the team, so leave them out of public share links. */
    includeNotes?: boolean;
  },
  context: ToolContext,
): Promise<Comparison> {
  const periods = getPeriods(startAt, endAt);
  const range = toIso(periods.current);
  const previousRange = toIso(periods.previous);

  const run = (name: string, input: Record<string, unknown>): Promise<any> => {
    const tool = coreTools.find(item => item.name === name);

    if (!tool) {
      throw new Error(`Unknown tool: ${name}`);
    }

    return tool.handler({ websiteId, ...input } as never, context);
  };

  const [now, before, notes, ...rows] = await Promise.all([
    run('get_website_stats', range),
    run('get_website_stats', previousRange),
    includeNotes ? run('get_annotations', range) : ({} as any),
    ...DIMENSIONS.flatMap(type => [
      run('get_website_metrics', { ...range, type, limit: 500 }),
      run('get_website_metrics', { ...previousRange, type, limit: 500 }),
    ]),
  ]);

  const pick = ({
    visitors,
    pageviews,
    visits,
    bounceRate,
    averageVisitDurationSeconds,
  }: Totals): Totals => ({ visitors, pageviews, visits, bounceRate, averageVisitDurationSeconds });
  const current = pick(now.current);
  const previous = pick(before.current);

  return {
    range,
    previousRange,
    current,
    previous,
    changePercent: {
      visitors: percentChange(current.visitors, previous.visitors),
      pageviews: percentChange(current.pageviews, previous.pageviews),
      visits: percentChange(current.visits, previous.visits),
    },
    drivers: Object.fromEntries(
      DIMENSIONS.map((type, i) => [type, rankChanges(rows[i * 2].data, rows[i * 2 + 1].data)]),
    ) as Comparison['drivers'],
    notes: (notes.annotations ?? notes.data ?? []).map((item: any) => ({
      date: item.date ?? null,
      note: item.note ?? '',
    })),
    lowTraffic: Math.max(current.visitors, previous.visitors) < LOW_TRAFFIC,
  };
}
