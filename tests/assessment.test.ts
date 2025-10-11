import request from 'supertest';
import { createApp } from '../src/app';
import { User } from '../src/db/models/User';
import { LearningPath } from '../src/db/models/LearningPath';
import { AssessmentSubmission } from '../src/db/models/AssessmentSubmission';

const app = createApp();

describe('Assessment Endpoints', () => {
    let authToken: string;
    let userId: string;
    let learningPathId: string;

    const testUser = {
        email: 'test@example.com',
        password: 'Test123456',
        name: 'Test User',
    };

    const testPlan = {
        title: 'Learn TypeScript',
        description: 'A comprehensive TypeScript learning path',
        topic: 'TypeScript',
        difficulty: 'beginner',
        duration: 4,
        weeklyPlans: [
            {
                week: 1,
                topics: ['TypeScript Basics'],
                resources: [
                    {
                        title: 'TypeScript Handbook',
                        url: 'https://www.typescriptlang.org/docs/',
                        type: 'documentation',
                    },
                ],
                estimatedHours: 10,
            },
        ],
    };

    const testAssessment = {
        week: 1,
        type: 'quiz',
        title: 'TypeScript Basics Quiz',
        answers: [
            {
                question: 'What is TypeScript?',
                userAnswer: 'A typed superset of JavaScript',
                correctAnswer: 'A typed superset of JavaScript',
            },
            {
                question: 'What is an interface?',
                userAnswer: 'A way to define object shapes',
                correctAnswer: 'A way to define object shapes',
            },
        ],
    };

    beforeEach(async () => {
        // Register and login user
        const registerResponse = await request(app).post('/api/v1/auth/register').send(testUser);
        authToken = registerResponse.body.data.tokens.accessToken;
        userId = registerResponse.body.data.user.id;

        // Create learning path
        const plan = await LearningPath.create({ ...testPlan, userId });
        learningPathId = plan._id.toString();
    });

    describe('POST /api/v1/assessments', () => {
        it('should submit an assessment', async () => {
            const response = await request(app)
                .post('/api/v1/assessments')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ ...testAssessment, learningPathId })
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.data.assessment.title).toBe(testAssessment.title);
            expect(response.body.data.assessment.score).toBeGreaterThanOrEqual(0);
            expect(response.body.data.assessment.percentageScore).toBeDefined();
        });

        it('should auto-score with correct answers', async () => {
            const response = await request(app)
                .post('/api/v1/assessments')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ ...testAssessment, learningPathId })
                .expect(201);

            expect(response.body.data.assessment.percentageScore).toBe(100);
        });

        it('should not submit without authentication', async () => {
            const response = await request(app)
                .post('/api/v1/assessments')
                .send({ ...testAssessment, learningPathId })
                .expect(401);

            expect(response.body.success).toBe(false);
        });

        it('should validate required fields', async () => {
            const response = await request(app)
                .post('/api/v1/assessments')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ title: 'Test' })
                .expect(400);

            expect(response.body.success).toBe(false);
        });
    });

    describe('GET /api/v1/assessments', () => {
        beforeEach(async () => {
            // Create test assessments
            await AssessmentSubmission.create({
                ...testAssessment,
                userId,
                learningPathId,
                score: 20,
                maxScore: 20,
                percentageScore: 100,
            });
        });

        it('should get all user assessments', async () => {
            const response = await request(app)
                .get('/api/v1/assessments')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data.length).toBeGreaterThan(0);
            expect(response.body.pagination).toBeDefined();
        });

        it('should filter by learning path', async () => {
            const response = await request(app)
                .get(`/api/v1/assessments?learningPathId=${learningPathId}`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
        });

        it('should filter by week', async () => {
            const response = await request(app)
                .get('/api/v1/assessments?week=1')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
        });
    });

    describe('GET /api/v1/assessments/:id', () => {
        let assessmentId: string;

        beforeEach(async () => {
            const assessment = await AssessmentSubmission.create({
                ...testAssessment,
                userId,
                learningPathId,
                score: 20,
                maxScore: 20,
                percentageScore: 100,
            });
            assessmentId = assessment._id.toString();
        });

        it('should get assessment by id', async () => {
            const response = await request(app)
                .get(`/api/v1/assessments/${assessmentId}`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data.assessment._id).toBe(assessmentId);
        });

        it('should return 404 for non-existent assessment', async () => {
            const fakeId = '507f1f77bcf86cd799439011';
            const response = await request(app)
                .get(`/api/v1/assessments/${fakeId}`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(404);

            expect(response.body.success).toBe(false);
        });
    });

    describe('POST /api/v1/assessments/:id/feedback', () => {
        let assessmentId: string;

        beforeEach(async () => {
            const assessment = await AssessmentSubmission.create({
                ...testAssessment,
                userId,
                learningPathId,
                score: 15,
                maxScore: 20,
                percentageScore: 75,
            });
            assessmentId = assessment._id.toString();
        });

        it('should generate feedback for assessment', async () => {
            const response = await request(app)
                .post(`/api/v1/assessments/${assessmentId}/feedback`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data.feedback).toBeDefined();
            expect(response.body.data.feedback.overall).toBeDefined();
            expect(response.body.data.feedback.strengths).toBeDefined();
            expect(response.body.data.feedback.improvements).toBeDefined();
        });
    });

    describe('GET /api/v1/assessments/stats/:learningPathId', () => {
        beforeEach(async () => {
            // Create multiple assessments
            await AssessmentSubmission.create({
                ...testAssessment,
                userId,
                learningPathId,
                score: 18,
                maxScore: 20,
                percentageScore: 90,
                week: 1,
            });

            await AssessmentSubmission.create({
                ...testAssessment,
                userId,
                learningPathId,
                score: 16,
                maxScore: 20,
                percentageScore: 80,
                week: 2,
            });
        });

        it('should get assessment statistics', async () => {
            const response = await request(app)
                .get(`/api/v1/assessments/stats/${learningPathId}`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data.stats).toBeDefined();
            expect(response.body.data.stats.averageScore).toBeDefined();
            expect(response.body.data.stats.totalAssessments).toBe(2);
        });
    });
});

