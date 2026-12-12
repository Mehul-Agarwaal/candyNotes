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

export async function setupTestDB() {
  try {
    mongoServer = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
    await mongoose.connect(mongoServer.getUri());
  } catch {
    await mongoose.connect('mongodb://localhost:27017/candy-notes-test');
    await mongoose.connection.dropDatabase();
  }
  return createApp();
}

export async function teardownTestDB() {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
}

export async function createAuthenticatedAgent(app, googleSub = 'user-1', email = 'u1@candy.dev') {
  jest.spyOn(oauthClient, 'getToken').mockResolvedValue({
    tokens: { id_token: 'mock-id-token' },
  });
  jest.spyOn(oauthClient, 'verifyIdToken').mockResolvedValue({
    getPayload: () => ({
      sub: googleSub,
      email,
      name: `User ${googleSub}`,
      picture: '',
    }),
  });

  const agent = request.agent(app);
  const startRes = await agent.get('/api/auth/google');
  const state = new URL(startRes.headers.location).searchParams.get('state');
  await agent.get('/api/auth/google/callback').query({ code: 'code', state });
  return agent;
}
