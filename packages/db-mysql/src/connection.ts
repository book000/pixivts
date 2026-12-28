/**
 * MySQL connection factory for @book000/pixivts-db-mysql.
 *
 * Creates a mysql2 connection pool and wraps it in a Drizzle ORM instance.
 */

import { drizzle } from 'drizzle-orm/mysql2'
import mysql from 'mysql2/promise'
import * as schema from './schema'

/** Options for establishing a MySQL connection. */
export interface ConnectionOptions {
  /**
   * Database hostname.
   * Falls back to the `RESPONSE_DB_HOSTNAME` environment variable.
   */
  host?: string

  /**
   * Database port.
   * Falls back to the `RESPONSE_DB_PORT` environment variable (default: 3306).
   */
  port?: number

  /**
   * Database username.
   * Falls back to the `RESPONSE_DB_USERNAME` environment variable.
   */
  user?: string

  /**
   * Database password.
   * Falls back to the `RESPONSE_DB_PASSWORD` environment variable.
   */
  password?: string

  /**
   * Database name.
   * Falls back to the `RESPONSE_DB_DATABASE` environment variable.
   */
  database?: string

  /**
   * Allows fetching the server's RSA public key over a non-TLS connection,
   * which `caching_sha2_password` / `sha256_password` authentication may need.
   * Anyone on the network path can substitute their own key and recover the
   * password, so enable this only on a trusted network.
   *
   * @default false
   */
  allowPublicKeyRetrieval?: boolean
}

/**
 * The Drizzle ORM database instance type returned by `createConnection`.
 *
 * Typed with the `schema` so that relational queries are available.
 */
export type DbInstance = ReturnType<typeof drizzle<typeof schema>>

function parsePort(value: string | undefined): number {
  if (!value) return 3306
  const parsed = Number.parseInt(value, 10)
  return Number.isNaN(parsed) ? 3306 : parsed
}

/**
 * Creates a mysql2 connection pool and returns both the raw pool and the
 * Drizzle ORM wrapper.
 *
 * @param opts - Connection options (fall back to environment variables)
 * @returns `{ pool, db }` — raw pool for `close()`, db for queries
 */
export function createDbConnection(opts: ConnectionOptions): {
  pool: mysql.Pool
  db: DbInstance
} {
  const pool = mysql.createPool({
    host: opts.host ?? process.env.RESPONSE_DB_HOSTNAME ?? 'localhost',
    port: opts.port ?? parsePort(process.env.RESPONSE_DB_PORT),
    user: opts.user ?? process.env.RESPONSE_DB_USERNAME,
    password: opts.password ?? process.env.RESPONSE_DB_PASSWORD,
    database: opts.database ?? process.env.RESPONSE_DB_DATABASE,
    timezone: '+09:00',
    supportBigNumbers: true,
    bigNumberStrings: true,
    allowPublicKeyRetrieval: opts.allowPublicKeyRetrieval ?? false,
  })

  // Type assertion required: pnpm's peer-dep resolution for the patched drizzle-orm
  // creates a structurally-incompatible Pool type for the $client property.
  // The runtime value is correct; only the declaration paths differ.
  const db = drizzle(pool, { schema, mode: 'default' }) as unknown as DbInstance
  return { pool, db }
}
