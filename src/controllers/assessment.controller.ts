import { Request, Response } from 'express';
import { AssessmentSubmission } from '../db/models/AssessmentSubmission';
import { LearningPath } from '../db/models/LearningPath';
import { HttpResponse } from '../utils/http';
import { asyncHandler } from '../middleware/error';
import { generateFeedback as generateAIFeedback } from '../services/assessment/feedback';
import * as scorer from '../services/assessment/scorer';
import { createLogger } from '../config/logger';

const logger = createLogger('assessment-controller');

/**
 * Find assessment plan from learning path structure
 */
function findAssessmentPlan(plan: any, dayPath: string): any {
    // Parse dayPath like "week-1-day-1" or "2025-01-06"
    const match = dayPath.match(/week-(\d+)-day-(\d+)/);
    if (!match) return null;

    const weekNum = parseInt(match[1], 10);
    const dayNum = parseInt(match[2], 10);

    const week = plan.weeks?.find((w: any) => w.weekNumber === weekNum);
    const day = week?.days?.find((d: any) => d.dayNumber === dayNum);

    return day?.assessment || day?.sections?.find((s: any) => s.type === 'assessment');
}

export const submitAssessment = asyncHandler(async (req: Request, res: Response) => {
    const { planId, dayPath, type, payload } = req.body;

    // Verify learning path exists and belongs to user
    const learningPath = await LearningPath.findOne({
        _id: planId,
        userId: req.userId,
    });

    if (!learningPath) {
        return HttpResponse.notFound(res, 'Learning path not found');
    }

    // Find the assessment plan for this day
    const assessmentPlan = findAssessmentPlan(learningPath.plan, dayPath);

    let autoScore: any = null;
    const rubricApplied: any[] = [];

    // Score based on assessment type
    if (type === 'MCQ') {
        // Extract answer key from assessment plan (hidden from GET responses)
        const answerKey = scorer.extractAnswerKey(assessmentPlan);

        const mcqAnswers = payload.answers.map((a: any) => ({
            questionId: a.questionId,
            answer: a.answer,
        }));

        const scoreResult = scorer.scoreMCQ(mcqAnswers, answerKey);

        autoScore = {
            score: scoreResult.score,
            maxScore: scoreResult.maxScore,
            percentage: scoreResult.percentage,
            breakdown: scoreResult.breakdown.map((b: any) => ({
                criterion: `Question ${b.questionId}`,
                pointsAwarded: b.pointsAwarded,
                maxPoints: b.maxPoints,
                feedback: b.correct ? 'Correct' : 'Incorrect',
            })),
        };

        // Update payload with correctness info (but not correct answers)
        payload.answers = payload.answers.map((a: any, idx: number) => ({
            ...a,
            isCorrect: scoreResult.breakdown[idx]?.correct,
            pointsAwarded: scoreResult.breakdown[idx]?.pointsAwarded,
        }));
    } else if (type === 'Coding') {
        // Extract test cases from assessment plan
        const testCases = scorer.extractTestCases(assessmentPlan);

        const results: any[] = [];
        let totalScore = 0;
        let maxScore = 0;

        for (const codeSubmission of payload.codeSubmissions) {
            // Validate code for security
            const validation = scorer.validateCodeSubmission(codeSubmission.code);

            if (!validation.valid) {
                return HttpResponse.badRequest(res, 'Invalid code submission', validation.errors.map(e => ({ message: e })));
            }

            // Execute code with tests
            const executionResult = scorer.executeCode(
                {
                    code: codeSubmission.code,
                    language: codeSubmission.language,
                    taskId: codeSubmission.taskId,
                    tests: testCases,
                },
                { timeout: 5000 }
            );

            totalScore += executionResult.score;
            maxScore += executionResult.maxScore;

            results.push({
                taskId: codeSubmission.taskId,
                passed: executionResult.passed,
                testResults: executionResult.testResults,
                score: executionResult.score,
                maxScore: executionResult.maxScore,
            });
        }

        autoScore = {
            score: totalScore,
            maxScore,
            percentage: maxScore > 0 ? (totalScore / maxScore) * 100 : 0,
            breakdown: results.map((r: any) => ({
                criterion: `Task ${r.taskId}`,
                pointsAwarded: r.score,
                maxPoints: r.maxScore,
                feedback: r.passed ? 'All tests passed' : 'Some tests failed',
            })),
        };

        // Add execution results to payload
        payload.executionResults = results;
    }

    // Create assessment submission
    const assessment = await AssessmentSubmission.create({
        userId: req.userId,
        planId,
        dayKey: dayPath,
        type,
        payload,
        autoScore,
        rubricApplied,
        submittedAt: new Date(),
    });

    // Generate AI feedback asynchronously
    try {
        const answersForFeedback = (payload.answers || []).map((a: any) => ({
            question: a.questionId || '',
            userAnswer: String(a.answer || ''),
            isCorrect: a.isCorrect,
        }));

        const feedback = await generateAIFeedback({
            assessmentType: type,
            answers: answersForFeedback,
            topic: learningPath.plan.topic,
            level: learningPath.plan.difficulty,
        });

        assessment.aiFeedback = {
            overall: feedback.overall,
            strengths: feedback.strengths,
            improvements: feedback.improvements,
            suggestions: feedback.nextSteps,
            generatedAt: feedback.generatedAt,
            model: feedback.generatedBy === 'ai' ? 'gpt-4' : undefined,
        };

        assessment.gradedAt = new Date();
        await assessment.save();
    } catch (error) {
        logger.warn({ error, assessmentId: assessment._id }, 'Failed to generate AI feedback');
    }

    logger.info(
        {
            assessmentId: assessment._id,
            type,
            score: autoScore?.score,
            percentage: autoScore?.percentage,
        },
        'Assessment submitted and scored'
    );

    return HttpResponse.created(res, {
        assessment: {
            _id: assessment._id,
            type: assessment.type,
            dayKey: assessment.dayKey,
            autoScore: assessment.autoScore,
            aiFeedback: assessment.aiFeedback,
            submittedAt: assessment.submittedAt,
            gradedAt: assessment.gradedAt,
        }
    }, 'Assessment submitted successfully');
});

export const gradeAssessment = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { rubric, aiFeedback } = req.body;

    const assessment = await AssessmentSubmission.findById(id);

    if (!assessment) {
        return HttpResponse.notFound(res, 'Assessment not found');
    }

    // Apply rubric if provided
    if (rubric) {
        (assessment as any).applyRubric(rubric);
    }

    // Add AI feedback if provided
    if (aiFeedback) {
        assessment.aiFeedback = aiFeedback;
    }

    assessment.gradedAt = new Date();
    await assessment.save();

    logger.info({ assessmentId: assessment._id }, 'Assessment graded');

    return HttpResponse.success(res, { assessment }, 'Assessment graded successfully');
});

export const generateFeedback = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const assessment = await AssessmentSubmission.findOne({
        _id: id,
        userId: req.userId,
    }).populate('planId', 'plan');

    if (!assessment) {
        return HttpResponse.notFound(res, 'Assessment not found');
    }

    const learningPath = assessment.planId as any;
    const topic = learningPath?.plan?.topic || 'Unknown';

    // Convert payload answers to expected format
    const answersForFeedback = (assessment.payload.answers || []).map((a: any) => ({
        question: a.questionId || '',
        userAnswer: String(a.answer || ''),
        correctAnswer: a.correctAnswer,
        isCorrect: a.isCorrect,
    }));

    // Generate feedback using AI
    const feedback = await generateAIFeedback({
        assessmentType: assessment.type,
        answers: answersForFeedback,
        topic,
        level: 'intermediate',
    });

    assessment.aiFeedback = {
        overall: feedback.overall,
        strengths: feedback.strengths,
        improvements: feedback.improvements,
        suggestions: feedback.nextSteps,
        generatedAt: feedback.generatedAt,
        model: feedback.generatedBy === 'ai' ? 'gpt-4' : undefined,
    };

    assessment.gradedAt = new Date();
    await assessment.save();

    logger.info({ assessmentId: assessment._id }, 'Feedback generated');

    return HttpResponse.success(res, { assessment, feedback }, 'Feedback generated successfully');
});

export const getAssessments = asyncHandler(async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const planId = req.query.planId as string;
    const dayKey = req.query.dayKey as string;
    const type = req.query.type as string;

    const filter: any = { userId: req.userId };
    if (planId) filter.planId = planId;
    if (dayKey) filter.dayKey = dayKey;
    if (type) filter.type = type;

    const skip = (page - 1) * limit;

    const [assessments, total] = await Promise.all([
        AssessmentSubmission.find(filter)
            .populate('planId', 'plan')
            .sort({ submittedAt: -1 })
            .skip(skip)
            .limit(limit),
        AssessmentSubmission.countDocuments(filter),
    ]);

    return HttpResponse.paginated(res, assessments, { page, limit, total });
});

export const getAssessmentById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const assessment = await AssessmentSubmission.findOne({
        _id: id,
        userId: req.userId,
    }).populate('planId', 'plan');

    if (!assessment) {
        return HttpResponse.notFound(res, 'Assessment not found');
    }

    return HttpResponse.success(res, { assessment });
});

export const getAssessmentStats = asyncHandler(async (req: Request, res: Response) => {
    const { planId } = req.params;

    const assessments = await AssessmentSubmission.find({
        userId: req.userId,
        planId,
    }).select('autoScore type dayKey submittedAt');

    if (assessments.length === 0) {
        return HttpResponse.success(res, {
            stats: {
                totalAssessments: 0,
                averageScore: 0,
                passed: 0,
                failed: 0,
                byType: {},
            },
        });
    }

    const scores = assessments
        .filter((a) => a.autoScore)
        .map((a) => a.autoScore!.percentage);

    const averageScore = scores.length > 0
        ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
        : 0;

    const passed = scores.filter((s) => s >= 60).length;
    const failed = scores.filter((s) => s < 60).length;

    const byType = assessments.reduce((acc: any, a) => {
        acc[a.type] = (acc[a.type] || 0) + 1;
        return acc;
    }, {});

    const stats = {
        totalAssessments: assessments.length,
        averageScore,
        passed,
        failed,
        byType,
        recentScores: scores.slice(-10),
    };

    return HttpResponse.success(res, { stats, assessments });
});
