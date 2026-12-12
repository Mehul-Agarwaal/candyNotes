import { Router } from 'express';
import {
  getMe,
  handleGoogleCallback,
  logout,
  startGoogleAuth,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.get('/google', authLimiter, startGoogleAuth);
router.get('/google/callback', authLimiter, handleGoogleCallback);
router.get('/me', requireAuth, getMe);
router.post('/logout', logout);

export default router;
