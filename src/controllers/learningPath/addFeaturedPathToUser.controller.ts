import { Request, Response } from 'express';
import { HttpResponse } from '../../utils/http';
import { LearningPath } from '../../db/models/LearningPath';
import mongoose from 'mongoose';

/**
 * Add Featured Path to User's Paths
 * POST /api/learning-paths/featured/:pathId/add
 * 
 * Creates a copy of a featured learning path for the authenticated user
 * The copy will reference the original via originalPathId
 */
export const addFeaturedPathToUser = async (req: Request, res: Response) => {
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

        // Find the featured learning path
        const featuredPath = await LearningPath.findOne({
            _id: pathId,
            isFeatured: true
        });

        if (!featuredPath) {
            return HttpResponse.notFound(res, 'Featured learning path not found');
        }

        // Check if user has already added this featured path
        const existingPath = await LearningPath.findOne({
            userId: userId,
            originalPathId: pathId
        });

        if (existingPath) {
            return HttpResponse.badRequest(res, 'You have already added this learning path');
        }

        // Create a deep copy of the featured path for the user
        const userPath = new LearningPath({
            userId: userId,
            title: featuredPath.title,
            description: featuredPath.description,
            plan: JSON.parse(JSON.stringify(featuredPath.plan)), // Deep copy
            schedule: {
                ...featuredPath.schedule,
                startDate: undefined, // User can set their own start date
                timezone: undefined   // User can set their own timezone
            },
            generationInput: featuredPath.generationInput ?
                JSON.parse(JSON.stringify(featuredPath.generationInput)) : undefined,
            goals: [...featuredPath.goals],
            skills: [...featuredPath.skills],
            progress: {
                completionPercent: 0,
                lastActivityId: undefined
            },
            isFeatured: false, // User's copy is not featured
            originalPathId: featuredPath._id, // Reference to the original featured path
            version: featuredPath.version
        });

        // Save the new user path
        // The pre-save middleware will automatically unlock Day 1 of Week 1
        await userPath.save();

        return HttpResponse.created(res, {
            pathId: userPath._id,
            title: userPath.title,
            description: userPath.description,
            originalPathId: featuredPath._id
        }, 'Learning path added to your paths successfully');

    } catch (error: any) {
        console.error('Error adding featured path to user:', error);
        return HttpResponse.serverError(res, 'Failed to add learning path');
    }
};

