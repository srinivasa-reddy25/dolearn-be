import { z } from 'zod';
import { objectIdSchema, difficultySchema } from './common';

// Resource preferences enum matching model
export const resourcePreferenceSchema = z.enum([
    'video',
    'article',
    'tutorial',
    'documentation',
    'course',
    'book',
    'podcast',
    'interactive',
    'other'
]);

// Learning depth enum
export const learningDepthSchema = z.enum(['surface', 'moderate', 'deep']);

// Language enum matching model
export const languageEnumSchema = z.enum(['en', 'es', 'fr']);

// 1. Generate Roadmap Schema
export const generateRoadmapSchema = z.object({
    body: z.object({
        prompt: z
            .string()
            .min(2, 'Prompt must be at least 2 characters')
            .max(200, 'Prompt too long')
            .trim()
            .describe('The subject/field to learn (e.g., "Python Programming", "Web Development")'),

        currentSkillLevel: difficultySchema
            .describe('Current skill level: beginner, intermediate, or advanced'),

        learningDepth: learningDepthSchema
            .describe('How deep to go into the topic: surface, moderate, or deep'),

        language: languageEnumSchema
            .describe('Preferred language for content: en, es, or fr'),

        resourcePreferences: z
            .array(resourcePreferenceSchema)
            .min(1, 'Select at least one resource preference')
            .max(9, 'Too many resource preferences')
            .describe('Preferred types of learning resources'),

        constraints: z
            .string()
            .min(2, 'Constraints must be at least 2 characters')
            .max(500, 'Constraints too long')
            .trim()
            .optional()
            .describe('Any constraints or special requirements for the learning path'),

        totalWeeks: z
            .number()
            .int()
            .min(1, 'Minimum 1 month')
            .max(12, 'Maximum 12 months')
            .describe('Total duration in months'),

        hoursPerDay: z
            .number()
            .min(0.5, 'Minimum 0.5 hours per day')
            .max(12, 'Maximum 12 hours per day')
            .describe('Hours available per day'),

        daysPerWeek: z
            .number()
            .int()
            .min(1, 'Minimum 1 day per week')
            .max(7, 'Maximum 7 days per week')
            .describe('Days available per week'),
    }),
});

// 2. Get All Days Schema
export const getAllDaysSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
    query: z.object({
        status: z
            .enum(['not-started', 'in-progress', 'completed'])
            .optional()
            .describe('Filter days by status'),

        page: z
            .string()
            .optional()
            .default('1')
            .transform((val) => parseInt(val, 10))
            .pipe(z.number().int().positive()),

        limit: z
            .string()
            .optional()
            .default('50')
            .transform((val) => parseInt(val, 10))
            .pipe(z.number().int().positive().max(100)),
    }),
});

// 3. Get Day Details Schema
export const getDayDetailsSchema = z.object({
    params: z.object({
        id: objectIdSchema,
        weekNumber: z
            .string()
            .transform((val) => parseInt(val, 10))
            .pipe(z.number().int().positive().min(1).max(52)),
        dayNumber: z
            .string()
            .transform((val) => parseInt(val, 10))
            .pipe(z.number().int().positive().min(1).max(7)),
    }),
});

// 4. Get Overview Schema (weeks with months)
export const getOverviewSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
});

// Export types
export type GenerateRoadmapInput = z.infer<typeof generateRoadmapSchema>;
export type GetAllDaysInput = z.infer<typeof getAllDaysSchema>;
export type GetDayDetailsInput = z.infer<typeof getDayDetailsSchema>;
export type GetOverviewInput = z.infer<typeof getOverviewSchema>;

