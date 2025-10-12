import { Request, Response } from 'express';
import { HttpResponse } from '../../utils/http';
import { LearningPath } from '../../db/models/LearningPath';
import mongoose from 'mongoose';

/**
 * Get Detailed Day Information
 * GET /api/learning-paths/:pathId/days/:weekNumber/:dayNumber
 * 
 * Returns complete day object including:
 * - title, description, status
 * - mainContent (markdown)
 * - assessment (markdown)
 * - quiz questions with options and answers
 * - capacity and date information
 */
export const getDetailedDay = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        const { pathId, weekNumber, dayNumber } = req.params;

        if (!userId) {
            return HttpResponse.unauthorized(res, 'User not authenticated');
        }

        // Validate pathId format
        if (!mongoose.Types.ObjectId.isValid(pathId)) {
            return HttpResponse.badRequest(res, 'Invalid learning path ID');
        }

        // Validate week and day numbers
        const week = parseInt(weekNumber, 10);
        const day = parseInt(dayNumber, 10);

        if (isNaN(week) || week < 1) {
            return HttpResponse.badRequest(res, 'Invalid week number');
        }

        if (isNaN(day) || day < 1) {
            return HttpResponse.badRequest(res, 'Invalid day number');
        }

        // Find the learning path and verify ownership
        const learningPath = await LearningPath.findOne({
            _id: pathId,
            userId: userId
        });

        if (!learningPath) {
            return HttpResponse.notFound(res, 'Learning path not found');
        }

        // Find the specific week
        const targetWeek = learningPath.plan.find(w => w.number === week);

        if (!targetWeek) {
            return HttpResponse.notFound(res, `Week ${week} not found`);
        }

        // Find the specific day
        const targetDay = targetWeek.daysPlan.find(d => d.day === day);

        if (!targetDay) {
            return HttpResponse.notFound(res, `Day ${day} not found in week ${week}`);
        }

        // Check if the day is locked
        if (targetDay.isLocked) {
            return HttpResponse.forbidden(res, 'This day is locked. Complete previous days to unlock it.');
        }

        // Calculate serial day number
        let serialDayNumber = 0;
        for (const w of learningPath.plan) {
            if (w.number < week) {
                serialDayNumber += w.daysPlan.length;
            } else if (w.number === week) {
                for (const d of w.daysPlan) {
                    if (d.day <= day) {
                        serialDayNumber++;
                    }
                }
                break;
            }
        }

        return HttpResponse.success(res, {
            pathId: learningPath._id,
            pathTitle: learningPath.title,
            weekNumber: week,
            weekTitle: targetWeek.title,
            weekDescription: targetWeek.description,
            serialDay: serialDayNumber,
            day: {
                day: targetDay.day,
                title: targetDay.title,
                description: targetDay.description,
                status: targetDay.status,
                isLocked: targetDay.isLocked,
                mainContent: targetDay.mainContent,
                assessment: targetDay.assessment,
                quiz: targetDay.quiz,
                capacityMinutes: targetDay.capacityMinutes,
                dateISO: targetDay.dateISO
            }
        }, 'Day details retrieved successfully');

    } catch (error: any) {
        console.error('Error getting detailed day:', error);
        return HttpResponse.serverError(res, 'Failed to retrieve day details');
    }
};

