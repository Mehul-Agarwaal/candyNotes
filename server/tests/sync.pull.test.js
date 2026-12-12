import crypto from 'node:crypto';
import { setupTestDB, teardownTestDB, createAuthenticatedAgent } from './testHelpers.js';

let app;

beforeAll(async () => {
  app = await setupTestDB();
}, 60000);

afterAll(async () => {
  await teardownTestDB();
});

describe('Sync pull', () => {
  test('returns only seq > since, includes tombstones, paginates with hasMore, and isolates users', async () => {
    const agent1 = await createAuthenticatedAgent(app, 'pull-user-1', 'pull1@candy.dev');
    const agent2 = await createAuthenticatedAgent(app, 'pull-user-2', 'pull2@candy.dev');
    const deviceId = crypto.randomUUID();

    const note1 = crypto.randomUUID();
    const note2 = crypto.randomUUID();
    const note3 = crypto.randomUUID();

    // Push 3 creates for user 1
    const push1 = await agent1
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send({
        deviceId,
        changes: [
          { changeId: crypto.randomUUID(), noteId: note1, type: 'upsert', baseVersion: 0, fields: { title: 'N1' } },
          { changeId: crypto.randomUUID(), noteId: note2, type: 'upsert', baseVersion: 0, fields: { title: 'N2' } },
          { changeId: crypto.randomUUID(), noteId: note3, type: 'upsert', baseVersion: 0, fields: { title: 'N3' } },
        ],
      });
    expect(push1.body.cursor).toBe(3);

    // Delete note2 -> seq 4, tombstone
    await agent1
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send({
        deviceId,
        changes: [{ changeId: crypto.randomUUID(), noteId: note2, type: 'delete', baseVersion: 1 }],
      });

    // Pull page 1 (since=0, limit=2) -> should return note1 (seq 1), note3 (seq 3), hasMore=true
    const page1 = await agent1.get('/api/sync/pull').query({ since: 0, limit: 2 });
    expect(page1.status).toBe(200);
    expect(page1.body.hasMore).toBe(true);
    expect(page1.body.notes).toHaveLength(2);
    expect(page1.body.notes[0].seq).toBeLessThan(page1.body.notes[1].seq);

    // Pull page 2 (since=page1.body.cursor, limit=2) -> should include tombstone note2 (seq 4)
    const page2 = await agent1.get('/api/sync/pull').query({ since: page1.body.cursor, limit: 2 });
    expect(page2.status).toBe(200);
    expect(page2.body.hasMore).toBe(false);
    expect(page2.body.notes).toHaveLength(1);
    expect(page2.body.notes[0].noteId).toBe(note2);
    expect(page2.body.notes[0].deleted).toBe(true);

    // User 2 cannot see User 1's notes
    const user2Pull = await agent2.get('/api/sync/pull').query({ since: 0, limit: 200 });
    expect(user2Pull.status).toBe(200);
    expect(user2Pull.body.notes).toHaveLength(0);
  });
});
