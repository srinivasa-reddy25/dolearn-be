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
 * Register - Create new user with Firebase token
 * POST /auth/register
 */
export const register = asyncHandler(async (req: Request, res: Response) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return HttpResponse.unauthorized(res, 'Token is missing');
    }

    const { name, userType = 'student' } = req.body;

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

    // Check if user already exists
    const existingUser = await User.findOne({ firebaseUid: firebaseUser.uid });
    if (existingUser) {
        return HttpResponse.conflict(res, `User with email ${firebaseUser.email} already exists. Please login instead.`);
    }

    // Create new user
    const newUser = await User.create({
        firebaseUid: firebaseUser.uid,
        email: firebaseUser.email,
        name: name || firebaseUser.displayName || firebaseUser.email.split('@')[0],
        role: userType === 'admin' ? 'admin' : 'student',
        isEmailVerified: firebaseUser.emailVerified,
        profile: {
            avatar: firebaseUser.photoURL,
        },
    });

    if (!newUser) {
        return HttpResponse.serverError(res, 'Failed to create new user');
    }

    const userData: UserData = {
        _id: newUser._id,
        email: newUser.email,
        name: newUser.name,
        userType: newUser.role,
        firebaseUid: newUser.firebaseUid,
        lastLogin: newUser.createdAt,
        createdAt: newUser.createdAt,
        updatedAt: newUser.updatedAt,
    };

    logger.info({ userId: newUser._id, email: newUser.email }, 'User registered successfully');

    return HttpResponse.created(res, {
        message: 'User registered successfully',
        data: userData,
    });
});

