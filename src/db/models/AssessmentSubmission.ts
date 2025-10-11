import mongoose, { Document, Schema } from 'mongoose';
import { AssessmentType, DayKey } from '../../types/learningPath';

export interface IAssessmentSubmission extends Document {
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    planId: mongoose.Types.ObjectId;
    dayKey: DayKey;
    type: AssessmentType;
    payload: {
        answers?: Array<{
            questionId: string;
            answer: any;
            isCorrect?: boolean;
            pointsAwarded?: number;
        }>;
        codeSubmissions?: Array<{
            taskId: string;
            code: string;
            language: string;
            passed?: boolean;
            testResults?: Array<{
                testCase: number;
                passed: boolean;
                output?: string;
                error?: string;
            }>;
        }>;
        timeSpent?: number;
        [key: string]: any;
    };
    autoScore?: {
        score: number;
        maxScore: number;
        percentage: number;
        breakdown?: Record<string, number>;
    };
    aiFeedback?: {
        overall: string;
        strengths: string[];
        improvements: string[];
        suggestions: string[];
        generatedAt: string;
        model?: string;
    };
    rubricApplied?: Array<{
        criterion: string;
        pointsAwarded: number;
        maxPoints: number;
        feedback?: string;
    }>;
    submittedAt: Date;
    gradedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const assessmentSubmissionSchema = new Schema<IAssessmentSubmission>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        planId: {
            type: Schema.Types.ObjectId,
            ref: 'LearningPath',
            required: true,
            index: true,
        },
        dayKey: {
            type: String,
            required: true,
            index: true,
        },
        type: {
            type: String,
            enum: ['MCQ', 'Coding', 'Mixed'],
            required: true,
        },
        payload: {
            type: Schema.Types.Mixed,
            required: true,
        },
        autoScore: {
            score: { type: Number, min: 0 },
            maxScore: { type: Number, min: 0 },
            percentage: { type: Number, min: 0, max: 100 },
            breakdown: { type: Map, of: Number },
        },
        aiFeedback: {
            overall: String,
            strengths: [String],
            improvements: [String],
            suggestions: [String],
            generatedAt: String,
            model: String,
        },
        rubricApplied: [
            {
                criterion: { type: String, required: true },
                pointsAwarded: { type: Number, required: true, min: 0 },
                maxPoints: { type: Number, required: true, min: 0 },
                feedback: String,
            },
        ],
        submittedAt: {
            type: Date,
            default: Date.now,
        },
        gradedAt: Date,
    },
    {
        timestamps: true,
        toJSON: {
            transform: (_doc, ret: any) => {
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Virtual: Calculate final score
assessmentSubmissionSchema.virtual('finalScore').get(function () {
    if (this.autoScore) {
        return this.autoScore.score;
    }

    if (this.rubricApplied && this.rubricApplied.length > 0) {
        return this.rubricApplied.reduce((sum, item) => sum + item.pointsAwarded, 0);
    }

    return 0;
});

// Virtual: Calculate max possible score
assessmentSubmissionSchema.virtual('maxPossibleScore').get(function () {
    if (this.autoScore) {
        return this.autoScore.maxScore;
    }

    if (this.rubricApplied && this.rubricApplied.length > 0) {
        return this.rubricApplied.reduce((sum, item) => sum + item.maxPoints, 0);
    }

    return 0;
});

// Virtual: Pass/fail status
assessmentSubmissionSchema.virtual('passed').get(function () {
    if (!this.autoScore && (!this.rubricApplied || this.rubricApplied.length === 0)) {
        return null; // Not graded yet
    }

    const percentage = this.autoScore
        ? this.autoScore.percentage
        : (this.get('finalScore') / this.get('maxPossibleScore')) * 100;

    return percentage >= 60; // Default passing threshold
});

// Method: Auto-grade MCQ
assessmentSubmissionSchema.methods.autoGradeMCQ = function () {
    if (this.type !== 'MCQ' && this.type !== 'Mixed') {
        throw new Error('Cannot auto-grade non-MCQ assessment');
    }

    if (!this.payload.answers || this.payload.answers.length === 0) {
        throw new Error('No answers to grade');
    }

    let score = 0;
    const maxScore = this.payload.answers.length;

    this.payload.answers = this.payload.answers.map((answer: any) => {
        if (answer.isCorrect) {
            score++;
            return { ...answer, pointsAwarded: 1 };
        }
        return { ...answer, pointsAwarded: 0 };
    });

    this.autoScore = {
        score,
        maxScore,
        percentage: Math.round((score / maxScore) * 100),
    };

    this.gradedAt = new Date();
};

// Method: Apply rubric scoring
assessmentSubmissionSchema.methods.applyRubric = function (
    rubric: Array<{
        criterion: string;
        pointsAwarded: number;
        maxPoints: number;
        feedback?: string;
    }>
) {
    this.rubricApplied = rubric;
    this.gradedAt = new Date();

    const totalAwarded = rubric.reduce((sum, item) => sum + item.pointsAwarded, 0);
    const totalMax = rubric.reduce((sum, item) => sum + item.maxPoints, 0);

    // Also set autoScore for consistency
    this.autoScore = {
        score: totalAwarded,
        maxScore: totalMax,
        percentage: totalMax > 0 ? Math.round((totalAwarded / totalMax) * 100) : 0,
    };
};

// Indexes
assessmentSubmissionSchema.index({ userId: 1, planId: 1 });
assessmentSubmissionSchema.index({ userId: 1, submittedAt: -1 });
assessmentSubmissionSchema.index({ planId: 1, dayKey: 1 });
assessmentSubmissionSchema.index({ type: 1, submittedAt: -1 });
assessmentSubmissionSchema.index({ 'autoScore.percentage': -1 });

export const AssessmentSubmission = mongoose.model<IAssessmentSubmission>(
    'AssessmentSubmission',
    assessmentSubmissionSchema
);
