import { Request, Response } from 'express';
import { HttpResponse } from '../../utils/http';
import { LearningPath } from '../../db/models/LearningPath';

/**
 * Get Featured Learning Paths
 * GET /api/learning-paths/featured
 * 
 * Returns all featured learning paths that are visible to all users
 * These paths can be added to a user's personal learning paths
 */
export const getFeaturedPaths = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;

        if (!userId) {
            return HttpResponse.unauthorized(res, 'User not authenticated');
        }

        // Find all featured learning paths
        // Exclude the full plan details to keep the response lightweight
        const featuredPaths = await LearningPath.find(
            { isFeatured: true },
            {
                _id: 1,
                title: 1,
                description: 1,
                goals: 1,
                skills: 1,
                schedule: 1,
                createdAt: 1,
                updatedAt: 1
            }
        ).sort({ createdAt: -1 });

        // Check which featured paths the user has already added
        const userPaths = await LearningPath.find(
            {
                userId: userId,
                originalPathId: { $in: featuredPaths.map(fp => fp._id) }
            },
            { originalPathId: 1 }
        );

        const addedPathIds = new Set(
            userPaths.map(up => up.originalPathId?.toString()).filter(Boolean)
        );

        // Add isAdded flag to each featured path
        const pathsWithStatus = featuredPaths.map(path => ({
            _id: path._id,
            title: path.title,
            description: path.description,
            goals: path.goals,
            skills: path.skills,
            schedule: path.schedule,
            createdAt: path.createdAt,
            updatedAt: path.updatedAt,
            isAdded: addedPathIds.has(path._id.toString())
        }));

        return HttpResponse.success(res, {
            featuredPaths: pathsWithStatus,
            totalCount: featuredPaths.length
        }, 'Featured learning paths retrieved successfully');

    } catch (error: any) {
        console.error('Error getting featured paths:', error);
        return HttpResponse.serverError(res, 'Failed to retrieve featured learning paths');
    }
};

