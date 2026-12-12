import { v4 as uuidv4 } from 'uuid';
import { db } from './db.js';

export async function getMeta(key, defaultValue = null) {
  const row = await db.meta.get(key);
  return row ? row.value : defaultValue;
}

export async function setMeta(key, value) {
  await db.meta.put({ key, value });
}

export async function getDeviceId() {
  let deviceId = await getMeta('deviceId');
  if (!deviceId) {
    deviceId = uuidv4();
    await setMeta('deviceId', deviceId);
  }
  return deviceId;
}

export async function getCursor() {
  return getMeta('cursor', 0);
}

export async function setCursor(cursor) {
  return setMeta('cursor', cursor);
}

export async function getOwnerUserId() {
  return getMeta('ownerUserId', null);
}

export async function setOwnerUserId(userId) {
  return setMeta('ownerUserId', userId);
}

export async function getMode() {
  return getMeta('mode', 'guest');
}

export async function setMode(mode) {
  return setMeta('mode', mode);
}

export async function getOutboxEntries() {
  return db.outbox.orderBy('createdAt').toArray();
}

export async function getOutboxCount() {
  return db.outbox.count();
}

export async function deleteOutboxEntry(changeId) {
  return db.outbox.delete(changeId);
}
