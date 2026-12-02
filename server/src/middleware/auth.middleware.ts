import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/auth';
import { query } from '../db';
import { ensureAuthTables } from '../db/authSchema';

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  bio: string;
  role: string;
  created_at: string;
  last_login_at: string;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

const extractBearerToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim() || null;
};

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired session token' });
    }

    await ensureAuthTables();
    const result = await query(
      `SELECT id, name, email, bio, role, created_at, last_login_at
       FROM app_auth.users
       WHERE id = $1`,
      [payload.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'User account no longer exists' });
    }

    req.user = result.rows[0];
    next();
  } catch (error: any) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ error: 'Authentication check failed', details: error.message });
  }
};

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  try {
    const token = extractBearerToken(req);
    if (!token) return next();

    const payload = verifyToken(token);
    if (!payload) return next();

    await ensureAuthTables();
    const result = await query(
      `SELECT id, name, email, bio, role, created_at, last_login_at
       FROM app_auth.users
       WHERE id = $1`,
      [payload.userId]
    );

    if (result.rows.length > 0) {
      req.user = result.rows[0];
    }
  } catch (error) {
    console.warn('Optional auth lookup skipped:', error);
  }
  next();
};
