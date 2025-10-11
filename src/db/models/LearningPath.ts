import mongoose, { Document, Schema } from 'mongoose';
import { LearningPathPlan, DayProgress, PlanStatus } from '../../types/learningPath';

export interface ILearningPath extends Document {
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    plan: LearningPathPlan;
    status: PlanStatus;
    progress: Map<string, DayProgress>;
    createdAt: Date;
    updatedAt: Date;
}

// Day Progress Schema
const dayProgressSchema = new Schema<DayProgress>(
    {
        completed: { type: Boolean, default: false },
        checklist: { type: [Boolean], default: [] },
        sectionsDone: { type: [String], default: [] },
        timeSpent: { type: Number, min: 0 },
        notes: String,
        completedAt: String,
    },
    { _id: false }
);

// Learning Path Schema
const learningPathSchema = new Schema<ILearningPath>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        plan: {
            type: Schema.Types.Mixed,
            required: true,
        },
        status: {
            type: String,
            enum: ['Active', 'Archived'],
            default: 'Active',
            index: true,
        },
        progress: {
            type: Map,
            of: dayProgressSchema,
            default: () => new Map(),
        },
    },
    {
        timestamps: true,
        toJSON: {
            virtuals: true,
            transform: (_doc, ret: any) => {
                // Convert Map to Object for JSON serialization
                if (ret.progress instanceof Map) {
                    ret.progress = Object.fromEntries(ret.progress);
                }
                delete ret.__v;
                return ret;
            },
        },
        toObject: {
            virtuals: true,
            transform: (_doc, ret: any) => {
                // Convert Map to Object
                if (ret.progress instanceof Map) {
                    ret.progress = Object.fromEntries(ret.progress);
                }
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Virtual: Calculate overall progress percentage
learningPathSchema.virtual('overallProgress').get(function () {
    if (!this.plan || !this.progress) return 0;

    let totalDays = 0;
    let completedDays = 0;

    // Count total days in the plan
    if (this.plan.weeks) {
        this.plan.weeks.forEach((week) => {
            totalDays += week.days?.length || 0;
        });
    }

    if (this.plan.months) {
        this.plan.months.forEach((month) => {
            month.weeks?.forEach((week) => {
                totalDays += week.days?.length || 0;
            });
        });
    }

    if (totalDays === 0) return 0;

    // Count completed days
    this.progress.forEach((dayProgress) => {
        if (dayProgress.completed) {
            completedDays++;
        }
    });

    return Math.round((completedDays / totalDays) * 100);
});

// Virtual: Get current day/week
learningPathSchema.virtual('currentPosition').get(function () {
    if (!this.plan || !this.progress) return null;

    const completedDays = Array.from(this.progress.values()).filter((p) => p.completed).length;

    let dayCount = 0;
    let currentWeek = 1;
    let currentDay = 1;

    const weeks = this.plan.weeks || [];
    if (this.plan.months) {
        this.plan.months.forEach((month) => {
            weeks.push(...(month.weeks || []));
        });
    }

    for (let i = 0; i < weeks.length; i++) {
        const week = weeks[i];
        const daysInWeek = week.days?.length || 0;

        if (dayCount + daysInWeek > completedDays) {
            currentWeek = i + 1;
            currentDay = completedDays - dayCount + 1;
            break;
        }

        dayCount += daysInWeek;
    }

    return {
        week: currentWeek,
        day: currentDay,
        completedDays,
    };
});

// Virtual: Total study time
learningPathSchema.virtual('totalStudyTime').get(function () {
    if (!this.progress) return 0;

    let totalMinutes = 0;
    this.progress.forEach((dayProgress) => {
        totalMinutes += dayProgress.timeSpent || 0;
    });

    return totalMinutes;
});

// Method: Mark day as complete
learningPathSchema.methods.markDayComplete = function (dayKey: string, timeSpent?: number) {
    const dayProgress = this.progress.get(dayKey) || {
        completed: false,
        checklist: [],
        sectionsDone: [],
    };

    dayProgress.completed = true;
    dayProgress.completedAt = new Date().toISOString();
    if (timeSpent !== undefined) {
        dayProgress.timeSpent = (dayProgress.timeSpent || 0) + timeSpent;
    }

    this.progress.set(dayKey, dayProgress);
};

// Method: Update checklist item
learningPathSchema.methods.updateChecklist = function (
    dayKey: string,
    checklistIndex: number,
    completed: boolean
) {
    const dayProgress = this.progress.get(dayKey) || {
        completed: false,
        checklist: [],
        sectionsDone: [],
    };

    // Ensure checklist array is large enough
    while (dayProgress.checklist.length <= checklistIndex) {
        dayProgress.checklist.push(false);
    }

    dayProgress.checklist[checklistIndex] = completed;
    this.progress.set(dayKey, dayProgress);
};

// Method: Mark section as done
learningPathSchema.methods.markSectionDone = function (dayKey: string, sectionTitle: string) {
    const dayProgress = this.progress.get(dayKey) || {
        completed: false,
        checklist: [],
        sectionsDone: [],
    };

    if (!dayProgress.sectionsDone.includes(sectionTitle)) {
        dayProgress.sectionsDone.push(sectionTitle);
    }

    this.progress.set(dayKey, dayProgress);
};

// Indexes
learningPathSchema.index({ userId: 1, status: 1 });
learningPathSchema.index({ userId: 1, createdAt: -1 });
learningPathSchema.index({ status: 1, createdAt: -1 });
learningPathSchema.index({ 'plan.topic': 1 });
learningPathSchema.index({ 'plan.difficulty': 1 });
learningPathSchema.index({ 'plan.tags': 1 });

export const LearningPath = mongoose.model<ILearningPath>('LearningPath', learningPathSchema);
