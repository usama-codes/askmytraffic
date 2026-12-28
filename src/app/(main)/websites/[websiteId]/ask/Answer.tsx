import { Heading, Text } from '@umami/react-zen';
import type { AskResult, Evidence } from '@/lib/ask/agent';
import styles from './Ask.module.css';

/** Plain text only: answers can quote page names written by strangers, so no HTML or links. */
function Prose({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map(line => line.trim().replaceAll('**', ''))
    .filter(Boolean);

  return (
    <div className={styles.answer}>
      {lines.map((line, index) => {
        const bullet = /^[-*•]\s+/.test(line);

        return (
          <p key={index} className={bullet ? styles.bullet : undefined}>
            {line.replace(/^[-*•]\s+|^#+\s+/, '')}
          </p>
        );
      })}
    </div>
  );
}

const day = (value: unknown) => {
  const date = new Date(String(value));

  return Number.isNaN(+date) ? '' : date.toLocaleDateString(undefined, { dateStyle: 'medium' });
};

function Series({ points }: { points: { date: string; value: number }[] }) {
  const max = Math.max(...points.map(point => point.value), 1);
  const peak = points.reduce((best, point) => (point.value > best.value ? point : best), points[0]);

  return (
    <figure className={styles.figure}>
      <svg
        viewBox={`0 0 ${points.length * 10} 60`}
        preserveAspectRatio="none"
        className={styles.bars}
        role="img"
        aria-label={`Views over time. Highest: ${peak.value} on ${day(peak.date)}`}
      >
        {points.map((point, index) => {
          const height = Math.max((point.value / max) * 58, point.value ? 1 : 0);

          return (
            <rect key={point.date} x={index * 10 + 1} y={60 - height} width={8} height={height}>
              <title>{`${day(point.date)}: ${point.value.toLocaleString()} views`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption>
        <span>{day(points[0].date)}</span>
        <span>
          Peak: {peak.value.toLocaleString()} views on {day(peak.date)}
        </span>
        <span>{day(points.at(-1).date)}</span>
      </figcaption>
    </figure>
  );
}

function Source({ item }: { item: Evidence }) {
  const data: any = item.data;
  const range = data.range ? `${day(data.range.startAt)} to ${day(data.range.endAt)}` : '';
  const rows: { name: string; value: number }[] =
    item.tool === 'get_website_metrics' ? data.data.slice(0, 8) : [];
  const totals = data.current && Object.entries(data.current as Record<string, number>);

  return (
    <li className={styles.source}>
      <Text weight="bold">
        {item.title}
        {data.type ? `: ${data.type}` : ''}
      </Text>
      <Text color="muted" size="sm">
        {range}
      </Text>
      {data.pageviews?.length > 1 && <Series points={data.pageviews} />}
      {rows.length > 0 && (
        <table className={styles.table}>
          <tbody>
            {rows.map(row => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                <td>{row.value.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {totals && (
        <table className={styles.table}>
          <tbody>
            {totals.map(([name, value]) => (
              <tr key={name}>
                <th scope="row">{name.replace(/[A-Z]/g, letter => ` ${letter.toLowerCase()}`)}</th>
                <td>{value.toLocaleString()}</td>
                <td>was {Number(data.previous?.[name] ?? 0).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </li>
  );
}

export function Answer({
  question,
  answer,
  evidence,
  ungrounded,
}: AskResult & { question: string }) {
  return (
    <article>
      <Heading size="base">{question}</Heading>
      <Prose text={answer} />
      {ungrounded.length > 0 && (
        <p className={styles.warning}>
          Check before using: {ungrounded.join(', ')} {ungrounded.length === 1 ? 'was' : 'were'} not
          found in the data below.
        </p>
      )}
      {evidence.length > 0 ? (
        <details className={styles.details}>
          <summary>
            Data used ({evidence.length} {evidence.length === 1 ? 'lookup' : 'lookups'})
          </summary>
          <ul className={styles.sources}>
            {evidence.map((item, index) => (
              <Source key={index} item={item} />
            ))}
          </ul>
        </details>
      ) : (
        <p className={styles.warning}>This answer did not use any of your data.</p>
      )}
    </article>
  );
}
