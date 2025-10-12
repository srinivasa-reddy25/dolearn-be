import { Request, Response } from 'express';
import { HttpResponse } from '../../utils/http';
import { LearningPath } from '../../db/models/LearningPath';

/**
 * Get All Learning Paths for User
 * GET /api/learning-paths
 * 
 * Returns all learning paths created by the authenticated user
 * Only includes essential information for list/card display:
 * - title, description
 * - schedule info (weeks, days, hours)
 * - progress statistics
 * - creation date
 */
export const getAllLearningPaths = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;

        if (!userId) {
            return HttpResponse.unauthorized(res, 'User not authenticated');
        }

        // Find all learning paths for this user, sorted by most recent first
        // Include plan data to calculate statistics
        const pathsWithFullData = await LearningPath.find({ userId })
            .sort({ createdAt: -1 })
            .lean();

        const enrichedPaths = pathsWithFullData.map((path) => {
            // Calculate total days and completed days
            const totalDays = path.plan.reduce((sum, week) => sum + week.daysPlan.length, 0);
            const completedDays = path.plan.reduce(
                (sum, week) => sum + week.daysPlan.filter(d => d.status === 'completed').length,
                0
            );
            const inProgressDays = path.plan.reduce(
                (sum, week) => sum + week.daysPlan.filter(d => d.status === 'in-progress').length,
                0
            );

            return {
                pathId: path._id,
                title: path.title,
                description: path.description,
                goals: path.goals,
                skills: path.skills.slice(0, 5), // Limit to first 5 skills for display
                schedule: {
                    totalWeeks: path.schedule.totalWeeks,
                    daysPerWeek: path.schedule.daysPerWeek,
                    hoursPerDay: path.schedule.hoursPerDay,
                    startDate: path.schedule.startDate,
                    timezone: path.schedule.timezone
                },
                progress: {
                    completionPercent: path.progress?.completionPercent || 0,
                    lastActivityId: path.progress?.lastActivityId,
                    totalDays,
                    completedDays,
                    inProgressDays,
                    notStartedDays: totalDays - completedDays - inProgressDays
                },
                generationInput: path.generationInput ? {
                    currentSkillLevel: path.generationInput.currentSkillLevel,
                    learningDepth: path.generationInput.learningDepth,
                    language: path.generationInput.language
                } : undefined,
                createdAt: path.createdAt,
                updatedAt: path.updatedAt,
                version: path.version
            };
        });

        return HttpResponse.success(res, {
            count: enrichedPaths.length,
            learningPaths: enrichedPaths
        }, 'Learning paths retrieved successfully');

    } catch (error: any) {
        console.error('Error getting all learning paths:', error);
        return HttpResponse.serverError(res, 'Failed to retrieve learning paths');
    }
};

