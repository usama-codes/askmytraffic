/**
 * Finds figures in an answer that do not appear in the data the model was given.
 * A language model can misquote a number; this makes that visible instead of silent.
 */

const MONTHS =
  'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';

const DATES = [
  /\b\d{4}-\d{2}(?:-\d{2})?(?:T[\d:.]+Z?)?\b/g,
  /\b\d{1,2}[/.]\d{1,2}[/.]\d{2,4}\b/g,
  /\b\d{1,2}:\d{2}(?::\d{2})?\b/g,
  new RegExp(
    `\\b(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:\\s*[-–]\\s*\\d{1,2}(?!\\d))?(?:,?\\s+\\d{4})?\\b`,
    'gi',
  ),
  new RegExp(
    `\\b\\d{1,2}(?:st|nd|rd|th)?(?:\\s*[-–]\\s*\\d{1,2})?\\s+(?:of\\s+)?(?:${MONTHS})\\b(?:,?\\s+\\d{4})?`,
    'gi',
  ),
  new RegExp(`\\b(?:${MONTHS})\\s+\\d{4}\\b`, 'gi'),
  /\b(?:19|20)\d{2}\b(?![,.]\d)/g,
  // "the last 30 days", "a 7-day period"
  /\b\d{1,3}[-\s](?:minute|hour|day|week|month|year)s?\b/gi,
];

const NUMBER = /(?<![\w.,/-])(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s?(k|m)?(?![\w/])/gi;

/** Fields that hold percentages. A count of 180 must not pass as evidence for "180%". */
const PERCENT_FIELD = /percent|rate$/i;

/** Small whole numbers are usually counting ("the top 5 pages"), not data. */
const SMALL = 10;

export function collectNumbers(value: unknown, found = new Set<number>(), key = ''): Set<number> {
  if (typeof value === 'number' && Number.isFinite(value)) {
    found.add(Math.abs(value));

    if (/duration|seconds/i.test(key)) {
      found.add(Math.floor(Math.abs(value) / 60));
      found.add(Math.abs(value) % 60);
    }
  } else if (typeof value === 'string') {
    // Names such as "/blog/10-tips-for-2026" may be quoted in the answer.
    for (const match of value.matchAll(/\d+(?:\.\d+)?/g)) {
      found.add(Number(match[0]));
    }
  } else if (Array.isArray(value)) {
    value.forEach(item => {
      collectNumbers(item, found, key);
    });
  } else if (value && typeof value === 'object') {
    for (const [name, item] of Object.entries(value)) {
      // Dates and ids would let almost any number through.
      if (!/^(date|startAt|endAt|createdAt|range|previousRange|id|websiteId)$/.test(name)) {
        collectNumbers(item, found, name);
      }
    }
  }

  return found;
}

/** Percentages only: from percentage fields, or written with a % sign in text. */
export function collectPercentages(value: unknown): number[] {
  if (typeof value === 'string') {
    return [...value.matchAll(/(\d+(?:\.\d+)?)\s?%/g)].map(match => Number(match[1]));
  }

  if (Array.isArray(value)) {
    return value.flatMap(collectPercentages);
  }

  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([name, item]) =>
      PERCENT_FIELD.test(name) ? [...collectNumbers(item)] : collectPercentages(item),
    );
  }

  return [];
}

export function findUngrounded(answer: string, evidence: unknown[]): string[] {
  const known = [...collectNumbers(evidence)];
  const percentages = collectPercentages(evidence);
  const text = DATES.reduce((result, pattern) => result.replace(pattern, ' '), answer);
  const missing = new Set<string>();

  for (const match of text.matchAll(NUMBER)) {
    const [raw, whole, decimals = '', suffix = ''] = match;
    const scale = { k: 1e3, m: 1e6 }[suffix.toLowerCase()] ?? 1;
    const value = Number(whole.replaceAll(',', '') + decimals) * scale;
    const tolerance = (0.5 * scale) / 10 ** Math.max(decimals.length - 1, 0) + 1e-9;

    const isPercent = /^\s?(?:%|percent\b)/i.test(text.slice(match.index + raw.length));

    if (!isPercent && !decimals && !suffix && value <= SMALL) {
      continue;
    }

    if (!(isPercent ? percentages : known).some(number => Math.abs(number - value) <= tolerance)) {
      missing.add(raw.trim() + (isPercent ? '%' : ''));
    }
  }

  return [...missing];
}
