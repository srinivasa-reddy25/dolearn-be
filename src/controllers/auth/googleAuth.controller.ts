import { Request, Response } from 'express';
import { User } from '../../db/models/User';
import { HttpResponse } from '../../utils/http';
import { FirebaseAuthUtil } from '../../utils/firebase';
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
 * Google Authentication - Handle both login and signup
 * POST /auth/google
 */
export const googleAuth = asyncHandler(async (req: Request, res: Response) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return HttpResponse.unauthorized(res, 'Token is missing');
    }

    const { name = 'User' } = req.body;

    // Verify Firebase token
    let firebaseUser;
    try {
        firebaseUser = await FirebaseAuthUtil.verifyIdToken(token);
    } catch (error) {
        return HttpResponse.unauthorized(res, (error as Error).message);
    }

    if (!firebaseUser.uid || !firebaseUser.email) {
        return HttpResponse.unauthorized(res, 'Token is invalid');
    }

    // Check if user exists
    let dbUser = await User.findOne({ firebaseUid: firebaseUser.uid });
    let isNewUser = false;

    if (!dbUser) {
        // Create new user
        isNewUser = true;
        dbUser = await User.create({
            firebaseUid: firebaseUser.uid,
            name: name || firebaseUser.displayName || firebaseUser.email.split('@')[0],
            email: firebaseUser.email,
            role: 'student',
            isEmailVerified: firebaseUser.emailVerified,
            profile: {
                avatar: firebaseUser.photoURL,
            },
        });

        if (!dbUser) {
            return HttpResponse.serverError(res, 'Failed to create new user');
        }

        logger.info({ userId: dbUser._id, email: dbUser.email }, 'New user created via Google auth');
    } else {
        // Update existing user
        dbUser.lastLoginAt = new Date();
        dbUser.updatedAt = new Date();
        await dbUser.save();

        logger.info({ userId: dbUser._id, email: dbUser.email }, 'User logged in via Google auth');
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

    return HttpResponse.success(res, {
        message: 'User logged in successfully',
        data: userData,
        isNewUser,
    });
});

