import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication requests, please try again later.',
    },
  },
});

export const syncLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.session?.userId || ipKeyGenerator(req.ip),
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many sync requests, please try again later.',
    },
  },
});
