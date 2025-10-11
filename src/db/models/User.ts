import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import { LearningPreferences, UserStats } from '../../types/learningPath';

export interface IUser extends Document {
    _id: mongoose.Types.ObjectId;
    firebaseUid: string;
    email: string;
    password?: string;
    name: string;
    timezone?: string;
    preferences?: LearningPreferences;
    stats: UserStats;
    role: 'student' | 'admin';
    profile?: {
        bio?: string;
        avatar?: string;
    };
    isActive: boolean;
    isEmailVerified: boolean;
    lastLoginAt?: Date;
    createdAt: Date;
    updatedAt: Date;
    comparePassword?(candidatePassword: string): Promise<boolean>;
}

const learningPreferencesSchema = new Schema<LearningPreferences>(
    {
        language: { type: String, default: 'en' },
        resourcePreferences: {
            type: [String],
            enum: ['video', 'article', 'tutorial', 'documentation', 'course', 'book', 'podcast', 'interactive', 'other'],
            default: [],
        },
        learningStyle: {
            type: String,
            enum: ['visual', 'auditory', 'reading', 'kinesthetic', 'mixed'],
            default: 'mixed',
        },
        dailyGoalMinutes: { type: Number, default: 60 },
        preferredStudyTime: { type: String, default: 'morning' },
        notificationsEnabled: { type: Boolean, default: true },
        weeklyGoalDays: { type: Number, default: 5, min: 1, max: 7 },
    },
    { _id: false }
);

const userStatsSchema = new Schema<UserStats>(
    {
        streakDays: { type: Number, default: 0, min: 0 },
        totalStudyMinutes: { type: Number, default: 0, min: 0 },
        completedPlans: { type: Number, default: 0, min: 0 },
        lastStudyDate: String,
        totalAssessmentsPassed: { type: Number, default: 0, min: 0 },
        averageScore: { type: Number, min: 0, max: 100 },
    },
    { _id: false }
);

const userSchema = new Schema<IUser>(
    {
        firebaseUid: {
            type: String,
            required: true,
            unique: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            minlength: 8,
            select: false,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        timezone: {
            type: String,
            default: 'UTC',
        },
        preferences: {
            type: learningPreferencesSchema,
            default: () => ({}),
        },
        stats: {
            type: userStatsSchema,
            default: () => ({
                streakDays: 0,
                totalStudyMinutes: 0,
                completedPlans: 0,
            }),
        },
        role: {
            type: String,
            enum: ['student', 'admin'],
            default: 'student',
        },
        profile: {
            bio: String,
            avatar: String,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        lastLoginAt: Date,
    },
    {
        timestamps: true,
        toJSON: {
            transform: (_doc, ret: any) => {
                delete ret.password;
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Hash password before saving (if password is set)
userSchema.pre('save', async function (next) {
    if (!this.password || !this.isModified('password')) return next();

    try {
        const salt = await bcrypt.genSalt(12);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error as Error);
    }
});

// Compare password method (optional, for users with passwords)
userSchema.methods.comparePassword = async function (
    candidatePassword: string
): Promise<boolean> {
    if (!this.password) return false;
    return bcrypt.compare(candidatePassword, this.password);
};

// Update streak logic
userSchema.methods.updateStreak = function () {
    const today = new Date().toISOString().split('T')[0];
    const lastStudy = this.stats.lastStudyDate;

    if (!lastStudy) {
        // First time studying
        this.stats.streakDays = 1;
    } else if (lastStudy === today) {
        // Already studied today, no change
        return;
    } else {
        const lastDate = new Date(lastStudy);
        const todayDate = new Date(today);
        const diffDays = Math.floor(
            (todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        if (diffDays === 1) {
            // Consecutive day
            this.stats.streakDays += 1;
        } else {
            // Streak broken
            this.stats.streakDays = 1;
        }
    }

    this.stats.lastStudyDate = today;
};

// Indexes for performance
// Note: firebaseUid and email already have unique indexes from schema definition
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ 'stats.streakDays': -1 });
userSchema.index({ 'stats.totalStudyMinutes': -1 });

export const User = mongoose.model<IUser>('User', userSchema);
