import { z } from 'zod';
import {
    difficultySchema,
    learningStyleSchema,
    resourceTypeSchema,
    assessmentTypeSchema,
    planStatusSchema,
    timezoneSchema,
    dateStringSchema,
    durationUnitSchema,
    objectIdSchema,
    languageSchema,
} from './common';

// Duration schema
const durationSchema = z.object({
    value: z.number().int().positive().min(1).max(365),
    unit: durationUnitSchema,
});

// Assessment preference schema
const assessmentPreferenceSchema = z.object({
    frequency: z.enum(['daily', 'weekly', 'end-of-module']).optional(),
    types: z.array(assessmentTypeSchema).optional(),
    difficulty: difficultySchema.optional(),
});

// Constraints schema
const constraintsSchema = z.object({
    avoidTopics: z.array(z.string()).optional(),
    focusAreas: z.array(z.string()).optional(),
    skipBasics: z.boolean().optional(),
    includeProjects: z.boolean().optional(),
    realWorldExamples: z.boolean().optional(),
});

// Generate Plan Input Schema
export const generatePlanInputSchema = z.object({
    body: z.object({
        topic: z
            .string()
            .min(2, 'Topic must be at least 2 characters')
            .max(200, 'Topic too long')
            .trim(),

        language: languageSchema.default('en'),

        currentSkillLevel: difficultySchema,

        duration: durationSchema.refine(
            (d) => {
                // Maximum 12 months or equivalent
                if (d.unit === 'months') return d.value <= 12;
                if (d.unit === 'weeks') return d.value <= 52;
                if (d.unit === 'days') return d.value <= 365;
                return true;
            },
            { message: 'Duration exceeds maximum allowed (12 months)' }
        ),

        hoursPerDay: z
            .number()
            .positive()
            .min(0.5, 'Minimum 0.5 hours per day')
            .max(12, 'Maximum 12 hours per day'),

        daysPerWeek: z
            .number()
            .int()
            .min(1, 'Minimum 1 day per week')
            .max(7, 'Maximum 7 days per week'),

        resourcePreferences: z
            .array(resourceTypeSchema)
            .min(1, 'Select at least one resource type')
            .max(10, 'Too many resource types')
            .default(['video', 'article', 'tutorial']),

        depth: z
            .enum(['surface', 'moderate', 'deep'])
            .describe('How deep to go into the topic')
            .default('moderate'),

        learningStyle: learningStyleSchema.default('mixed'),

        assessmentPreference: assessmentPreferenceSchema.optional(),

        constraints: constraintsSchema.optional(),

        startDate: dateStringSchema.optional(),

        timezone: timezoneSchema.default('UTC'),

        // Optional: Previous knowledge
        prerequisites: z.array(z.string()).max(20).optional(),

        // Optional: Specific goals
        goals: z.array(z.string()).max(10).optional(),

        // Optional: Target role or use case
        targetRole: z.string().max(100).optional(),
    }),
});

// Update Progress Input Schema
export const updateProgressInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
    body: z.object({
        dayPath: z
            .string()
            .regex(
                /^(week-\d+-day-\d+|\d{4}-\d{2}-\d{2}|month-\d+-week-\d+-day-\d+)$/,
                'Invalid day path format'
            ),

        checklist: z.array(z.boolean()).optional(),

        sectionsDone: z.array(z.string()).optional(),

        status: z.enum(['not-started', 'in-progress', 'completed']).optional(),

        timeSpent: z.number().min(0).max(1440).optional(), // Max 24 hours in minutes

        notes: z.string().max(5000).optional(),

        completed: z.boolean().optional(),
    }),
});

// Get Progress Input Schema
export const getProgressInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
    query: z.object({
        dayPath: z.string().optional(),
    }).optional(),
});

// Create Plan Input Schema (manual plan creation)
export const createPlanInputSchema = z.object({
    body: z.object({
        plan: z.object({
            title: z.string().min(3, 'Title must be at least 3 characters').max(200),
            description: z.string().min(10, 'Description must be at least 10 characters').max(2000),
            topic: z.string().min(2).max(200),
            difficulty: difficultySchema,
            totalDurationWeeks: z.number().int().positive().min(1).max(52),
            estimatedHoursPerWeek: z.number().positive().min(1).max(60),
            prerequisites: z.array(z.string()).optional(),
            outcomes: z.array(z.string()).min(1, 'At least one outcome required'),
            weeks: z.array(z.any()).min(1, 'At least one week required'), // Detailed validation would be complex
            tags: z.array(z.string()).max(20).optional(),
            metadata: z.record(z.string(), z.any()).optional(),
        }),
        status: planStatusSchema.optional(),
    }),
});

// Update Plan Input Schema
export const updatePlanInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
    body: z.object({
        plan: z.object({
            title: z.string().min(3).max(200).optional(),
            description: z.string().min(10).max(2000).optional(),
            difficulty: difficultySchema.optional(),
            estimatedHoursPerWeek: z.number().positive().min(1).max(60).optional(),
            tags: z.array(z.string()).max(20).optional(),
            // Allow partial updates
        }).optional(),
        status: planStatusSchema.optional(),
    }),
});

// Get Plans Query Schema
export const getPlansQuerySchema = z.object({
    query: z.object({
        page: z.string().optional().default('1'),
        limit: z.string().optional().default('10'),
        status: planStatusSchema.optional(),
        topic: z.string().optional(),
        difficulty: difficultySchema.optional(),
        tags: z.string().optional(), // Comma-separated
        sort: z.enum(['createdAt', 'updatedAt', 'title']).optional().default('createdAt'),
        order: z.enum(['asc', 'desc']).optional().default('desc'),
    }),
});

// Delete Plan Input Schema
export const deletePlanInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
});

// Archive/Unarchive Plan Input Schema
export const archivePlanInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
    body: z.object({
        status: planStatusSchema,
    }),
});

// Mark Day Complete Input Schema
export const markDayCompleteInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
        dayKey: z.string(),
    }),
    body: z.object({
        timeSpent: z.number().min(0).max(1440).optional(),
        notes: z.string().max(5000).optional(),
    }),
});

// Get Day Details Schema
export const getDayDetailsInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
    query: z.object({
        dayPath: z.string().regex(
            /^(week-\d+-day-\d+|\d{4}-\d{2}-\d{2}|month-\d+-week-\d+-day-\d+)$/
        ),
    }),
});

// Bulk Update Progress Schema (for offline sync)
export const bulkUpdateProgressInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
    body: z.object({
        updates: z.array(
            z.object({
                dayPath: z.string(),
                checklist: z.array(z.boolean()).optional(),
                sectionsDone: z.array(z.string()).optional(),
                timeSpent: z.number().min(0).optional(),
                completed: z.boolean().optional(),
                notes: z.string().max(5000).optional(),
            })
        ).min(1).max(100), // Max 100 updates at once
    }),
});
