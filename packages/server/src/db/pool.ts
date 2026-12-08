import pg from "pg";

import type { ServerEnv } from "../env.js";

/** Create the Postgres pool used by the server and the migration runner. */
export const createPool = (env: ServerEnv): pg.Pool =>
  new pg.Pool({
    connectionString: env.databaseUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5000,
  });
