import { Heading, Loading, Text } from '@umami/react-zen';
import { useApi, useCountryNames, useLocale } from '@/components/hooks';
import type { Change, Comparison, Dimension } from '@/lib/ask/compare';
import styles from './Ask.module.css';

const GROUPS: { type: Dimension; title: string; unit: string }[] = [
  { type: 'channel', title: 'Channels', unit: 'visitors' },
  { type: 'country', title: 'Countries', unit: 'visitors' },
  { type: 'path', title: 'Pages', unit: 'views' },
];

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const spaced = (name: string) =>
  sentence(name.replace(/([a-z])([A-Z])/g, (_, a, b) => `${a} ${b.toLowerCase()}`));

function headline({ current, previous, changePercent, lowTraffic }: Comparison) {
  const now = current.visitors.toLocaleString();
  const before = previous.visitors.toLocaleString();

  if (!current.visitors && !previous.visitors) {
    return 'No visitors in this period or the one before it.';
  }

  if (current.visitors === previous.visitors) {
    return `Visitors held steady at ${now}.`;
  }

  const direction = current.visitors > previous.visitors ? 'rose' : 'fell';
  const percent = changePercent.visitors;
  const by = percent === null || lowTraffic ? '' : ` ${Math.abs(percent)}%`;

  return `Visitors ${direction}${by} to ${now}, from ${before} in the period before.`;
}

function Movers({
  title,
  unit,
  rows,
  label,
}: {
  title: string;
  unit: string;
  rows: Change[];
  label: (name: string) => string;
}) {
  const max = Math.max(...rows.map(row => Math.abs(row.change)), 1);

  return (
    <section className={styles.movers}>
      <h3>
        {title} <span>change in {unit}</span>
      </h3>
      {rows.length === 0 && <Text color="muted">No change</Text>}
      <ul>
        {rows.map(row => (
          <li
            key={row.name}
            title={`${row.previous.toLocaleString()} → ${row.value.toLocaleString()}`}
          >
            <span className={styles.name}>{label(row.name)}</span>
            <span className={styles.track} aria-hidden="true">
              <span
                className={row.change > 0 ? styles.up : styles.down}
                style={{ width: `${(Math.abs(row.change) / max) * 50}%` }}
              />
            </span>
            <span className={styles.delta}>
              {row.change > 0 ? '+' : '−'}
              {Math.abs(row.change).toLocaleString()}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function WhatChanged({
  websiteId,
  startAt,
  endAt,
}: {
  websiteId: string;
  startAt: number;
  endAt: number;
}) {
  const { get, useQuery } = useApi();
  const { locale } = useLocale();
  const { countryNames } = useCountryNames(locale);
  const { data, isLoading, error } = useQuery<Comparison>({
    queryKey: ['websites:insights', { websiteId, startAt, endAt }],
    queryFn: () => get(`/websites/${websiteId}/insights`, { startAt, endAt }),
  });

  const label = (type: Dimension) => (name: string) => {
    if (type === 'country') {
      return countryNames[name] || 'Unknown';
    }

    return type === 'channel' ? spaced(name) : name;
  };

  return (
    <>
      <Heading size="base">What changed</Heading>
      {isLoading && <Loading />}
      {error && <Text color="muted">The summary could not be loaded. Reload to try again.</Text>}
      {data && (
        <>
          <p className={styles.headline}>{headline(data)}</p>
          {data.lowTraffic && (
            <Text color="muted">
              There are too few visitors here to read much into the differences.
            </Text>
          )}
          {data.notes.map(({ date, note }) => (
            <Text key={`${date}${note}`} color="muted">
              Your note: {note}
            </Text>
          ))}
          <div className={styles.groups}>
            {GROUPS.map(({ type, title, unit }) => (
              <Movers
                key={type}
                title={title}
                unit={unit}
                rows={data.drivers[type]}
                label={label(type)}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}
