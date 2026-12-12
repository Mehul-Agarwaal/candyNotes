import crypto from 'node:crypto';
import { setupTestDB, teardownTestDB, createAuthenticatedAgent } from './testHelpers.js';

let app;

beforeAll(async () => {
  app = await setupTestDB();
}, 60000);

afterAll(async () => {
  await teardownTestDB();
});

describe('Sync idempotency', () => {
  test('pushing the same changeId twice applies once and returns duplicate', async () => {
    const agent = await createAuthenticatedAgent(app, 'idem-user-1', 'idem1@candy.dev');
    const deviceId = crypto.randomUUID();
    const noteId = crypto.randomUUID();
    const changeId = crypto.randomUUID();

    const payload = {
      deviceId,
      changes: [
        {
          changeId,
          noteId,
          type: 'upsert',
          baseVersion: 0,
          fields: { title: 'Once', content: 'Only once' },
        },
      ],
    };

    const first = await agent
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send(payload);
    expect(first.status).toBe(200);
    expect(first.body.results[0].status).toBe('applied');
    expect(first.body.results[0].note.version).toBe(1);

    const second = await agent
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send(payload);
    expect(second.status).toBe(200);
    expect(second.body.results[0].status).toBe('duplicate');
    expect(second.body.results[0].note.version).toBe(1);
  });
});
