import { Request, Response } from 'express';
import { HttpResponse } from '../../utils/http';
import { LearningPath } from '../../db/models/LearningPath';
import mongoose from 'mongoose';

/**
 * Get Learning Path Overview
 * GET /api/learning-paths/:pathId/overview
 * 
 * Returns overview with all weeks including:
 * - Week number, title, and description
 * - Number of days in each week
 * - Path level information (title, description, goals, skills)
 * - Schedule and progress information
 */
export const getOverview = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        const { pathId } = req.params;

        if (!userId) {
            return HttpResponse.unauthorized(res, 'User not authenticated');
        }

        // Validate pathId format
        if (!mongoose.Types.ObjectId.isValid(pathId)) {
            return HttpResponse.badRequest(res, 'Invalid learning path ID');
        }

        // Find the learning path and verify ownership
        const learningPath = await LearningPath.findOne({
            _id: pathId,
            userId: userId
        });

        if (!learningPath) {
            return HttpResponse.notFound(res, 'Learning path not found');
        }

        // Transform weeks data - only include title, description, and day count
        const weeks = learningPath.plan.map((week) => ({
            number: week.number,
            title: week.title,
            description: week.description || '',
            numberOfDays: week.daysPlan.length,
            daysCompleted: week.daysPlan.filter(d => d.status === 'completed').length
        }));

        // Calculate total days across all weeks
        const totalDays = learningPath.plan.reduce((sum, week) => sum + week.daysPlan.length, 0);
        const completedDays = learningPath.plan.reduce(
            (sum, week) => sum + week.daysPlan.filter(d => d.status === 'completed').length,
            0
        );

        return HttpResponse.success(res, {
            pathId: learningPath._id,
            title: learningPath.title,
            description: learningPath.description,
            goals: learningPath.goals,
            skills: learningPath.skills,
            schedule: {
                totalWeeks: learningPath.schedule.totalWeeks,
                daysPerWeek: learningPath.schedule.daysPerWeek,
                hoursPerDay: learningPath.schedule.hoursPerDay,
                startDate: learningPath.schedule.startDate,
                timezone: learningPath.schedule.timezone
            },
            progress: {
                completionPercent: learningPath.progress?.completionPercent || 0,
                lastActivityId: learningPath.progress?.lastActivityId,
                totalDays,
                completedDays
            },
            weeks,
            createdAt: learningPath.createdAt,
            updatedAt: learningPath.updatedAt
        }, 'Overview retrieved successfully');

    } catch (error: any) {
        console.error('Error getting overview:', error);
        return HttpResponse.serverError(res, 'Failed to retrieve overview');
    }
};

