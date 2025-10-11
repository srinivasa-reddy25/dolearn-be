import { Request, Response } from 'express';
import { User } from '../../db/models/User';
import { HttpResponse } from '../../utils/http';
import { asyncHandler } from '../../middlewares/error';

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
 * Get User Details - Get authenticated user's details
 * GET /auth/user
 */
export const getUserDetails = asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.userId);

    if (!user) {
        return HttpResponse.notFound(res, 'User not found');
    }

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

    return HttpResponse.success(res, {
        message: 'User details retrieved successfully',
        data: userData,
    });
});

