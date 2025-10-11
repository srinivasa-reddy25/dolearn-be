import { Router } from 'express';
import { z } from 'zod';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

// ==================== Validation Schemas ====================

/**
 * Schema for registration
 */
const registerSchema = z.object({
    body: z.object({
        name: z.string().min(1, 'Name is required').optional(),
        userType: z.enum(['student', 'admin']).optional(),
    }),
});

/**
 * Schema for Google authentication
 */
const googleAuthSchema = z.object({
    body: z.object({
        name: z.string().min(2, 'Name must be at least 2 characters').optional(),
    }),
});

/**
 * Schema for updating user details
 */
const updateUserSchema = z.object({
    body: z.object({
        name: z.string().min(2).max(100).optional(),
        timezone: z.string().optional(),
        profile: z
            .object({
                bio: z.string().max(500).optional(),
                avatar: z.string().url().optional(),
            })
            .optional(),
        preferences: z
            .object({
                language: z.string().optional(),
                resourcePreferences: z.array(z.string()).optional(),
                learningStyle: z.string().optional(),
                dailyGoalMinutes: z.number().positive().optional(),
                preferredStudyTime: z.string().optional(),
                notificationsEnabled: z.boolean().optional(),
                weeklyGoalDays: z.number().int().min(1).max(7).optional(),
            })
            .optional(),
    }),
});

// ==================== Routes ====================

/**
 * 1. POST /auth/register
 * Register new user with Firebase token
 * Requires: Authorization header with Firebase ID token
 * Body: { name?: string, userType?: 'student' | 'admin' }
 */
router.post('/register', validate(registerSchema), authController.register);

/**
 * 2. POST /auth/login
 * Login existing user with Firebase token
 * Requires: Authorization header with Firebase ID token + authenticate middleware
 */
router.post('/login', authenticate, authController.login);

/**
 * 3. POST /auth/google
 * Google authentication (handles both login and signup)
 * Requires: Authorization header with Firebase ID token
 * Body: { name?: string }
 */
router.post('/google', validate(googleAuthSchema), authController.googleAuth);

/**
 * 4. GET /auth/user
 * Get authenticated user's details
 * Requires: Authentication
 */
router.get('/user', authenticate, authController.getUserDetails);

/**
 * 5. PATCH /auth/user
 * Update authenticated user's details
 * Requires: Authentication
 * Body: { name?, timezone?, profile?, preferences? }
 */
router.patch('/user', authenticate, validate(updateUserSchema), authController.updateUserDetails);

/**
 * 6. DELETE /auth/user
 * Delete user account (from both Firebase and MongoDB)
 * Requires: Authentication
 */
router.delete('/user', authenticate, authController.deleteUser);

export default router;
