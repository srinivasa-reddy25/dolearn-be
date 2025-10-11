import { Response } from 'express';
import { ApiResponse } from '../types/index.d';

export class HttpResponse {
    static success<T>(res: Response, data: T, message = 'Success', statusCode = 200) {
        const response: ApiResponse<T> = {
            success: true,
            data,
            message,
        };
        return res.status(statusCode).json(response);
    }

    static created<T>(res: Response, data: T, message = 'Resource created successfully') {
        return this.success(res, data, message, 201);
    }

    static error(res: Response, message = 'An error occurred', statusCode = 500, errors?: Array<{ field?: string; message: string }>) {
        const response: ApiResponse = {
            success: false,
            message,
            errors,
        };
        return res.status(statusCode).json(response);
    }

    static badRequest(res: Response, message = 'Bad request', errors?: Array<{ field?: string; message: string }>) {
        return this.error(res, message, 400, errors);
    }

    static unauthorized(res: Response, message = 'Unauthorized') {
        return this.error(res, message, 401);
    }

    static forbidden(res: Response, message = 'Forbidden') {
        return this.error(res, message, 403);
    }

    static notFound(res: Response, message = 'Resource not found') {
        return this.error(res, message, 404);
    }

    static conflict(res: Response, message = 'Conflict') {
        return this.error(res, message, 409);
    }

    static serverError(res: Response, message = 'Internal server error') {
        return this.error(res, message, 500);
    }

    static paginated<T>(
        res: Response,
        data: T[],
        pagination: {
            page: number;
            limit: number;
            total: number;
        },
        message = 'Success'
    ) {
        const response: ApiResponse<T[]> = {
            success: true,
            data,
            message,
            pagination: {
                ...pagination,
                totalPages: Math.ceil(pagination.total / pagination.limit),
            },
        };
        return res.status(200).json(response);
    }

    /**
     * Custom status code response
     */
    static custom(res: Response, statusCode: number, body: any) {
        return res.status(statusCode).json(body);
    }
}

