import { Request, Response, NextFunction } from 'express';
import { Error as MongooseError } from 'mongoose';
import { createLogger } from '../configs/logger';
import { env } from '../configs/env';
import { HttpResponse } from '../utils/http';

const logger = createLogger('error-handler');

export class AppError extends Error {
    constructor(
        public statusCode: number,
        public message: string,
        public isOperational = true
    ) {
        super(message);
        Object.setPrototypeOf(this, AppError.prototype);
        Error.captureStackTrace(this, this.constructor);
    }
}

export const errorHandler = (err: Error, req: Request, res: Response, _next: NextFunction) => {
    logger.error(
        {
            error: err,
            method: req.method,
            url: req.url,
            body: req.body,
            user: req.userId,
        },
        'Error occurred'
    );

    // Default error
    let statusCode = 500;
    let message = 'Internal server error';
    let errors: Array<{ field?: string; message: string }> | undefined;

    // Custom AppError
    if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
    }

    // Mongoose validation error
    else if (err instanceof MongooseError.ValidationError) {
        statusCode = 400;
        message = 'Validation failed';
        errors = Object.values(err.errors).map((e) => ({
            field: e.path,
            message: e.message,
        }));
    }

    // Mongoose cast error (invalid ObjectId)
    else if (err instanceof MongooseError.CastError) {
        statusCode = 400;
        message = `Invalid ${err.path}: ${err.value}`;
    }

    // Mongoose duplicate key error
    else if (err.name === 'MongoServerError' && (err as any).code === 11000) {
        statusCode = 409;
        const field = Object.keys((err as any).keyPattern)[0];
        message = `${field} already exists`;
    }

    // JWT errors
    else if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
        message = 'Invalid token';
    } else if (err.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Token expired';
    }

    // Development mode: include stack trace
    if (env.isDevelopment) {
        return res.status(statusCode).json({
            success: false,
            message,
            errors,
            stack: err.stack,
            error: err,
        });
    }

    // Production mode: clean error response
    return HttpResponse.error(res, message, statusCode, errors);
};

export const notFoundHandler = (req: Request, res: Response) => {
    return HttpResponse.notFound(res, `Route ${req.method} ${req.url} not found`);
};

// Async error wrapper
export const asyncHandler = (fn: Function) => {
    return (req: Request, res: Response, next: NextFunction) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

