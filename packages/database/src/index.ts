import "server-only";
import { Pool, type PoolClient, type PoolConfig, type QueryResult, type QueryResultRow } from "pg";

type DatabaseGlobal = typeof globalThis & { __midsitePgPool?: Pool };

export function buildPoolOptions(): PoolConfig {
  const url = process.env.DATABASE_URL;
  const poolConfig: Pick<PoolConfig, "max" | "idleTimeoutMillis" | "connectionTimeoutMillis"> = {
    max: Number(process.env.DB_POOL_MAX ?? 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  };
  const ssl = process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined;

  if (url) return { ...poolConfig, connectionString: url, ssl };

  const user = process.env.POSTGRES_USER;
  const password = process.env.POSTGRES_PASSWORD;
  const database = process.env.POSTGRES_DB;
  if (!user || !password || !database) {
    throw new Error("PostgreSQL credentials must be configured via DATABASE_URL or POSTGRES_* variables");
  }
  const port = Number(process.env.POSTGRES_PORT ?? 5432);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("POSTGRES_PORT must be an integer between 1 and 65535");
  }

  return {
    ...poolConfig,
    host: process.env.POSTGRES_HOST ?? "127.0.0.1",
    port,
    user,
    password,
    database,
    ssl,
  };
}

function getPool(): Pool {

  const globalWithPool = globalThis as DatabaseGlobal;
  if (!globalWithPool.__midsitePgPool) {
    globalWithPool.__midsitePgPool = new Pool(buildPoolOptions());
  }
  return globalWithPool.__midsitePgPool;
}

export async function query<Row extends QueryResultRow = QueryResultRow>(
  text: string,
  values: readonly unknown[] = [],
): Promise<QueryResult<Row>> {
  return getPool().query<Row>(text, [...values]);
}

export async function transaction<Result>(
  work: (client: PoolClient) => Promise<Result>,
): Promise<Result> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
