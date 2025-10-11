// Core Learning Path Types

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type LearningStyle = 'visual' | 'auditory' | 'reading' | 'kinesthetic' | 'mixed';
export type ResourceType = 'video' | 'article' | 'tutorial' | 'documentation' | 'course' | 'book' | 'podcast' | 'interactive' | 'other';
export type PlanStatus = 'Active' | 'Archived';
export type AssessmentType = 'MCQ' | 'Coding' | 'Mixed';

// Resource Item
export interface ResourceItem {
    title: string;
    url: string;
    type: ResourceType;
    estimatedMinutes?: number;
    difficulty?: DifficultyLevel;
    isFree?: boolean;
    description?: string;
    author?: string;
    rating?: number;
}

// Checklist Item
export interface ChecklistItem {
    id: string;
    text: string;
    completed?: boolean;
}

// MCQ Question
export interface MCQ {
    id: string;
    question: string;
    options: string[];
    correctAnswer: number; // index of correct option
    explanation?: string;
    difficulty?: DifficultyLevel;
}

// Coding Task
export interface CodingTask {
    id: string;
    title: string;
    description: string;
    starterCode?: string;
    testCases?: Array<{
        input: string;
        expectedOutput: string;
        isHidden?: boolean;
    }>;
    hints?: string[];
    difficulty?: DifficultyLevel;
    language?: string;
}

// Section Types

export interface ItemsSection {
    type: 'Items';
    title: string;
    items: ResourceItem[];
    notes?: string;
}

export interface ConceptExplainerSection {
    type: 'ConceptExplainer';
    title: string;
    concept: string;
    explanation: string;
    examples?: string[];
    visualAids?: string[]; // URLs to diagrams, images
    keyTakeaways?: string[];
}

export interface WarmupQuizSection {
    type: 'WarmupQuiz';
    title: string;
    questions: MCQ[];
    timeLimit?: number; // minutes
    passingScore?: number; // percentage
}

export interface InteractiveCodingSection {
    type: 'InteractiveCoding';
    title: string;
    description: string;
    tasks: CodingTask[];
    environment?: string; // e.g., 'javascript', 'python', 'typescript'
}

export interface HandsOnMiniProjectSection {
    type: 'HandsOnMiniProject';
    title: string;
    description: string;
    objectives: string[];
    requirements: string[];
    starterFiles?: Array<{
        filename: string;
        content: string;
    }>;
    completionCriteria: string[];
    estimatedHours?: number;
}

export interface ReflectionSection {
    type: 'Reflection';
    title: string;
    prompts: string[];
    guidedQuestions?: string[];
}

export interface FlashcardsSection {
    type: 'Flashcards';
    title: string;
    cards: Array<{
        id: string;
        front: string;
        back: string;
        tags?: string[];
    }>;
}

export interface DebugDiarySection {
    type: 'DebugDiary';
    title: string;
    scenarios: Array<{
        id: string;
        buggyCode: string;
        description: string;
        hints?: string[];
        solution?: string;
        explanation?: string;
    }>;
}

export interface ChallengeProblemSection {
    type: 'ChallengeProblem';
    title: string;
    problem: string;
    difficulty: DifficultyLevel;
    constraints?: string[];
    examples?: Array<{
        input: string;
        output: string;
        explanation?: string;
    }>;
    hints?: string[];
    testCases?: CodingTask['testCases'];
}

export interface RecapSection {
    type: 'Recap';
    title: string;
    summary: string;
    keyPoints: string[];
    reviewQuestions?: string[];
}

export interface StretchReadingSection {
    type: 'StretchReading';
    title: string;
    resources: ResourceItem[];
    optional: boolean;
    notes?: string;
}

export interface RealWorldCaseStudySection {
    type: 'RealWorldCaseStudy';
    title: string;
    company?: string;
    scenario: string;
    challenges: string[];
    solution: string;
    outcomes?: string[];
    lessons: string[];
    discussionPoints?: string[];
}

// Union type for all section types
export type Section =
    | ItemsSection
    | ConceptExplainerSection
    | WarmupQuizSection
    | InteractiveCodingSection
    | HandsOnMiniProjectSection
    | ReflectionSection
    | FlashcardsSection
    | DebugDiarySection
    | ChallengeProblemSection
    | RecapSection
    | StretchReadingSection
    | RealWorldCaseStudySection;

// Day Plan
export interface DayPlan {
    day: number; // Day number within the week
    date?: string; // ISO date string
    title: string;
    description?: string;
    learningObjectives: string[];
    sections: Section[];
    estimatedMinutes: number;
    checklist: ChecklistItem[];
    assessment?: AssessmentPlan;
}

// Assessment Plan
export interface AssessmentPlan {
    type: AssessmentType;
    title: string;
    description?: string;
    questions?: MCQ[];
    codingTasks?: CodingTask[];
    timeLimit?: number; // minutes
    passingScore?: number; // percentage
    rubric?: Array<{
        criterion: string;
        maxPoints: number;
        description: string;
    }>;
}

// Week Plan
export interface WeekPlan {
    week: number;
    startDate?: string; // ISO date string
    endDate?: string; // ISO date string
    title: string;
    description?: string;
    focus: string; // Main focus/theme of the week
    days: DayPlan[];
    weeklyGoals: string[];
    weeklyProject?: HandsOnMiniProjectSection;
    weeklyAssessment?: AssessmentPlan;
}

// Month Plan
export interface MonthPlan {
    month: number;
    title: string;
    description?: string;
    weeks: WeekPlan[];
    monthlyGoals: string[];
    milestones: string[];
}

// Complete Learning Path Plan
export interface LearningPathPlan {
    title: string;
    description: string;
    topic: string;
    difficulty: DifficultyLevel;
    totalDurationWeeks: number;
    estimatedHoursPerWeek: number;
    prerequisites?: string[];
    outcomes: string[];
    months?: MonthPlan[];
    weeks?: WeekPlan[]; // For plans without month grouping
    tags?: string[];
    version?: string;
    createdBy?: 'ai' | 'manual' | 'hybrid';
    metadata?: {
        aiModel?: string;
        generatedAt?: string;
        updatedAt?: string;
        [key: string]: any;
    };
}

// Progress Tracking
export interface DayProgress {
    completed: boolean;
    checklist: boolean[]; // Corresponds to checklist items
    sectionsDone: string[]; // Section titles or IDs that are completed
    timeSpent?: number; // minutes
    notes?: string;
    completedAt?: string; // ISO date string
}

export type ProgressMap = Map<string, DayProgress>; // dayKey format: "YYYY-MM-DD" or "week-X-day-Y"

// User Preferences
export interface LearningPreferences {
    language?: string;
    resourcePreferences?: ResourceType[];
    learningStyle?: LearningStyle;
    dailyGoalMinutes?: number;
    preferredStudyTime?: string; // e.g., "morning", "afternoon", "evening"
    notificationsEnabled?: boolean;
    weeklyGoalDays?: number;
}

// User Stats
export interface UserStats {
    streakDays: number;
    totalStudyMinutes: number;
    completedPlans: number;
    lastStudyDate?: string; // ISO date string
    totalAssessmentsPassed?: number;
    averageScore?: number;
}

// Assessment Submission
export interface AssessmentSubmissionData {
    userId: string;
    planId: string;
    dayKey: string;
    type: AssessmentType;
    payload: {
        answers?: Array<{
            questionId: string;
            answer: any;
            isCorrect?: boolean;
        }>;
        codeSubmissions?: Array<{
            taskId: string;
            code: string;
            language: string;
            passed?: boolean;
            testResults?: Array<{
                testCase: number;
                passed: boolean;
                error?: string;
            }>;
        }>;
        timeSpent?: number; // minutes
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
    submittedAt: string;
    gradedAt?: string;
}

// Helper type for creating day keys
export type DayKey = string; // Format: "YYYY-MM-DD" or "week-X-day-Y"

// Lean versions for queries (without Mongoose Document methods)
export type LearningPathLean = {
    _id: string;
    userId: string;
    plan: LearningPathPlan;
    status: PlanStatus;
    progress: Record<string, DayProgress>; // Map serialized to object
    createdAt: Date;
    updatedAt: Date;
};

export type UserLean = {
    _id: string;
    firebaseUid: string;
    email: string;
    name: string;
    timezone?: string;
    preferences?: LearningPreferences;
    stats?: UserStats;
    role: 'student' | 'admin';
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
};

export type AssessmentSubmissionLean = {
    _id: string;
    userId: string;
    planId: string;
    dayKey: DayKey;
    type: AssessmentType;
    payload: any;
    autoScore?: AssessmentSubmissionData['autoScore'];
    aiFeedback?: AssessmentSubmissionData['aiFeedback'];
    rubricApplied?: AssessmentSubmissionData['rubricApplied'];
    createdAt: Date;
    updatedAt: Date;
};
