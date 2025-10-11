import { z } from 'zod';

// Pagination schema
export const paginationSchema = z.object({
    page: z
        .string()
        .optional()
        .default('1')
        .transform((val) => parseInt(val, 10))
        .pipe(z.number().int().positive().max(10000)),
    limit: z
        .string()
        .optional()
        .default('10')
        .transform((val) => parseInt(val, 10))
        .pipe(z.number().int().positive().max(100)),
    sort: z.string().optional().default('createdAt'),
    order: z.enum(['asc', 'desc']).optional().default('desc'),
});

// MongoDB ObjectId validation
export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ObjectId');

// ID param schema
export const idParamSchema = z.object({
    id: objectIdSchema,
});

// Day path schema (identifies specific day in a learning path)
export const dayPathSchema = z.object({
    month: z.number().int().positive().min(1).max(12),
    week: z.number().int().positive().min(1).max(52),
    day: z.number().int().positive().min(1).max(7),
});

// Alternative: string-based day path (for API flexibility)
export const dayPathStringSchema = z.object({
    dayPath: z.string().regex(
        /^(week-\d+-day-\d+|\d{4}-\d{2}-\d{2}|month-\d+-week-\d+-day-\d+)$/,
        'Invalid day path format. Use "week-X-day-Y", "YYYY-MM-DD", or "month-M-week-W-day-D"'
    ),
});

// Email schema
export const emailSchema = z
    .string()
    .email('Invalid email address')
    .toLowerCase()
    .trim()
    .max(255);

// Password schema (for optional password-based auth)
export const passwordSchema = z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number');

// Difficulty level enum
export const difficultySchema = z.enum(['beginner', 'intermediate', 'advanced']);

// Learning style enum
export const learningStyleSchema = z.enum([
    'visual',
    'auditory',
    'reading',
    'kinesthetic',
    'mixed',
]);

// Resource type enum
export const resourceTypeSchema = z.enum([
    'video',
    'article',
    'tutorial',
    'documentation',
    'course',
    'book',
    'podcast',
    'interactive',
    'other',
]);

// Assessment type enum
export const assessmentTypeSchema = z.enum(['MCQ', 'Coding', 'Mixed']);

// Plan status enum
export const planStatusSchema = z.enum(['Active', 'Archived']);

// Timezone schema
export const timezoneSchema = z.string().refine(
    (tz) => {
        try {
            Intl.DateTimeFormat(undefined, { timeZone: tz });
            return true;
        } catch {
            return false;
        }
    },
    { message: 'Invalid timezone' }
);

// ISO date string schema
export const isoDateSchema = z.string().datetime({ message: 'Invalid ISO date format' });

// Date string (YYYY-MM-DD) schema
export const dateStringSchema = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

// Language code schema (ISO 639-1)
export const languageSchema = z
    .string()
    .length(2, 'Language code must be 2 characters')
    .toLowerCase()
    .regex(/^[a-z]{2}$/, 'Invalid language code');

// Duration unit enum
export const durationUnitSchema = z.enum(['days', 'weeks', 'months']);

// URL schema
export const urlSchema = z.string().url('Invalid URL');

// Positive integer schema
export const positiveIntSchema = z.number().int().positive();

// Non-negative integer schema
export const nonNegativeIntSchema = z.number().int().min(0);

// Percentage schema (0-100)
export const percentageSchema = z.number().min(0).max(100);

// Query string to boolean
export const booleanQuerySchema = z
    .string()
    .optional()
    .transform((val) => val === 'true' || val === '1')
    .pipe(z.boolean());

// Array of strings from query (comma-separated)
export const stringArrayQuerySchema = z
    .string()
    .optional()
    .transform((val) => (val ? val.split(',').map((s) => s.trim()) : []))
    .pipe(z.array(z.string()));
