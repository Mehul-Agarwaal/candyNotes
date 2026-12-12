import { getDeviceId } from '../db/outboxRepo.js';
import { syncOnce } from './syncEngine.js';

let eventSource = null;

export function startSseClient() {
  if (eventSource || typeof EventSource === 'undefined') return;

  eventSource = new EventSource('/api/sync/events', { withCredentials: true });

  eventSource.addEventListener('changed', async (event) => {
    try {
      const payload = JSON.parse(event.data);
      const myDeviceId = await getDeviceId();
      if (payload.originDeviceId && payload.originDeviceId === myDeviceId) {
        return;
      }
      syncOnce();
    } catch {
      syncOnce();
    }
  });
}

export function stopSseClient() {
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
}
