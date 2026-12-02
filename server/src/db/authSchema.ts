import { query } from './index';

let initPromise: Promise<void> | null = null;

export const ensureAuthTables = async (): Promise<void> => {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    await query(`CREATE SCHEMA IF NOT EXISTS app_auth;`);

    await query(`
      CREATE TABLE IF NOT EXISTS app_auth.users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        password_hash TEXT NOT NULL,
        email VARCHAR(255) DEFAULT '',
        bio TEXT DEFAULT '',
        role VARCHAR(100) DEFAULT 'Data Explorer',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_app_auth_users_name_lower
      ON app_auth.users (LOWER(name));
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS app_auth.query_history (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES app_auth.users(id) ON DELETE CASCADE,
        question TEXT NOT NULL,
        sql_query TEXT NOT NULL,
        summary TEXT DEFAULT '',
        row_count INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await query(`
      CREATE INDEX IF NOT EXISTS idx_app_auth_query_history_user_created
      ON app_auth.query_history (user_id, created_at DESC);
    `);
  })().catch((err) => {
    // Reset so future requests can retry if Postgres wasn't ready yet
    initPromise = null;
    throw err;
  });

  return initPromise;
};
