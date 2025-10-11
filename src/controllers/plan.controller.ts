import { Request, Response } from 'express';
import { LearningPath } from '../db/models/LearningPath';
import { HttpResponse } from '../utils/http';
import { asyncHandler } from '../middleware/error';
import { createLogger } from '../config/logger';
import { generateLearningPath, GenerateLearningPathError, generateMockLearningPath } from '../services/ai/agent';
import { redactPlanSensitiveInfo } from '../utils/security';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

const logger = createLogger('plan-controller');

/**
 * Generate a new learning path using AI
 */
export const generatePlan = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body;
  const userId = req.userId!;

  logger.info({ userId, topic: input.topic }, 'Generating learning path');

  try {
    // Use mock for testing if no OpenAI key is configured
    const useMock = !process.env.OPENAI_API_KEY;

    if (useMock) {
      logger.warn('OPENAI_API_KEY not configured, using mock generator');
    }

    // Generate learning path using AI or mock
    const generatedPlan = useMock
      ? generateMockLearningPath(input)
      : await generateLearningPath(input);

    // Post-process: Add date fields to the plan structure
    const processedPlan = postProcessDates(generatedPlan, {
      startDate: input.startDate,
      timezone: input.timezone || 'UTC',
      daysPerWeek: input.daysPerWeek,
    });

    // Create and save learning path
    const learningPath = await LearningPath.create({
      userId,
      plan: processedPlan,
      status: 'Active',
      progress: new Map(),
    });

    logger.info(
      { userId, learningPathId: learningPath._id, topic: input.topic },
      'Learning path created successfully'
    );

    return HttpResponse.created(res, {
      _id: learningPath._id,
      plan: learningPath.plan,
      status: learningPath.status,
      createdAt: learningPath.createdAt,
    });
  } catch (error) {
    // Check if it's a GenerateLearningPathError
    if (error && typeof error === 'object' && 'correlationId' in error) {
      const aiError = error as GenerateLearningPathError;
      logger.error({ ...aiError, userId }, 'AI service failed to generate learning path');

      return HttpResponse.custom(res, 502, {
        success: false,
        message: aiError.message,
        correlationId: aiError.correlationId,
        error: aiError.error,
      });
    }

    // Re-throw for generic error handler
    throw error;
  }
});

/**
 * Post-process the generated plan to add computed dates
 */
function postProcessDates(
  plan: any,
  options: { startDate?: string; timezone: string; daysPerWeek: number }
): any {
  const startDate = options.startDate
    ? dayjs(options.startDate).tz(options.timezone)
    : dayjs().tz(options.timezone);

  let currentDate = startDate;
  let monthNumber = 1;
  let weekInMonth = 1;

  for (const week of plan.weeks) {
    // Add month tracking (approximately 4 weeks per month)
    if (week.weekNumber % 4 === 1 && week.weekNumber > 1) {
      monthNumber++;
      weekInMonth = 1;
    }

    week.startDate = currentDate.format('YYYY-MM-DD');
    week.month = monthNumber;
    week.weekInMonth = weekInMonth;

    for (const day of week.days) {
      day.date = currentDate.format('YYYY-MM-DD');
      day.month = monthNumber;
      day.week = week.weekNumber;
      day.weekInMonth = weekInMonth;
      day.dayKey = `week-${week.weekNumber}-day-${day.dayNumber}`;

      // Move to next study day
      currentDate = currentDate.add(1, 'day');

      // Skip non-study days if not studying all week
      if (options.daysPerWeek < 7) {
        const dayOfWeek = currentDate.day();
        // Skip weekend if studying 5 days/week
        if (options.daysPerWeek === 5 && (dayOfWeek === 0 || dayOfWeek === 6)) {
          currentDate = currentDate.add(dayOfWeek === 6 ? 2 : 1, 'day');
        }
      }
    }

    week.endDate = currentDate.subtract(1, 'day').format('YYYY-MM-DD');
    weekInMonth++;
  }

  // Add overall dates to plan
  plan.startDate = startDate.format('YYYY-MM-DD');
  plan.endDate = currentDate.subtract(1, 'day').format('YYYY-MM-DD');
  plan.generatedAt = new Date().toISOString();

  return plan;
}

/**
 * Create a learning path manually
 */
export const createPlan = asyncHandler(async (req: Request, res: Response) => {
  const { plan, status } = req.body;
  const userId = req.userId!;

  const learningPath = await LearningPath.create({
    userId,
    plan,
    status: status || 'Active',
    progress: new Map(),
  });

  logger.info({ userId, learningPathId: learningPath._id }, 'Learning path created manually');

  return HttpResponse.created(res, { learningPath });
});

/**
 * Get all learning paths for the authenticated user
 */
export const getPlans = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { page = '1', limit = '10', status, topic, difficulty, sort = 'createdAt', order = 'desc' } = req.query;

  const pageNum = parseInt(page as string, 10);
  const limitNum = parseInt(limit as string, 10);
  const skip = (pageNum - 1) * limitNum;

  const filter: any = { userId };
  if (status) filter.status = status;
  if (topic) filter['plan.topic'] = new RegExp(topic as string, 'i');
  if (difficulty) filter['plan.difficulty'] = difficulty;

  const sortOrder = order === 'asc' ? 1 : -1;
  const sortField = sort as string;

  const [learningPaths, total] = await Promise.all([
    LearningPath.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    LearningPath.countDocuments(filter),
  ]);

  // Redact MCQ answers and test cases from plans
  const redactedPaths = learningPaths.map(path => ({
    ...path,
    plan: redactPlanSensitiveInfo(path.plan),
  }));

  return HttpResponse.success(res, {
    learningPaths: redactedPaths,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

/**
 * Get public learning paths (for discovery)
 */
export const getPublicPlans = asyncHandler(async (req: Request, res: Response) => {
  const { page = '1', limit = '10', topic, difficulty } = req.query;

  const pageNum = parseInt(page as string, 10);
  const limitNum = parseInt(limit as string, 10);
  const skip = (pageNum - 1) * limitNum;

  const filter: any = { status: 'Active' };
  if (topic) filter['plan.topic'] = new RegExp(topic as string, 'i');
  if (difficulty) filter['plan.difficulty'] = difficulty;

  const [learningPaths, total] = await Promise.all([
    LearningPath.find(filter)
      .select('plan.title plan.description plan.topic plan.difficulty plan.totalDurationWeeks createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    LearningPath.countDocuments(filter),
  ]);

  // Redact sensitive information from public plans
  const redactedPaths = learningPaths.map(path => ({
    ...path,
    plan: path.plan ? redactPlanSensitiveInfo(path.plan) : path.plan,
  }));

  return HttpResponse.success(res, {
    learningPaths: redactedPaths,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

/**
 * Get a single learning path by ID
 */
export const getPlanById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.userId!;

  const learningPath = await LearningPath.findOne({ _id: id, userId }).lean();

  if (!learningPath) {
    return HttpResponse.notFound(res, 'Learning path not found');
  }

  // Redact MCQ answers and test cases
  const redactedPath = {
    ...learningPath,
    plan: redactPlanSensitiveInfo(learningPath.plan),
  };

  return HttpResponse.success(res, { learningPath: redactedPath });
});

/**
 * Update a learning path
 */
export const updatePlan = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { plan, status } = req.body;
  const userId = req.userId!;

  const learningPath = await LearningPath.findOne({ _id: id, userId });

  if (!learningPath) {
    return HttpResponse.notFound(res, 'Learning path not found');
  }

  if (plan) learningPath.plan = { ...learningPath.plan, ...plan };
  if (status) learningPath.status = status;

  await learningPath.save();

  logger.info({ userId, learningPathId: id }, 'Learning path updated');

  return HttpResponse.success(res, { learningPath });
});

/**
 * Delete a learning path
 */
export const deletePlan = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.userId!;

  const learningPath = await LearningPath.findOneAndDelete({ _id: id, userId });

  if (!learningPath) {
    return HttpResponse.notFound(res, 'Learning path not found');
  }

  logger.info({ userId, learningPathId: id }, 'Learning path deleted');

  return HttpResponse.success(res, { message: 'Learning path deleted successfully' });
});
