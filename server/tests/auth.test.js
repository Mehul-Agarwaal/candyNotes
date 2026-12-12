import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-secret';
process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';

const { oauthClient } = await import('../src/services/auth.service.js');
const { createApp } = await import('../src/app.js');

let mongoServer;
let app;

beforeAll(async () => {
  try {
    mongoServer = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
    await mongoose.connect(mongoServer.getUri());
  } catch {
    await mongoose.connect('mongodb://localhost:27017/candy-notes-test');
    await mongoose.connection.dropDatabase();
  }
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Auth routes', () => {
  test('GET /api/auth/me returns 401 without a session', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  test('POST /api/auth/logout without CSRF header returns 403', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_ERROR');
  });

  test('Google OAuth flow sets session, /api/auth/me returns user, and logout clears session', async () => {
    jest.spyOn(oauthClient, 'getToken').mockResolvedValue({
      tokens: { id_token: 'mock-id-token' },
    });
    jest.spyOn(oauthClient, 'verifyIdToken').mockResolvedValue({
      getPayload: () => ({
        sub: 'google-123',
        email: 'sweet@candy.dev',
        name: 'Candy Tester',
        picture: 'https://example.com/avatar.png',
      }),
    });

    const agent = request.agent(app);

    // 1. Start OAuth to get state in session
    const startRes = await agent.get('/api/auth/google');
    expect(startRes.status).toBe(302);
    const redirectUrl = new URL(startRes.headers.location);
    const state = redirectUrl.searchParams.get('state');
    expect(state).toBeTruthy();

    // 2. Callback with code and matching state
    const cbRes = await agent.get('/api/auth/google/callback').query({
      code: 'mock-auth-code',
      state,
    });
    expect(cbRes.status).toBe(302);

    // 3. /api/auth/me now returns the user
    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('sweet@candy.dev');
    expect(meRes.body.user.googleId).toBe('google-123');

    // 4. Logout clears the session
    const logoutRes = await agent
      .post('/api/auth/logout')
      .set('X-Requested-With', 'candy-notes');
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.ok).toBe(true);

    // 5. /api/auth/me returns 401 again
    const meAfterLogout = await agent.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(401);
  });
});
