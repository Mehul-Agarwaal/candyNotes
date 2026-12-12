import { AppError } from '../utils/AppError.js';

export function requireAuth(req, _res, next) {
  if (!req.session || !req.session.userId) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }
  return next();
}
