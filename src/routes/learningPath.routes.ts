import { Router } from 'express';
import * as learningPathController from '../controllers/learningPath';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
    generateRoadmapSchema,
} from '../validators/learningPath';

const router = Router();

/**
 * Route 1: Get All Learning Paths
 * GET /api/learning-paths
 * 
 * Returns all learning paths created by the user with essential info
 */
router.get(
    '/',
    authenticate,
    learningPathController.getAllLearningPaths
);

/**
 * Route 2: Generate Roadmap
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

/**
 * Route 3: Get All Days in Serial Order
 * GET /api/learning-paths/:pathId/days
 * 
 * Returns all days from day 1 to last day across all weeks
 * Only includes: title, description, and status
 */
router.get(
    '/:pathId/days',
    authenticate,
    learningPathController.getAllDays
);

/**
 * Route 4: Get Detailed Day
 * GET /api/learning-paths/:pathId/days/:weekNumber/:dayNumber
 * 
 * Returns complete day object including mainContent, assessment, quiz
 */
router.get(
    '/:pathId/days/:weekNumber/:dayNumber',
    authenticate,
    learningPathController.getDetailedDay
);

/**
 * Route 5: Get Learning Path Overview
 * GET /api/learning-paths/:pathId/overview
 * 
 * Returns overview with all weeks (title, description) without day details
 */
router.get(
    '/:pathId/overview',
    authenticate,
    learningPathController.getOverview
);

export default router;
