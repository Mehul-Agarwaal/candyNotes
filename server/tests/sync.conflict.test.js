import crypto from 'node:crypto';
import { setupTestDB, teardownTestDB, createAuthenticatedAgent } from './testHelpers.js';

let app;

beforeAll(async () => {
  app = await setupTestDB();
}, 60000);

afterAll(async () => {
  await teardownTestDB();
});

describe('Sync conflicts & concurrency', () => {
  test('stale baseVersion returns conflict and does not modify the note', async () => {
    const agent = await createAuthenticatedAgent(app, 'conf-user-1', 'conf1@candy.dev');
    const deviceId = crypto.randomUUID();
    const noteId = crypto.randomUUID();

    await agent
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
            fields: { title: 'V1', content: 'Initial' },
          },
        ],
      });

    // Update to V2
    await agent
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
            fields: { title: 'V2', content: 'Updated' },
          },
        ],
      });

    // Stale push with baseVersion 1
    const staleRes = await agent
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
            fields: { title: 'Stale', content: 'Should not apply' },
          },
        ],
      });

    expect(staleRes.status).toBe(200);
    expect(staleRes.body.results[0].status).toBe('conflict');
    expect(staleRes.body.results[0].serverNote.title).toBe('V2');
    expect(staleRes.body.results[0].serverNote.version).toBe(2);
  });

  test('edit after remote delete returns conflict; delete with stale version returns conflict', async () => {
    const agent = await createAuthenticatedAgent(app, 'conf-user-2', 'conf2@candy.dev');
    const deviceId = crypto.randomUUID();
    const noteId = crypto.randomUUID();

    await agent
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
            fields: { title: 'To Delete', content: 'Body' },
          },
        ],
      });

    // Remote delete at baseVersion 1 -> becomes version 2, deleted: true
    await agent
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send({
        deviceId,
        changes: [
          {
            changeId: crypto.randomUUID(),
            noteId,
            type: 'delete',
            baseVersion: 1,
          },
        ],
      });

    // Edit with stale baseVersion 1
    const editRes = await agent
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
            fields: { title: 'Edited after delete', content: 'Body' },
          },
        ],
      });

    expect(editRes.body.results[0].status).toBe('conflict');
    expect(editRes.body.results[0].serverNote.deleted).toBe(true);

    // Delete with stale baseVersion 1
    const delRes = await agent
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send({
        deviceId,
        changes: [
          {
            changeId: crypto.randomUUID(),
            noteId,
            type: 'delete',
            baseVersion: 1,
          },
        ],
      });

    expect(delRes.body.results[0].status).toBe('conflict');
  });

  test('two simultaneous pushes with same baseVersion: exactly one is applied', async () => {
    const agent = await createAuthenticatedAgent(app, 'conf-user-3', 'conf3@candy.dev');
    const deviceA = crypto.randomUUID();
    const deviceB = crypto.randomUUID();
    const noteId = crypto.randomUUID();

    await agent
      .post('/api/sync/push')
      .set('X-Requested-With', 'candy-notes')
      .send({
        deviceId: deviceA,
        changes: [
          {
            changeId: crypto.randomUUID(),
            noteId,
            type: 'upsert',
            baseVersion: 0,
            fields: { title: 'Base', content: 'Base' },
          },
        ],
      });

    const [resA, resB] = await Promise.all([
      agent
        .post('/api/sync/push')
        .set('X-Requested-With', 'candy-notes')
        .send({
          deviceId: deviceA,
          changes: [
            {
              changeId: crypto.randomUUID(),
              noteId,
              type: 'upsert',
              baseVersion: 1,
              fields: { title: 'From A', content: 'A' },
            },
          ],
        }),
      agent
        .post('/api/sync/push')
        .set('X-Requested-With', 'candy-notes')
        .send({
          deviceId: deviceB,
          changes: [
            {
              changeId: crypto.randomUUID(),
              noteId,
              type: 'upsert',
              baseVersion: 1,
              fields: { title: 'From B', content: 'B' },
            },
          ],
        }),
    ]);

    const statuses = [resA.body.results[0].status, resB.body.results[0].status].sort();
    expect(statuses).toEqual(['applied', 'conflict']);
  });
});
