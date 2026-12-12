import crypto from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export const oauthClient = new OAuth2Client(
  env.GOOGLE_CLIENT_ID,
  env.GOOGLE_CLIENT_SECRET,
  env.GOOGLE_REDIRECT_URI
);

export function generateOAuthState() {
  return crypto.randomBytes(24).toString('hex');
}

export function getGoogleAuthUrl(state) {
  return oauthClient.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    state,
    prompt: 'select_account',
  });
}

export async function exchangeCodeAndUpsertUser(code) {
  const { tokens } = await oauthClient.getToken(code);
  if (!tokens?.id_token) {
    throw new AppError('Missing ID token from Google', 401, 'AUTH_FAILED');
  }

  const ticket = await oauthClient.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new AppError('Invalid Google token payload', 401, 'AUTH_FAILED');
  }

  const user = await User.findOneAndUpdate(
    { googleId: payload.sub },
    {
      $set: {
        email: payload.email,
        name: payload.name || payload.email,
        avatar: payload.picture || '',
      },
      $setOnInsert: {
        googleId: payload.sub,
      },
    },
    { new: true, upsert: true }
  );

  return user;
}

export async function getUserById(userId) {
  return User.findById(userId).select('-__v').lean();
}
