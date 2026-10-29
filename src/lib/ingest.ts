import Parser from 'rss-parser';
import { pool } from './db';

const FETCH_TIMEOUT_MS = 15_000;
const CONCURRENCY = 5;
const EXCERPT_LENGTH = 300;

const parser = new Parser();

// "AI" is matched case-sensitively so it doesn't hit words like "said".
const AI_UPPER = /\bAI\b/;
const AI_TERMS =
  /\b(A\.I\.|artificial intelligence|machine learning|ChatGPT|LLMs?|generative|GPT|Claude|Gemini|Copilot)\b/i;

export interface SourceRow {
  id: number;
  name: string;
  feed_url: string;
  ai_filter: boolean;
}

export interface SourceResult {
  source: string;
  fetched: number;
  kept: number;
  inserted: number;
  error?: string;
}

interface NormalizedItem {
  title: string;
  url: string;
  excerpt: string | null;
  publishedAt: Date;
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  hellip: '…',
  ndash: '–',
  mdash: '—',
};

function toPlainText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (match, dec, hex, name) => {
      if (dec) return String.fromCodePoint(Number(dec));
      if (hex) return String.fromCodePoint(parseInt(hex, 16));
      return ENTITIES[name.toLowerCase()] ?? match;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(text: string): string {
  if (text.length <= EXCERPT_LENGTH) return text;
  return text.slice(0, EXCERPT_LENGTH).replace(/\s+\S*$/, '') + '…';
}

const MIN_PARAGRAPH_LENGTH = 40;

// Some feeds put the title, image, byline and date in the description before the summary,
// so prefer the first real paragraph over flattening the whole body.
function extractExcerpt(item: Parser.Item): string | null {
  const html = item.content || item.summary || '';
  for (const match of html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    const text = toPlainText(match[1]);
    if (text.length >= MIN_PARAGRAPH_LENGTH) return truncate(text);
  }
  const text = toPlainText(html || item.contentSnippet || '');
  return text ? truncate(text) : null;
}

function canonicalUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (key.startsWith('utm_') || key === 'fbclid' || key === 'gclid') {
        url.searchParams.delete(key);
      }
    }
    return url.toString();
  } catch {
    return null;
  }
}

function normalize(items: Parser.Item[], now: Date): NormalizedItem[] {
  const out: NormalizedItem[] = [];
  for (const item of items) {
    const url = item.link ? canonicalUrl(item.link) : null;
    const title = item.title ? toPlainText(item.title) : '';
    if (!url || !title) continue;

    const excerpt = extractExcerpt(item);

    // Some feeds publish future dates; clamp so they don't pin to the top of the list.
    const parsed = new Date(item.isoDate ?? item.pubDate ?? '');
    const publishedAt = Number.isNaN(parsed.getTime()) || parsed > now ? now : parsed;

    out.push({ title, url, excerpt, publishedAt });
  }
  return out;
}

function mentionsAi(item: NormalizedItem): boolean {
  const text = `${item.title} ${item.excerpt ?? ''}`;
  return AI_UPPER.test(text) || AI_TERMS.test(text);
}

async function fetchFeed(url: string): Promise<Parser.Output<Parser.Item>> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      'User-Agent': 'edu-ai-hub/0.1 (feed reader)',
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = (await res.text()).trimStart();
  return parser.parseString(xml);
}

export async function ingestSource(source: SourceRow): Promise<SourceResult> {
  const result: SourceResult = { source: source.name, fetched: 0, kept: 0, inserted: 0 };
  try {
    const feed = await fetchFeed(source.feed_url);
    const now = new Date();
    const items = normalize(feed.items, now);
    result.fetched = items.length;

    const kept = source.ai_filter ? items.filter(mentionsAi) : items;
    result.kept = kept.length;

    if (kept.length > 0) {
      const { rowCount } = await pool.query(
        `INSERT INTO items (source_id, title, url, excerpt, published_at)
         SELECT $1, t.title, t.url, t.excerpt, t.published_at
         FROM unnest($2::text[], $3::text[], $4::text[], $5::timestamptz[])
           AS t(title, url, excerpt, published_at)
         ON CONFLICT (url) DO NOTHING`,
        [
          source.id,
          kept.map((i) => i.title),
          kept.map((i) => i.url),
          kept.map((i) => i.excerpt),
          kept.map((i) => i.publishedAt),
        ],
      );
      result.inserted = rowCount ?? 0;
    }

    await pool.query('UPDATE sources SET last_fetched_at = now(), last_error = NULL WHERE id = $1', [
      source.id,
    ]);
  } catch (err) {
    result.error = err instanceof Error ? err.message : String(err);
    await pool
      .query('UPDATE sources SET last_fetched_at = now(), last_error = $2 WHERE id = $1', [
        source.id,
        result.error.slice(0, 500),
      ])
      .catch(() => {});
  }
  return result;
}

export async function ingestSources(sources: SourceRow[]): Promise<SourceResult[]> {
  const results: SourceResult[] = new Array(sources.length);
  let next = 0;
  async function worker() {
    while (next < sources.length) {
      const i = next++;
      results[i] = await ingestSource(sources[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, sources.length) }, worker));
  return results;
}

export async function loadSources(names?: string[], limit?: number): Promise<SourceRow[]> {
  const { rows } = await pool.query<SourceRow>(
    `SELECT id, name, feed_url, ai_filter FROM sources
     WHERE active AND ($1::text[] IS NULL OR name = ANY($1))
     ORDER BY id
     LIMIT $2`,
    [names && names.length > 0 ? names : null, limit ?? 1000],
  );
  return rows;
}
