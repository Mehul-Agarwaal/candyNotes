import { AppError } from '../utils/AppError.js';

const MAX_STREAMS_PER_USER = 5;
const HEARTBEAT_MS = 20000;

// In-memory map of userId -> Set<res>
const clients = new Map();

export function addClient(userId, req, res) {
  const key = String(userId);
  let set = clients.get(key);
  if (!set) {
    set = new Set();
    clients.set(key, set);
  }

  if (set.size >= MAX_STREAMS_PER_USER) {
    throw new AppError('Too many concurrent event streams', 429, 'TOO_MANY_STREAMS');
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(': connected\n\n');
  set.add(res);

  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, HEARTBEAT_MS);

  req.on('close', () => {
    clearInterval(heartbeat);
    set.delete(res);
    if (set.size === 0) {
      clients.delete(key);
    }
  });
}

export function notify(userId, payload) {
  const set = clients.get(String(userId));
  if (!set || set.size === 0) return;

  const data = `event: changed\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of set) {
    res.write(data);
  }
}

export function closeAll() {
  for (const set of clients.values()) {
    for (const res of set) {
      res.end();
    }
  }
  clients.clear();
}
