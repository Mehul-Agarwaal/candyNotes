import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import {
  exchangeCodeAndUpsertUser,
  generateOAuthState,
  getGoogleAuthUrl,
  getUserById,
} from '../services/auth.service.js';

export function startGoogleAuth(req, res) {
  const state = generateOAuthState();
  req.session.oauthState = state;
  const url = getGoogleAuthUrl(state);
  res.redirect(url);
}

export async function handleGoogleCallback(req, res, next) {
  try {
    const { code, state } = req.query;
    const expectedState = req.session?.oauthState;

    if (!code || !state || !expectedState || state !== expectedState) {
      throw new AppError('Invalid OAuth state or missing code', 400, 'INVALID_OAUTH_STATE');
    }

    delete req.session.oauthState;

    const user = await exchangeCodeAndUpsertUser(String(code));

    await new Promise((resolve, reject) => {
      req.session.regenerate((err) => {
        if (err) return reject(err);
        req.session.userId = user._id.toString();
        return resolve();
      });
    });

    const redirectTarget = env.NODE_ENV === 'production' ? '/' : env.PUBLIC_BASE_URL;
    res.redirect(redirectTarget);
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await getUserById(req.session.userId);
    if (!user) {
      throw new AppError('User not found', 401, 'UNAUTHORIZED');
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export function logout(req, res, next) {
  req.session.destroy((err) => {
    if (err) {
      return next(new AppError('Failed to destroy session', 500, 'LOGOUT_FAILED'));
    }
    res.clearCookie('connect.sid');
    return res.json({ ok: true });
  });
}
