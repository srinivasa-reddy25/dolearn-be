import { z } from 'zod';
import { objectIdSchema, assessmentTypeSchema } from './common';

// MCQ Answer Schema
const mcqAnswerSchema = z.object({
    questionId: z.string().min(1, 'Question ID required'),
    answer: z.union([
        z.number().int().min(0), // Answer index
        z.string(), // Answer text
        z.array(z.number().int().min(0)), // Multiple answers
    ]),
    timeSpent: z.number().min(0).optional(), // Seconds spent on this question
});

// Coding Submission Schema
const codingSubmissionSchema = z.object({
    taskId: z.string().min(1, 'Task ID required'),
    code: z.string().min(1, 'Code cannot be empty').max(50000, 'Code too long'),
    language: z.string().min(1, 'Programming language required'),
    timeSpent: z.number().min(0).optional(), // Seconds spent on this task
});

// MCQ Payload Schema
const mcqPayloadSchema = z.object({
    answers: z
        .array(mcqAnswerSchema)
        .min(1, 'At least one answer required')
        .max(100, 'Too many answers'),
    timeSpent: z.number().min(0).optional(), // Total time in seconds
});

// Coding Payload Schema
const codingPayloadSchema = z.object({
    codeSubmissions: z
        .array(codingSubmissionSchema)
        .min(1, 'At least one code submission required')
        .max(20, 'Too many code submissions'),
    timeSpent: z.number().min(0).optional(), // Total time in seconds
    environment: z.string().optional(), // Execution environment info
});

// Mixed Payload Schema (combines both)
const mixedPayloadSchema = z.object({
    answers: z.array(mcqAnswerSchema).optional(),
    codeSubmissions: z.array(codingSubmissionSchema).optional(),
    timeSpent: z.number().min(0).optional(),
}).refine(
    (data) => data.answers || data.codeSubmissions,
    { message: 'Must provide either answers or code submissions for mixed assessment' }
);

// Assessment Submit Input Schema
export const assessmentSubmitInputSchema = z.object({
    body: z.object({
        planId: objectIdSchema,

        dayPath: z.string().regex(
            /^(week-\d+-day-\d+|\d{4}-\d{2}-\d{2}|month-\d+-week-\d+-day-\d+)$/,
            'Invalid day path format'
        ),

        type: assessmentTypeSchema,

        payload: z.union([mcqPayloadSchema, codingPayloadSchema, mixedPayloadSchema]),
    }).refine(
        (data) => {
            // Validate payload matches type
            if (data.type === 'MCQ') {
                return 'answers' in data.payload;
            }
            if (data.type === 'Coding') {
                return 'codeSubmissions' in data.payload;
            }
            if (data.type === 'Mixed') {
                return 'answers' in data.payload || 'codeSubmissions' in data.payload;
            }
            return true;
        },
        {
            message: 'Payload must match assessment type',
            path: ['payload'],
        }
    ),
});

// Rubric Criterion Schema
const rubricCriterionSchema = z.object({
    criterion: z.string().min(1, 'Criterion name required'),
    pointsAwarded: z.number().min(0),
    maxPoints: z.number().positive(),
    feedback: z.string().max(1000).optional(),
}).refine(
    (data) => data.pointsAwarded <= data.maxPoints,
    { message: 'Points awarded cannot exceed max points' }
);

// Grade Assessment Input Schema (for manual grading)
export const gradeAssessmentInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
    body: z.object({
        rubric: z.array(rubricCriterionSchema).min(1, 'At least one rubric criterion required').optional(),

        aiFeedback: z.object({
            overall: z.string().min(10, 'Overall feedback too short').max(5000),
            strengths: z.array(z.string()).max(20),
            improvements: z.array(z.string()).max(20),
            suggestions: z.array(z.string()).max(20),
            model: z.string().optional(),
        }).optional(),

        manualScore: z.object({
            score: z.number().min(0),
            maxScore: z.number().positive(),
        }).optional(),
    }),
});

// Generate Feedback Input Schema
export const generateFeedbackInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
    body: z.object({
        includeCodeReview: z.boolean().optional().default(false),
        detailLevel: z.enum(['brief', 'detailed', 'comprehensive']).optional().default('detailed'),
    }),
});

// Get Assessments Query Schema
export const getAssessmentsQuerySchema = z.object({
    query: z.object({
        page: z.string().optional().default('1'),
        limit: z.string().optional().default('10'),
        planId: objectIdSchema.optional(),
        dayKey: z.string().optional(),
        type: assessmentTypeSchema.optional(),
        minScore: z.string().optional().transform((v) => v ? parseFloat(v) : undefined).pipe(
            z.number().min(0).max(100).optional()
        ),
        passed: z.enum(['true', 'false']).optional(),
        sort: z.enum(['submittedAt', 'gradedAt', 'score']).optional().default('submittedAt'),
        order: z.enum(['asc', 'desc']).optional().default('desc'),
    }),
});

// Get Assessment Stats Query Schema
export const getAssessmentStatsInputSchema = z.object({
    params: z.object({
        planId: objectIdSchema,
    }),
    query: z.object({
        groupBy: z.enum(['day', 'week', 'type']).optional().default('week'),
        startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    }),
});

// Retry Assessment Input Schema
export const retryAssessmentInputSchema = z.object({
    params: z.object({
        id: objectIdSchema, // Original assessment ID
    }),
    body: z.object({
        payload: z.union([mcqPayloadSchema, codingPayloadSchema, mixedPayloadSchema]),
    }),
});

// Get Assessment By ID Schema
export const getAssessmentByIdInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
    query: z.object({
        includeCorrectAnswers: z.enum(['true', 'false']).optional().default('false'),
    }),
});

// Delete Assessment Input Schema (for testing/admin)
export const deleteAssessmentInputSchema = z.object({
    params: z.object({
        id: objectIdSchema,
    }),
});

// Bulk Submit Assessments Schema (for offline sync)
export const bulkSubmitAssessmentsInputSchema = z.object({
    body: z.object({
        assessments: z.array(
            z.object({
                planId: objectIdSchema,
                dayPath: z.string(),
                type: assessmentTypeSchema,
                payload: z.union([mcqPayloadSchema, codingPayloadSchema, mixedPayloadSchema]),
            })
        ).min(1).max(50), // Max 50 assessments at once
    }),
});

// Compare Assessments Input Schema
export const compareAssessmentsInputSchema = z.object({
    body: z.object({
        assessmentIds: z.array(objectIdSchema).min(2, 'Need at least 2 assessments').max(10),
    }),
});

// Assessment Analytics Input Schema
export const assessmentAnalyticsInputSchema = z.object({
    query: z.object({
        planId: objectIdSchema.optional(),
        startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        type: assessmentTypeSchema.optional(),
        groupBy: z.enum(['day', 'week', 'month', 'type']).optional().default('week'),
    }),
});
