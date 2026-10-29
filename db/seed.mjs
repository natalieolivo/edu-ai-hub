import pg from 'pg';
import { sources } from '../src/config/sources.ts';

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED });
await client.connect();

try {
  await client.query('BEGIN');
  for (const s of sources) {
    await client.query(
      `INSERT INTO sources (name, feed_url, site_url, category, ai_filter)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (feed_url) DO UPDATE
         SET name = EXCLUDED.name,
             site_url = EXCLUDED.site_url,
             category = EXCLUDED.category,
             ai_filter = EXCLUDED.ai_filter`,
      [s.name, s.feedUrl, new URL(s.feedUrl).origin, s.category, s.aiFilter],
    );
  }
  await client.query('COMMIT');
  const { rows } = await client.query('SELECT count(*)::int AS n FROM sources');
  console.log(`seeded ${sources.length} sources; table now has ${rows[0].n}`);
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  await client.end();
}
