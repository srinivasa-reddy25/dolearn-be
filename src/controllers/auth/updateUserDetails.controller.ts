import { Request, Response } from 'express';
import { User } from '../../db/models/User';
import { HttpResponse } from '../../utils/http';
import { asyncHandler } from '../../middlewares/error';
import { createLogger } from '../../configs/logger';

const logger = createLogger('auth-controller');

/**
 * User data type for responses
 */
interface UserData {
    _id: any;
    email: string;
    name: string;
    userType: string;
    firebaseUid: string;
    lastLogin: Date;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Update User Details - Update authenticated user's profile
 * PATCH /auth/user
 */
export const updateUserDetails = asyncHandler(async (req: Request, res: Response) => {
    const { name, timezone, profile, preferences } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
        return HttpResponse.notFound(res, 'User not found');
    }

    // Update fields if provided
    if (name) user.name = name;
    if (timezone) user.timezone = timezone;
    if (profile) user.profile = { ...user.profile, ...profile };
    if (preferences) user.preferences = { ...user.preferences, ...preferences };

    await user.save();

    const userData: UserData = {
        _id: user._id,
        email: user.email,
        name: user.name,
        userType: user.role,
        firebaseUid: user.firebaseUid,
        lastLogin: user.lastLoginAt || user.updatedAt,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };

    logger.info({ userId: user._id }, 'User details updated successfully');

    return HttpResponse.success(res, {
        message: 'User details updated successfully',
        data: userData,
    });
});

