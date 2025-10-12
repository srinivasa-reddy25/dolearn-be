import mongoose, { Document, Schema } from 'mongoose';

// Type definitions matching the exact schema
type QuizOption = {
    optionId: string;                 // e.g., "A", "B", "C", "D"
    text: string;
};

type QuizQuestion = {
    question: string;
    options: QuizOption[];
    correctOptionIds: string[]; // allow multiple correct, e.g., ["A", "B"]
    explanationMarkdown?: string;
    // Optional metadata
    difficulty?: "beginner" | "intermediate" | "advanced";
    skills?: string[];
};

type DayPlan = {
    day: number;                // 1-based within the week
    title: string;              // "Day 1: Python Basics"
    status: "not-started" | "in-progress" | "completed";
    isLocked: boolean;          // whether the day is locked (default: true)
    description?: string;
    mainContent: string;        // markdown
    assessment?: string;        // markdown (project/brief/rubric)
    quiz?: QuizQuestion[];      // optional
    capacityMinutes?: number;   // = hoursPerDay*60 (snapshot for auditing)
    dateISO?: string;           // if schedule.startDate is set
};

type Week = {
    number: number;             // 1-based
    title: string;
    description?: string;
    daysPlan: DayPlan[];        // note: camelCase "daysPlan"
};

type GenerationInput = {
    prompt: string;                                 // What the user wants to learn
    currentSkillLevel: "beginner" | "intermediate" | "advanced";
    learningDepth: "surface" | "moderate" | "deep";
    language: "en" | "es" | "fr";                   // Language preference
    resourcePreferences: ("video" | "article" | "tutorial" | "documentation" | "course" | "book" | "podcast" | "interactive" | "other")[];
    constraints?: string;                           // Optional constraints
};

export interface ILearningPath extends Document {
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;

    title: string;
    description: string;

    plan: Week[];

    schedule: {
        totalWeeks: number;
        daysPerWeek: number;      // 1..7
        hoursPerDay: number;      // used to compute capacity
        startDate?: string;       // ISO
        timezone?: string;        // e.g., "Asia/Kolkata"
    };

    generationInput?: GenerationInput;  // Store user's original input parameters

    goals: string[];
    skills: string[];

    progress?: {
        completionPercent: number;
        lastActivityId?: string;  // e.g., "W1.D3" or "W1.D3.Q1"
    };

    isFeatured?: boolean;       // If true, visible to all users on dashboard
    originalPathId?: mongoose.Types.ObjectId;  // Reference to original if this is a copy

    createdAt: Date;
    updatedAt: Date;

    version?: number;           // schema version, default 1
}

// Quiz Option Schema
const quizOptionSchema = new Schema({
    optionId: { type: String, required: true },
    text: { type: String, required: true }
}, { _id: false });

// Quiz Question Schema
const quizQuestionSchema = new Schema({
    question: { type: String, required: true },
    options: { type: [quizOptionSchema], required: true },
    correctOptionIds: { type: [String], required: true },
    explanationMarkdown: { type: String },
    difficulty: {
        type: String,
        enum: ["beginner", "intermediate", "advanced"]
    },
    skills: { type: [String] }
}, { _id: false });

// Day Plan Schema
const dayPlanSchema = new Schema({
    day: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String },
    status: { type: String, enum: ["not-started", "in-progress", "completed"], default: "not-started" },
    isLocked: { type: Boolean, default: true },
    mainContent: { type: String, required: true },
    assessment: { type: String },
    quiz: { type: [quizQuestionSchema] },
    capacityMinutes: { type: Number },
    dateISO: { type: String }
}, { _id: false });

// Week Schema
const weekSchema = new Schema({
    number: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String },
    daysPlan: { type: [dayPlanSchema], required: true }
}, { _id: false });

// Generation Input Schema - stores user's original input parameters
const generationInputSchema = new Schema({
    prompt: { type: String, required: true },
    currentSkillLevel: {
        type: String,
        enum: ["beginner", "intermediate", "advanced"],
        required: true
    },
    learningDepth: {
        type: String,
        enum: ["surface", "moderate", "deep"],
        required: true
    },
    language: {
        type: String,
        required: true,
        enum: ["en", "es", "fr"]
    },
    resourcePreferences: {
        type: [String],
        required: true,
        enum: ["video", "article", "tutorial", "documentation", "course", "book", "podcast", "interactive", "other"]
    },
    constraints: {
        type: String,
        required: false
    }
}, { _id: false });

// Learning Path Schema
const learningPathSchema = new Schema<ILearningPath>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        title: {
            type: String,
            required: true,
        },
        description: {
            type: String,
            required: true,
        },
        plan: {
            type: [weekSchema],
            required: true,
        },
        schedule: {
            totalWeeks: { type: Number, required: true },
            daysPerWeek: { type: Number, required: true, min: 1, max: 7 },
            hoursPerDay: { type: Number, required: true },
            timezone: { type: String }
        },
        generationInput: {
            type: generationInputSchema,
            required: false,
        },
        goals: {
            type: [String],
            required: true,
        },
        skills: {
            type: [String],
            required: true,
        },
        progress: {
            completionPercent: { type: Number, default: 0 },
            lastActivityId: { type: String }
        },
        isFeatured: {
            type: Boolean,
            default: false,
            index: true,
        },
        originalPathId: {
            type: Schema.Types.ObjectId,
            ref: 'LearningPath',
            required: false,
        },
        version: {
            type: Number,
            default: 1,
        },
    },
    {
        timestamps: true,
        toJSON: {
            virtuals: true,
            transform: (_doc, ret: any) => {
                delete ret.__v;
                return ret;
            },
        },
        toObject: {
            virtuals: true,
            transform: (_doc, ret: any) => {
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Indexes
learningPathSchema.index({ userId: 1, createdAt: -1 });
learningPathSchema.index({ userId: 1, 'progress.completionPercent': 1 });

// Middleware to unlock Day 1 of Week 1 on document creation
learningPathSchema.pre('save', function (next) {
    // Only run on new documents
    if (this.isNew && this.plan && this.plan.length > 0) {
        const firstWeek = this.plan[0];
        if (firstWeek.daysPlan && firstWeek.daysPlan.length > 0) {
            // Unlock the first day
            firstWeek.daysPlan[0].isLocked = false;
            firstWeek.daysPlan[0].status = 'in-progress';
        }
    }
    next();
});

export const LearningPath = mongoose.model<ILearningPath>('LearningPath', learningPathSchema);
