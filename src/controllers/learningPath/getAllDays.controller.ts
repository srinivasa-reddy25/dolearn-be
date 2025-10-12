import { Request, Response } from 'express';
import { HttpResponse } from '../../utils/http';
import { LearningPath } from '../../db/models/LearningPath';
import mongoose from 'mongoose';

/**
 * Get All Days in Serial Order
 * GET /api/learning-paths/:pathId/days
 * 
 * Returns all days from day 1 to last day across all weeks
 * Only includes: title, description, and status for each day
 * Also includes week information and sequential day numbering
 */
export const getAllDays = async (req: Request, res: Response) => {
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

        // Transform the data to include all days in serial order
        let serialDayNumber = 0;
        const allDays = learningPath.plan.flatMap((week) => {
            return week.daysPlan.map((day) => {
                serialDayNumber++;
                return {
                    serialDay: serialDayNumber,
                    weekNumber: week.number,
                    dayInWeek: day.day,
                    title: day.title,
                    description: day.description || '',
                    status: day.status,
                    isLocked: day.isLocked,
                    dateISO: day.dateISO
                };
            });
        });

        return HttpResponse.success(res, {
            pathId: learningPath._id,
            pathTitle: learningPath.title,
            totalDays: allDays.length,
            days: allDays
        }, 'All days retrieved successfully');

    } catch (error: any) {
        console.error('Error getting all days:', error);
        return HttpResponse.serverError(res, 'Failed to retrieve days');
    }
};

