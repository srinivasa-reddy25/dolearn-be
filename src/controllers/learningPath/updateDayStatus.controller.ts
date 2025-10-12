import { Request, Response } from 'express';
import { HttpResponse } from '../../utils/http';
import { LearningPath } from '../../db/models/LearningPath';
import mongoose from 'mongoose';

/**
 * Update Day Status
 * PATCH /api/learning-paths/:pathId/days/:weekNumber/:dayNumber/status
 * 
 * Updates the status of a specific day and automatically unlocks the next day
 * when current day is marked as completed.
 * 
 * Body: { status: "not-started" | "in-progress" | "completed" }
 */
export const updateDayStatus = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        const { pathId, weekNumber, dayNumber } = req.params;
        const { status } = req.body;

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

        // Validate status
        const validStatuses = ['not-started', 'in-progress', 'completed'];
        if (!status || !validStatuses.includes(status)) {
            return HttpResponse.badRequest(res, 'Invalid status. Must be one of: not-started, in-progress, completed');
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
        const targetWeekIndex = learningPath.plan.findIndex(w => w.number === week);

        if (targetWeekIndex === -1) {
            return HttpResponse.notFound(res, `Week ${week} not found`);
        }

        // Find the specific day
        const targetDayIndex = learningPath.plan[targetWeekIndex].daysPlan.findIndex(d => d.day === day);

        if (targetDayIndex === -1) {
            return HttpResponse.notFound(res, `Day ${day} not found in week ${week}`);
        }

        const targetDay = learningPath.plan[targetWeekIndex].daysPlan[targetDayIndex];

        // Check if the day is locked
        if (targetDay.isLocked) {
            return HttpResponse.forbidden(res, 'Cannot update status of a locked day. Complete previous days first.');
        }

        // Update the day status
        learningPath.plan[targetWeekIndex].daysPlan[targetDayIndex].status = status;

        // If the day is marked as completed, unlock the next day
        if (status === 'completed') {
            // Try to find the next day in the same week first
            if (targetDayIndex + 1 < learningPath.plan[targetWeekIndex].daysPlan.length) {
                // Next day is in the same week
                learningPath.plan[targetWeekIndex].daysPlan[targetDayIndex + 1].isLocked = false;
                learningPath.plan[targetWeekIndex].daysPlan[targetDayIndex + 1].status = 'in-progress';
            } else if (targetWeekIndex + 1 < learningPath.plan.length) {
                // Next day is in the next week
                if (learningPath.plan[targetWeekIndex + 1].daysPlan.length > 0) {
                    learningPath.plan[targetWeekIndex + 1].daysPlan[0].isLocked = false;
                    learningPath.plan[targetWeekIndex + 1].daysPlan[0].status = 'in-progress';
                }
            }
            // If there's no next day, we've completed the entire learning path
        }

        // Calculate completion percentage
        let totalDays = 0;
        let completedDays = 0;

        for (const w of learningPath.plan) {
            for (const d of w.daysPlan) {
                totalDays++;
                if (d.status === 'completed') {
                    completedDays++;
                }
            }
        }

        const completionPercent = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;

        // Update progress
        if (!learningPath.progress) {
            learningPath.progress = {
                completionPercent: completionPercent,
                lastActivityId: `W${week}.D${day}`
            };
        } else {
            learningPath.progress.completionPercent = completionPercent;
            learningPath.progress.lastActivityId = `W${week}.D${day}`;
        }

        // Save the updated learning path
        await learningPath.save();

        return HttpResponse.success(res, {
            pathId: learningPath._id,
            weekNumber: week,
            dayNumber: day,
            status: status,
            completionPercent: completionPercent,
            message: status === 'completed'
                ? 'Day completed successfully. Next day unlocked!'
                : 'Day status updated successfully'
        }, 'Day status updated successfully');

    } catch (error: any) {
        console.error('Error updating day status:', error);
        return HttpResponse.serverError(res, 'Failed to update day status');
    }
};

