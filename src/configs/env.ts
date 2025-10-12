import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.string().default('3000'),
    HOST: z.string().default('0.0.0.0'), // Listen on all network interfaces
    API_PREFIX: z.string().default('/api/v1'),

    // Database
    MONGO_URI: z.string().min(1, 'MONGO_URI is required'),

    // Firebase Authentication
    FIREBASE_PROJECT_ID: z.string().min(1, 'FIREBASE_PROJECT_ID is required'),
    FIREBASE_PRIVATE_KEY: z.string().min(1, 'FIREBASE_PRIVATE_KEY is required'),
    FIREBASE_CLIENT_EMAIL: z.string().email('FIREBASE_CLIENT_EMAIL must be a valid email'),

    // CORS - Allow any origin if not specified
    CORS_ORIGIN: z.string().default('*'),
    FRONTEND_ORIGIN: z.string().optional(),

    // Rate Limiting
    RATE_LIMIT_WINDOW_MS: z.string().default('900000'),
    RATE_LIMIT_MAX_REQUESTS: z.string().default('100'),
    // Aggressive rate limit for AI generation endpoint
    RATE_LIMIT_AI_WINDOW_MS: z.string().default('3600000'), // 1 hour
    RATE_LIMIT_AI_MAX_REQUESTS: z.string().default('5'), // 5 requests per hour

    // Logging
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

    // AI Service
    OPENAI_API_KEY: z.string().optional(),
    AI_MODEL: z.string().default('gpt-4'),

    // Google Custom Search API (Optional)
    GOOGLE_SEARCH_API_KEY: z.string().optional(),
    GOOGLE_SEARCH_ENGINE_ID: z.string().optional(),

    // Cookie & JWT (optional - not used currently)
    COOKIE_SECRET: z.string().optional(),
    COOKIE_SECURE: z.string().default('false'),
    COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('lax'),
    JWT_COOKIE_NAME: z.string().default('auth_token'),
    JWT_SECRET: z.string().optional(), // Optional JWT secret for future rotation

    // Code Submission Limits
    MAX_CODE_SIZE_BYTES: z.string().default('1048576'), // 1MB default
});

const parseEnv = () => {
    try {
        const parsed = envSchema.parse(process.env);
        return {
            ...parsed,
            HOST: parsed.HOST,
            PORT: parseInt(parsed.PORT, 10),
            RATE_LIMIT_WINDOW_MS: parseInt(parsed.RATE_LIMIT_WINDOW_MS, 10),
            RATE_LIMIT_MAX_REQUESTS: parseInt(parsed.RATE_LIMIT_MAX_REQUESTS, 10),
            RATE_LIMIT_AI_WINDOW_MS: parseInt(parsed.RATE_LIMIT_AI_WINDOW_MS, 10),
            RATE_LIMIT_AI_MAX_REQUESTS: parseInt(parsed.RATE_LIMIT_AI_MAX_REQUESTS, 10),
            MAX_CODE_SIZE_BYTES: parseInt(parsed.MAX_CODE_SIZE_BYTES, 10),
            COOKIE_SECURE: parsed.COOKIE_SECURE === 'true',
            CORS_ORIGINS: parsed.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
            isDevelopment: parsed.NODE_ENV === 'development',
            isProduction: parsed.NODE_ENV === 'production',
            isTest: parsed.NODE_ENV === 'test',
        };
    } catch (error) {
        if (error instanceof z.ZodError) {
            console.error('❌ Invalid environment variables:');
            error.issues.forEach((err) => {
                console.error(`  ${err.path.join('.')}: ${err.message}`);
            });
            process.exit(1);
        }
        throw error;
    }
};

export const env = parseEnv();

export type Env = typeof env;
