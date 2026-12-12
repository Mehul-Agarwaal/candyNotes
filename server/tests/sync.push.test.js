import crypto from 'node:crypto';
import request from 'supertest';
import { setupTestDB, teardownTestDB, createAuthenticatedAgent } from './testHelpers.js';

let app;

beforeAll(async () => {
  app = await setupTestDB();
}, 60000);

afterAll(async () => {
  await teardownTestDB();
});

describe('Sync push', () => {
  test('requireAuth blocks unauthenticated push', async () => {
    const res = await request(app)
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send({ deviceId: crypto.randomUUID(), changes: [] });
    expect(res.status).toBe(401);
  });

  test('creates a note (version 1) and updates it (version 2)', async () => {
    const agent = await createAuthenticatedAgent(app, 'push-user-1', 'push1@candy.dev');
    const deviceId = crypto.randomUUID();
    const noteId = crypto.randomUUID();

    const createRes = await agent
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send({
        deviceId,
        changes: [
          {
            changeId: crypto.randomUUID(),
            noteId,
            type: 'upsert',
            baseVersion: 0,
            fields: { title: 'Hello', content: 'World', color: 'mint', pinned: true },
          },
        ],
      });

    expect(createRes.status).toBe(200);
    expect(createRes.body.results[0].status).toBe('applied');
    expect(createRes.body.results[0].note.version).toBe(1);
    expect(createRes.body.results[0].note.color).toBe('mint');

    const updateRes = await agent
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send({
        deviceId,
        changes: [
          {
            changeId: crypto.randomUUID(),
            noteId,
            type: 'upsert',
            baseVersion: 1,
            fields: { title: 'Updated', content: 'World 2', color: 'strawberry', pinned: false },
          },
        ],
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.results[0].status).toBe('applied');
    expect(updateRes.body.results[0].note.version).toBe(2);
    expect(updateRes.body.results[0].note.title).toBe('Updated');
  });

  test('returns 400 on validation failure', async () => {
    const agent = await createAuthenticatedAgent(app, 'push-user-2', 'push2@candy.dev');
    const res = await agent
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send({ deviceId: 'not-a-uuid', changes: [] });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('returns 413 on oversize body (>1MB)', async () => {
    const agent = await createAuthenticatedAgent(app, 'push-user-3', 'push3@candy.dev');
    const huge = 'a'.repeat(1024 * 1024 + 100);
    const res = await agent
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send({ deviceId: crypto.randomUUID(), huge });

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
