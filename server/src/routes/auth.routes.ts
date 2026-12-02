import { Router, Response } from 'express';
import {
  signupUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  changeUserPassword,
  deleteQueryHistoryItem,
  clearQueryHistory,
  AuthError,
} from '../services/auth.service';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';

const router = Router();

const handleAuthError = (res: Response, error: any, fallbackMessage: string) => {
  if (error instanceof AuthError) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(fallbackMessage, error);
  return res.status(500).json({ error: fallbackMessage, details: error?.message });
};

router.post('/signup', async (req, res) => {
  const { name, password, email } = req.body || {};

  if (!name || !password) {
    return res.status(400).json({ error: 'Name and password are required.' });
  }

  try {
    const result = await signupUser(String(name), String(password), email ? String(email) : undefined);
    return res.status(201).json(result);
  } catch (error) {
    return handleAuthError(res, error, 'Failed to create account.');
  }
});

router.post('/login', async (req, res) => {
  const { name, password } = req.body || {};

  if (!name || !password) {
    return res.status(400).json({ error: 'Name and password are required.' });
  }

  try {
    const result = await loginUser(String(name), String(password));
    return res.json(result);
  } catch (error) {
    return handleAuthError(res, error, 'Failed to log in.');
  }
});

router.get('/me', requireAuth, (req: AuthRequest, res: Response) => {
  return res.json({ user: req.user });
});

router.get('/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await getUserProfile(req.user!.id);
    return res.json(profile);
  } catch (error) {
    return handleAuthError(res, error, 'Failed to load user profile.');
  }
});

router.put('/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  const { name, email, bio, role } = req.body || {};

  try {
    const updated = await updateUserProfile(req.user!.id, {
      name: name !== undefined ? String(name) : undefined,
      email: email !== undefined ? String(email) : undefined,
      bio: bio !== undefined ? String(bio) : undefined,
      role: role !== undefined ? String(role) : undefined,
    });
    return res.json(updated);
  } catch (error) {
    return handleAuthError(res, error, 'Failed to update profile.');
  }
});

router.put('/password', requireAuth, async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body || {};

  try {
    const result = await changeUserPassword(
      req.user!.id,
      String(currentPassword || ''),
      String(newPassword || '')
    );
    return res.json(result);
  } catch (error) {
    return handleAuthError(res, error, 'Failed to change password.');
  }
});

router.delete('/history/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const historyId = Number(req.params.id);
  if (!Number.isInteger(historyId) || historyId <= 0) {
    return res.status(400).json({ error: 'Invalid history ID.' });
  }

  try {
    await deleteQueryHistoryItem(req.user!.id, historyId);
    return res.json({ success: true });
  } catch (error) {
    return handleAuthError(res, error, 'Failed to delete query history item.');
  }
});

router.delete('/history', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await clearQueryHistory(req.user!.id);
    return res.json({ success: true });
  } catch (error) {
    return handleAuthError(res, error, 'Failed to clear query history.');
  }
});

export default router;
