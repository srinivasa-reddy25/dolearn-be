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
 * Login - Login existing user with Firebase token
 * POST /auth/login
 */
export const login = asyncHandler(async (req: Request, res: Response) => {
    const firebaseUser = req.user;

    if (!firebaseUser) {
        return HttpResponse.unauthorized(res, 'Authentication required');
    }

    // Find and update user
    const dbUser = await User.findOneAndUpdate(
        { firebaseUid: firebaseUser.firebaseUid },
        { lastLoginAt: new Date(), updatedAt: new Date() },
        { new: true }
    );

    if (!dbUser) {
        return HttpResponse.notFound(res, 'User account does not exist. Please register first.');
    }

    const userData: UserData = {
        _id: dbUser._id,
        email: dbUser.email,
        name: dbUser.name,
        userType: dbUser.role,
        firebaseUid: dbUser.firebaseUid,
        lastLogin: dbUser.lastLoginAt || dbUser.updatedAt,
        createdAt: dbUser.createdAt,
        updatedAt: dbUser.updatedAt,
    };

    logger.info({ userId: dbUser._id, email: dbUser.email }, 'User logged in successfully');

    return HttpResponse.success(res, {
        message: 'User logged in successfully',
        data: userData,
    });
});

