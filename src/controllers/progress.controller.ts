import { Request, Response } from 'express';
import { LearningPath } from '../db/models/LearningPath';
import { HttpResponse } from '../utils/http';
import { asyncHandler } from '../middleware/error';
import { createLogger } from '../config/logger';

const logger = createLogger('progress-controller');

export const updateProgress = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { dayKey, completed, checklist, sectionsDone, timeSpent, notes } = req.body;

    const learningPath = await LearningPath.findOne({
        _id: id,
        userId: req.userId,
    });

    if (!learningPath) {
        return HttpResponse.notFound(res, 'Learning path not found');
    }

    // Get or create day progress
    const dayProgress = learningPath.progress.get(dayKey) || {
        completed: false,
        checklist: [],
        sectionsDone: [],
    };

    // Update progress fields
    if (completed !== undefined) dayProgress.completed = completed;
    if (checklist) dayProgress.checklist = checklist;
    if (sectionsDone) dayProgress.sectionsDone = sectionsDone;
    if (timeSpent !== undefined) {
        dayProgress.timeSpent = (dayProgress.timeSpent || 0) + timeSpent;
    }
    if (notes) dayProgress.notes = notes;
    if (completed) dayProgress.completedAt = new Date().toISOString();

    // Set the updated progress
    learningPath.progress.set(dayKey, dayProgress);

    await learningPath.save();

    logger.info(
        {
            learningPathId: learningPath._id,
            dayKey,
            completed: dayProgress.completed,
        },
        'Progress updated'
    );

    return HttpResponse.success(res, { learningPath });
});

export const getProgress = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const learningPath = await LearningPath.findOne({
        _id: id,
        userId: req.userId,
    });

    if (!learningPath) {
        return HttpResponse.notFound(res, 'Learning path not found');
    }

    // Calculate stats
    const progressArray = Array.from(learningPath.progress.entries());
    const completedDays = progressArray.filter(([_, p]) => p.completed).length;
    const totalTimeSpent = progressArray.reduce((sum, [_, p]) => sum + (p.timeSpent || 0), 0);

    const progressData = {
        learningPathId: learningPath._id,
        title: learningPath.plan.title,
        topic: learningPath.plan.topic,
        status: learningPath.status,
        overallProgress: (learningPath as any).overallProgress || 0,
        currentPosition: (learningPath as any).currentPosition || { week: 1, day: 1, completedDays: 0 },
        totalStudyTime: totalTimeSpent,
        completedDays,
        progress: Object.fromEntries(learningPath.progress),
    };

    return HttpResponse.success(res, { progress: progressData });
});

export const getAllProgress = asyncHandler(async (req: Request, res: Response) => {
    const learningPaths = await LearningPath.find({ userId: req.userId });

    const progressSummary = learningPaths.map((path) => {
        const progressArray = Array.from(path.progress.values());
        const completedDays = progressArray.filter((p) => p.completed).length;

        return {
            learningPathId: path._id,
            title: path.plan.title,
            topic: path.plan.topic,
            difficulty: path.plan.difficulty,
            status: path.status,
            overallProgress: (path as any).overallProgress || 0,
            completedDays,
            totalStudyTime: (path as any).totalStudyTime || 0,
        };
    });

    const stats = {
        totalPaths: learningPaths.length,
        activePaths: learningPaths.filter((p) => p.status === 'Active').length,
        archivedPaths: learningPaths.filter((p) => p.status === 'Archived').length,
        totalStudyMinutes: learningPaths.reduce(
            (sum, p) => sum + ((p as any).totalStudyTime || 0),
            0
        ),
    };

    return HttpResponse.success(res, {
        progress: progressSummary,
        stats,
    });
});

export const resetProgress = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const learningPath = await LearningPath.findOne({
        _id: id,
        userId: req.userId,
    });

    if (!learningPath) {
        return HttpResponse.notFound(res, 'Learning path not found');
    }

    // Clear all progress
    learningPath.progress = new Map();
    learningPath.status = 'Active';

    await learningPath.save();

    logger.info({ learningPathId: learningPath._id }, 'Progress reset');

    return HttpResponse.success(res, { learningPath }, 'Progress reset successfully');
});

export const markDayComplete = asyncHandler(async (req: Request, res: Response) => {
    const { id, dayKey } = req.params;
    const { timeSpent } = req.body;

    const learningPath = await LearningPath.findOne({
        _id: id,
        userId: req.userId,
    });

    if (!learningPath) {
        return HttpResponse.notFound(res, 'Learning path not found');
    }

    (learningPath as any).markDayComplete(dayKey, timeSpent);
    await learningPath.save();

    logger.info({ learningPathId: learningPath._id, dayKey }, 'Day marked as complete');

    return HttpResponse.success(res, { learningPath });
});
