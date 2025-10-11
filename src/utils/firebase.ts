import { auth } from '../configs/firebase';
import { createLogger } from '../configs/logger';

const logger = createLogger('firebase-utils');

export interface FirebaseUser {
    uid: string;
    email: string;
    displayName?: string;
    photoURL?: string;
    emailVerified: boolean;
}

export class FirebaseAuthUtil {
    /**
     * Verify Firebase ID token
     */
    static async verifyIdToken(token: string): Promise<FirebaseUser> {
        try {
            const decodedToken = await auth.verifyIdToken(token);

            return {
                uid: decodedToken.uid,
                email: decodedToken.email || '',
                displayName: decodedToken.name,
                photoURL: decodedToken.picture,
                emailVerified: decodedToken.email_verified || false,
            };
        } catch (error) {
            logger.error({ error }, 'Failed to verify Firebase token');
            if ((error as any).code === 'auth/id-token-expired') {
                throw new Error('Firebase token expired');
            }
            if ((error as any).code === 'auth/argument-error') {
                throw new Error('Invalid Firebase token format');
            }
            throw new Error('Invalid Firebase token');
        }
    }

    /**
     * Create custom token for a user
     */
    static async createCustomToken(uid: string, additionalClaims?: object): Promise<string> {
        try {
            return await auth.createCustomToken(uid, additionalClaims);
        } catch (error) {
            logger.error({ error, uid }, 'Failed to create custom token');
            throw new Error('Failed to create custom token');
        }
    }

    /**
     * Get user by UID
     */
    static async getUserByUid(uid: string) {
        try {
            return await auth.getUser(uid);
        } catch (error) {
            logger.error({ error, uid }, 'Failed to get user by UID');
            throw new Error('User not found');
        }
    }

    /**
     * Get user by email
     */
    static async getUserByEmail(email: string) {
        try {
            return await auth.getUserByEmail(email);
        } catch (error) {
            logger.error({ error, email }, 'Failed to get user by email');
            throw new Error('User not found');
        }
    }

    /**
     * Delete user from Firebase
     */
    static async deleteUser(uid: string): Promise<void> {
        try {
            await auth.deleteUser(uid);
            logger.info({ uid }, 'User deleted from Firebase');
        } catch (error) {
            logger.error({ error, uid }, 'Failed to delete user from Firebase');
            throw new Error('Failed to delete user');
        }
    }

    /**
     * Set custom claims for a user
     */
    static async setCustomClaims(uid: string, claims: object): Promise<void> {
        try {
            await auth.setCustomUserClaims(uid, claims);
            logger.info({ uid, claims }, 'Custom claims set for user');
        } catch (error) {
            logger.error({ error, uid }, 'Failed to set custom claims');
            throw new Error('Failed to set custom claims');
        }
    }

    /**
     * Revoke refresh tokens for a user
     */
    static async revokeRefreshTokens(uid: string): Promise<void> {
        try {
            await auth.revokeRefreshTokens(uid);
            logger.info({ uid }, 'Refresh tokens revoked for user');
        } catch (error) {
            logger.error({ error, uid }, 'Failed to revoke refresh tokens');
            throw new Error('Failed to revoke refresh tokens');
        }
    }
}
