import { Request, Response } from 'express';
import { User } from '../db/models/User';
import { HttpResponse } from '../utils/http';
import { FirebaseAuthUtil } from '../utils/firebase';
import { asyncHandler } from '../middleware/error';
import { createLogger } from '../config/logger';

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
 * 1. Register - Create new user with Firebase token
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

/**
 * 2. Login - Login existing user with Firebase token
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

/**
 * 3. Google Authentication - Handle both login and signup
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

/**
 * 4. Get User Details - Get authenticated user's details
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

/**
 * 5. Update User Details - Update authenticated user's profile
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

/**
 * 6. Delete User - Delete user account
 * DELETE /auth/user
 */
export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.userId);
    if (!user) {
        return HttpResponse.notFound(res, 'User not found');
    }

    // Delete from Firebase if Firebase user
    if (user.firebaseUid) {
        try {
            await FirebaseAuthUtil.deleteUser(user.firebaseUid);
            logger.info({ userId: user._id }, 'User deleted from Firebase');
        } catch (error) {
            logger.error({ error, userId: user._id }, 'Failed to delete user from Firebase');
            // Continue with MongoDB deletion even if Firebase deletion fails
        }
    }

    // Delete from MongoDB
    await User.findByIdAndDelete(req.userId);

    logger.info({ userId: user._id, email: user.email }, 'User account deleted successfully');

    return HttpResponse.success(res, {
        message: 'User account deleted successfully',
    });
});
