import { query } from '../db';
import { ensureAuthTables } from '../db/authSchema';
import { hashPassword, verifyPassword, signToken } from '../utils/auth';
import { AuthenticatedUser } from '../middleware/auth.middleware';

export interface QueryHistoryEntry {
  id: number;
  question: string;
  sql_query: string;
  summary: string;
  row_count: number;
  created_at: string;
}

export interface UserProfileData {
  user: AuthenticatedUser;
  stats: {
    totalQueries: number;
    queriesLast7Days: number;
    totalRowsAnalyzed: number;
  };
  recentQueries: QueryHistoryEntry[];
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export const signupUser = async (name: string, password: string, email?: string) => {
  const trimmedName = name.trim();
  const trimmedEmail = (email || '').trim();

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    throw new AuthError('Name must be between 2 and 100 characters.', 400);
  }
  if (password.length < 6) {
    throw new AuthError('Password must be at least 6 characters long.', 400);
  }

  await ensureAuthTables();

  const existing = await query(
    `SELECT id FROM app_auth.users WHERE LOWER(name) = LOWER($1)`,
    [trimmedName]
  );

  if (existing.rows.length > 0) {
    throw new AuthError('An account with that name already exists. Please log in instead.', 409);
  }

  const passwordHash = await hashPassword(password);

  const inserted = await query(
    `INSERT INTO app_auth.users (name, password_hash, email)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, bio, role, created_at, last_login_at`,
    [trimmedName, passwordHash, trimmedEmail]
  );

  const user: AuthenticatedUser = inserted.rows[0];
  const token = signToken({ userId: user.id, name: user.name });

  return { user, token };
};

export const loginUser = async (name: string, password: string) => {
  const trimmedName = name.trim();

  if (!trimmedName || !password) {
    throw new AuthError('Name and password are required.', 400);
  }

  await ensureAuthTables();

  const result = await query(
    `SELECT id, name, password_hash, email, bio, role, created_at, last_login_at
     FROM app_auth.users
     WHERE LOWER(name) = LOWER($1)`,
    [trimmedName]
  );

  if (result.rows.length === 0) {
    throw new AuthError('Invalid name or password.', 401);
  }

  const row = result.rows[0];
  const isValid = await verifyPassword(password, row.password_hash);
  if (!isValid) {
    throw new AuthError('Invalid name or password.', 401);
  }

  const updated = await query(
    `UPDATE app_auth.users
     SET last_login_at = NOW()
     WHERE id = $1
     RETURNING id, name, email, bio, role, created_at, last_login_at`,
    [row.id]
  );

  const user: AuthenticatedUser = updated.rows[0];
  const token = signToken({ userId: user.id, name: user.name });

  return { user, token };
};

export const getUserProfile = async (userId: number): Promise<UserProfileData> => {
  await ensureAuthTables();

  const userRes = await query(
    `SELECT id, name, email, bio, role, created_at, last_login_at
     FROM app_auth.users
     WHERE id = $1`,
    [userId]
  );

  if (userRes.rows.length === 0) {
    throw new AuthError('User not found.', 404);
  }

  const statsRes = await query(
    `SELECT
       COUNT(*)::int AS total_queries,
       COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS queries_last_7_days,
       COALESCE(SUM(row_count), 0)::int AS total_rows_analyzed
     FROM app_auth.query_history
     WHERE user_id = $1`,
    [userId]
  );

  const historyRes = await query(
    `SELECT id, question, sql_query, summary, row_count, created_at
     FROM app_auth.query_history
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 25`,
    [userId]
  );

  const statsRow = statsRes.rows[0] || {
    total_queries: 0,
    queries_last_7_days: 0,
    total_rows_analyzed: 0,
  };

  return {
    user: userRes.rows[0],
    stats: {
      totalQueries: Number(statsRow.total_queries) || 0,
      queriesLast7Days: Number(statsRow.queries_last_7_days) || 0,
      totalRowsAnalyzed: Number(statsRow.total_rows_analyzed) || 0,
    },
    recentQueries: historyRes.rows,
  };
};

export const updateUserProfile = async (
  userId: number,
  updates: { name?: string; email?: string; bio?: string; role?: string }
) => {
  await ensureAuthTables();

  const currentRes = await query(
    `SELECT id, name, email, bio, role FROM app_auth.users WHERE id = $1`,
    [userId]
  );
  if (currentRes.rows.length === 0) {
    throw new AuthError('User not found.', 404);
  }

  const current = currentRes.rows[0];
  const nextName = updates.name !== undefined ? updates.name.trim() : current.name;
  const nextEmail = updates.email !== undefined ? updates.email.trim() : current.email;
  const nextBio = updates.bio !== undefined ? updates.bio.trim() : current.bio;
  const nextRole = updates.role !== undefined ? updates.role.trim() : current.role;

  if (nextName.length < 2 || nextName.length > 100) {
    throw new AuthError('Name must be between 2 and 100 characters.', 400);
  }

  if (nextName.toLowerCase() !== current.name.toLowerCase()) {
    const conflict = await query(
      `SELECT id FROM app_auth.users WHERE LOWER(name) = LOWER($1) AND id != $2`,
      [nextName, userId]
    );
    if (conflict.rows.length > 0) {
      throw new AuthError('That name is already taken by another account.', 409);
    }
  }

  const updated = await query(
    `UPDATE app_auth.users
     SET name = $1, email = $2, bio = $3, role = $4
     WHERE id = $5
     RETURNING id, name, email, bio, role, created_at, last_login_at`,
    [nextName, nextEmail, nextBio, nextRole || 'Data Explorer', userId]
  );

  const user: AuthenticatedUser = updated.rows[0];
  const token = signToken({ userId: user.id, name: user.name });
  return { user, token };
};

export const changeUserPassword = async (
  userId: number,
  currentPassword: string,
  newPassword: string
) => {
  if (!currentPassword || !newPassword) {
    throw new AuthError('Current password and new password are required.', 400);
  }
  if (newPassword.length < 6) {
    throw new AuthError('New password must be at least 6 characters long.', 400);
  }

  await ensureAuthTables();

  const res = await query(
    `SELECT password_hash FROM app_auth.users WHERE id = $1`,
    [userId]
  );
  if (res.rows.length === 0) {
    throw new AuthError('User not found.', 404);
  }

  const isValid = await verifyPassword(currentPassword, res.rows[0].password_hash);
  if (!isValid) {
    throw new AuthError('Current password is incorrect.', 401);
  }

  const newHash = await hashPassword(newPassword);
  await query(`UPDATE app_auth.users SET password_hash = $1 WHERE id = $2`, [newHash, userId]);

  return { success: true, message: 'Password updated successfully.' };
};

export const recordQueryHistory = async (
  userId: number,
  entry: { question: string; sql: string; summary: string; rowCount: number }
) => {
  try {
    await ensureAuthTables();
    await query(
      `INSERT INTO app_auth.query_history (user_id, question, sql_query, summary, row_count)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, entry.question, entry.sql, entry.summary, entry.rowCount]
    );
  } catch (error) {
    console.error('Failed to save query history:', error);
  }
};

export const deleteQueryHistoryItem = async (userId: number, historyId: number) => {
  await ensureAuthTables();
  await query(
    `DELETE FROM app_auth.query_history WHERE id = $1 AND user_id = $2`,
    [historyId, userId]
  );
};

export const clearQueryHistory = async (userId: number) => {
  await ensureAuthTables();
  await query(`DELETE FROM app_auth.query_history WHERE user_id = $1`, [userId]);
};
