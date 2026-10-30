import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { ingestSources, loadSources } from '@/lib/ingest';

export const maxDuration = 60;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get('authorization') ?? '');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const names = params.getAll('source');
  const limit = Number(params.get('limit')) || undefined;

  const sources = await loadSources(names, limit);
  const results = await ingestSources(sources);

  return Response.json({
    sources: results.length,
    inserted: results.reduce((sum, r) => sum + r.inserted, 0),
    failed: results.filter((r) => r.error).length,
    results,
  });
}
