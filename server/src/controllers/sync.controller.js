import * as syncService from '../services/sync.service.js';
import * as sseService from '../services/sse.service.js';

export async function push(req, res, next) {
  try {
    const { deviceId, changes } = req.body;
    const data = await syncService.pushChanges(req.session.userId, deviceId, changes);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function pull(req, res, next) {
  try {
    const { since, limit } = req.query;
    const data = await syncService.pullChanges(req.session.userId, since, limit);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export function events(req, res, next) {
  try {
    sseService.addClient(req.session.userId, req, res);
  } catch (err) {
    next(err);
  }
}
