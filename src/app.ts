import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './configs/env';
import { logger } from './configs/logger';
import routes from './routes';
import { errorHandler, notFoundHandler } from './middlewares/error';

export const createApp = (): Application => {
    const app = express();

    // Security middleware - Helmet with strict defaults
    app.use(
        helmet({
            contentSecurityPolicy: {
                directives: {
                    defaultSrc: ["'self'"],
                    styleSrc: ["'self'", "'unsafe-inline'"],
                    scriptSrc: ["'self'"],
                    imgSrc: ["'self'", 'data:', 'https:'],
                },
            },
            hsts: {
                maxAge: 31536000,
                includeSubDomains: true,
                preload: true,
            },
        })
    );

    // CORS configuration - Allow any origin or specified origins
    app.use(
        cors({
            origin: (origin, callback) => {
                // Allow requests with no origin (like mobile apps or curl requests)
                if (!origin) {
                    return callback(null, true);
                }

                // If CORS_ORIGIN is '*', allow all origins by reflecting the origin
                // (necessary when credentials: true, as browsers don't allow '*' with credentials)
                if (env.CORS_ORIGINS.includes('*')) {
                    return callback(null, origin);
                }

                // Check against allowed origins
                if (env.CORS_ORIGINS.includes(origin)) {
                    callback(null, origin);
                } else {
                    // In development/test, allow any origin by reflecting it
                    if (env.isDevelopment || env.isTest) {
                        callback(null, origin);
                    } else {
                        callback(new Error('Not allowed by CORS'));
                    }
                }
            },
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization'],
        })
    );

    // General rate limiting
    const limiter = rateLimit({
        windowMs: env.RATE_LIMIT_WINDOW_MS,
        max: env.RATE_LIMIT_MAX_REQUESTS,
        message: 'Too many requests from this IP, please try again later.',
        standardHeaders: true,
        legacyHeaders: false,
    });

    app.use('/api/', limiter);

    // Aggressive rate limiting for AI generation endpoint
    const aiGenerationLimiter = rateLimit({
        windowMs: env.RATE_LIMIT_AI_WINDOW_MS,
        max: env.RATE_LIMIT_AI_MAX_REQUESTS,
        message: 'Too many plan generation requests. Please try again later.',
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests: false,
    });

    app.use('/api/v1/plan/generate', aiGenerationLimiter);

    // Body parsing
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Compression
    app.use(compression());

    // HTTP request logging (only in development)
    if (env.isDevelopment) {
        app.use(
            morgan('dev', {
                stream: {
                    write: (message: string) => {
                        logger.info(message.trim());
                    },
                },
            })
        );
    } else {
        app.use(
            morgan('combined', {
                stream: {
                    write: (message: string) => {
                        logger.info(message.trim());
                    },
                },
            })
        );
    }

    // API routes
    app.use(env.API_PREFIX, routes);

    // Root endpoint
    app.get('/', (_req, res) => {
        res.json({
            name: 'Learning Path Backend API',
            version: '1.0.0',
            status: 'running',
            docs: `${env.API_PREFIX}/health`,
        });
    });

    // 404 handler
    app.use(notFoundHandler);

    // Error handler (must be last)
    app.use(errorHandler);

    return app;
};

