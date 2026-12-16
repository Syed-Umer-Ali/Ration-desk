/**
 * R27, R28: server-only database connection for Neon Postgres.
 *
 * Import this file only from server code (app/actions.ts). Never from a client page.
 * It connects lazily inside functions, so building or testing without DATABASE_URL works.
 */

import { Pool, type PoolClient } from "@neondatabase/serverless";

let pool: Pool | null = null;

export type DbClient = PoolClient;

function getPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set.");
  }
  if (!pool) {
    pool = new Pool({ connectionString: url });
  }
  return pool;
}

/** Runs work on one checked-out connection and always gives the connection back. */
export async function withDatabase<T>(work: (client: DbClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  let failed = false;
  try {
    return await work(client);
  } catch (error) {
    failed = true;
    throw error;
  } finally {
    try {
      if (failed) {
        client.release(true);
      } else {
        client.release();
      }
    } catch {
      // The connection was already closed by the server. Nothing else to clean up.
    }
  }
}

/** R28: runs work inside one transaction. Any error rolls everything back. */
export async function withTransaction<T>(work: (client: DbClient) => Promise<T>): Promise<T> {
  return withDatabase(async (client) => {
    await client.query("BEGIN");
    try {
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // The connection is gone; Postgres rolls back on its own when a connection drops.
      }
      throw error;
    }
  });
}
