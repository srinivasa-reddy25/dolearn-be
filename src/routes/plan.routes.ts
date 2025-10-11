import { Router } from 'express';
import * as planController from '../controllers/plan.controller';
import { authenticate, optionalAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
    createPlanInputSchema,
    updatePlanInputSchema,
    generatePlanInputSchema,
    getPlansQuerySchema,
    deletePlanInputSchema,
} from '../schemas/plan';
import { z } from 'zod';
import { idParamSchema } from '../schemas/common';

const router = Router();

// Validation schemas
const planParamsSchema = z.object({
    params: idParamSchema,
});

// Routes
router.post('/', authenticate, validate(createPlanInputSchema), planController.createPlan);

router.post(
    '/generate',
    authenticate,
    validate(generatePlanInputSchema),
    planController.generatePlan
);

router.get('/', authenticate, validate(getPlansQuerySchema), planController.getPlans);

router.get('/public', optionalAuth, validate(getPlansQuerySchema), planController.getPublicPlans);

router.get('/:id', authenticate, validate(planParamsSchema), planController.getPlanById);

router.patch(
    '/:id',
    authenticate,
    validate(updatePlanInputSchema),
    planController.updatePlan
);

router.delete('/:id', authenticate, validate(deletePlanInputSchema), planController.deletePlan);

export default router;

