import { AppError } from '../utils/AppError.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function csrfGuard(req, _res, next) {
  if (!MUTATING_METHODS.has(req.method)) {
    return next();
  }

  if (req.get('X-Requested-With') !== 'candy-notes') {
    return next(new AppError('Missing or invalid CSRF header', 403, 'CSRF_ERROR'));
  }

  return next();
}
