import { Request, Response, NextFunction } from 'express';
import { HttpResponse } from '../utils/http';
import { FirebaseAuthUtil } from '../utils/firebase';
import { User } from '../db/models/User';
import { createLogger } from '../configs/logger';
import { env } from '../configs/env';

const logger = createLogger('auth-middleware');

/**
 * Set JWT token as httpOnly cookie
 * @param res - Express response object
 * @param token - JWT token to set
 */
export const setAuthCookie = (res: Response, token: string): void => {
    res.cookie(env.JWT_COOKIE_NAME, token, {
        httpOnly: true,
        secure: env.isProduction, // Only send over HTTPS in production
        sameSite: env.COOKIE_SAME_SITE,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        signed: true, // Sign the cookie
    });
};

/**
 * Clear authentication cookie
 * @param res - Express response object
 */
export const clearAuthCookie = (res: Response): void => {
    res.clearCookie(env.JWT_COOKIE_NAME, {
        httpOnly: true,
        secure: env.isProduction,
        sameSite: env.COOKIE_SAME_SITE,
        signed: true,
    });
};

/**
 * Extract token from request - checks both Authorization header and cookie
 */
const extractToken = (req: Request): string | null => {
    // First, check Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.substring(7);
    }

    // Second, check signed cookie
    const signedCookieToken = req.signedCookies?.[env.JWT_COOKIE_NAME];
    if (signedCookieToken && typeof signedCookieToken === 'string') {
        return signedCookieToken;
    }

    // Third, check unsigned cookie (for backward compatibility)
    const cookieToken = req.cookies?.[env.JWT_COOKIE_NAME];
    if (cookieToken && typeof cookieToken === 'string') {
        return cookieToken;
    }

    return null;
};

/**
 * Authenticate middleware - uses Firebase authentication
 * Supports both Bearer token and httpOnly cookie
 */
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // Extract token from Authorization header or cookie
        const token = extractToken(req);

        if (!token) {
            HttpResponse.unauthorized(res, 'No token provided');
            return;
        }

        // Verify Firebase token
        try {
            const firebaseUser = await FirebaseAuthUtil.verifyIdToken(token);
            let user = await User.findOne({ firebaseUid: firebaseUser.uid });

            if (!user) {
                // Auto-create user from Firebase data
                user = await User.create({
                    firebaseUid: firebaseUser.uid,
                    email: firebaseUser.email,
                    name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
                    isEmailVerified: firebaseUser.emailVerified,
                    profile: {
                        avatar: firebaseUser.photoURL,
                    },
                });
                logger.info({ userId: user._id, firebaseUid: firebaseUser.uid }, 'User auto-created from Firebase');
            }

            if (!user.isActive) {
                HttpResponse.forbidden(res, 'Account is deactivated');
                return;
            }

            user.lastLoginAt = new Date();
            await user.save();

            req.user = user;
            req.userId = user._id.toString();
            return next();
        } catch (error) {
            logger.debug({ error }, 'Firebase verification failed');
            HttpResponse.unauthorized(res, 'Invalid or expired token');
            return;
        }
    } catch (error) {
        logger.error({ error }, 'Authentication error');
        HttpResponse.error(res, 'Authentication failed');
    }
};

/**
 * Authorize middleware - check user role
 */
export const authorize = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            HttpResponse.unauthorized(res, 'Authentication required');
            return;
        }

        if (!roles.includes(req.user.role)) {
            HttpResponse.forbidden(res, 'Insufficient permissions');
            return;
        }

        next();
    };
};

/**
 * Optional authentication - doesn't fail if no token
 */
export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
    try {
        const token = extractToken(req);

        if (!token) {
            return next();
        }

        try {
            const firebaseUser = await FirebaseAuthUtil.verifyIdToken(token);
            const user = await User.findOne({ firebaseUid: firebaseUser.uid });

            if (user && user.isActive) {
                req.user = user;
                req.userId = user._id.toString();
            }
        } catch (error) {
            logger.debug({ error }, 'Optional auth: Invalid token');
        }

        next();
    } catch (error) {
        logger.error({ error }, 'Optional authentication error');
        next();
    }
};
