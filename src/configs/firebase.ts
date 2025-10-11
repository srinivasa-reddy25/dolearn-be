import admin from 'firebase-admin';
import { env } from './env';
import { createLogger } from './logger';

const logger = createLogger('firebase');

// Initialize Firebase Admin SDK
// Skip initialization in test environment or if already initialized
if (process.env.NODE_ENV !== 'test') {
    try {
        if (!admin.apps.length) {
            admin.initializeApp({
                credential: admin.credential.cert({
                    projectId: env.FIREBASE_PROJECT_ID,
                    privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
                    clientEmail: env.FIREBASE_CLIENT_EMAIL,
                }),
            });

            logger.info('Firebase Admin SDK initialized successfully');
        }
    } catch (error) {
        logger.error({ error }, 'Failed to initialize Firebase Admin SDK');
        throw error;
    }
} else {
    // In test environment, initialize with minimal config if needed
    if (!admin.apps.length) {
        admin.initializeApp({
            projectId: env.FIREBASE_PROJECT_ID,
        });
        logger.info('Firebase Admin SDK initialized for testing (stub mode)');
    }
}

export const auth = admin.auth();
export const firestore = admin.firestore();

export function getFirebaseApp() {
    return admin.app();
}

export default admin;
