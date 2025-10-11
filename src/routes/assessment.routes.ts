import { Router } from 'express';
import * as assessmentController from '../controllers/assessment.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
    assessmentSubmitInputSchema,
    gradeAssessmentInputSchema,
    generateFeedbackInputSchema,
    getAssessmentsQuerySchema,
    getAssessmentByIdInputSchema,
    getAssessmentStatsInputSchema,
} from '../schemas/assessment';

const router = Router();

// Routes
router.post(
    '/',
    authenticate,
    validate(assessmentSubmitInputSchema),
    assessmentController.submitAssessment
);

router.get('/', authenticate, validate(getAssessmentsQuerySchema), assessmentController.getAssessments);

router.get(
    '/:id',
    authenticate,
    validate(getAssessmentByIdInputSchema),
    assessmentController.getAssessmentById
);

router.post(
    '/:id/grade',
    authenticate,
    authorize('admin'),
    validate(gradeAssessmentInputSchema),
    assessmentController.gradeAssessment
);

router.post(
    '/:id/feedback',
    authenticate,
    validate(generateFeedbackInputSchema),
    assessmentController.generateFeedback
);

router.get(
    '/stats/:planId',
    authenticate,
    validate(getAssessmentStatsInputSchema),
    assessmentController.getAssessmentStats
);

export default router;

