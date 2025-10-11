import { Router } from 'express';
import * as progressController from '../controllers/progress.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { updateProgressInputSchema, getProgressInputSchema } from '../schemas/plan';
import { z } from 'zod';
import { idParamSchema } from '../schemas/common';

const router = Router();

// Validation schemas
const progressParamsSchema = z.object({
    params: idParamSchema,
});

// Routes
router.get('/', authenticate, progressController.getAllProgress);

router.get('/:id', authenticate, validate(getProgressInputSchema), progressController.getProgress);

router.post(
    '/:id',
    authenticate,
    validate(updateProgressInputSchema),
    progressController.updateProgress
);

router.delete(
    '/:id/reset',
    authenticate,
    validate(progressParamsSchema),
    progressController.resetProgress
);

export default router;

