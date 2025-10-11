import { Router } from 'express';
import * as learningPathController from '../controllers/learningPath';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
    generateRoadmapSchema,
} from '../validators/learningPath';

const router = Router();

/**
 * Route 1: Generate Roadmap
 * POST /api/learning-paths/generate
 * 
 * Generates a personalized learning roadmap based on:
 * - field, currentSkillLevel, currentLevel, learningDepth
 * - language, totalWeeks, hoursPerDay, daysPerWeek
 * - resourcePreferences, startDate, timezone, goals
 */
router.post(
    '/generate',
    authenticate,
    validate(generateRoadmapSchema),
    learningPathController.generateRoadmap
);

export default router;
