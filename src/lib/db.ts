import { attachDatabasePool } from '@vercel/functions';
import { Pool } from 'pg';

function createPool() {
  // pg treats sslmode=require as verify-full today and warns that this will change.
  // Dropping it from the URL and setting ssl explicitly keeps the behavior stable.
  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.delete('sslmode');
  const pool = new Pool({ connectionString: url.toString(), ssl: true });
  attachDatabasePool(pool);
  return pool;
}

const globalForDb = globalThis as unknown as { pool?: Pool };

export const pool = (globalForDb.pool ??= createPool());
