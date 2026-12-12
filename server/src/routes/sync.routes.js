import { Router } from 'express';
import { events, pull, push } from '../controllers/sync.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { syncLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { pullSchema, pushSchema } from '../validators/sync.schemas.js';

const router = Router();

router.use(requireAuth, syncLimiter);

router.post('/push', validate(pushSchema), push);
router.get('/pull', validate(pullSchema), pull);
router.get('/events', events);

export default router;
