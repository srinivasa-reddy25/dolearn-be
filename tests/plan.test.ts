import request from 'supertest';
import { createApp } from '../src/app';
import { User } from '../src/db/models/User';
import { LearningPath } from '../src/db/models/LearningPath';
import * as aiAgent from '../src/services/ai/agent';

const app = createApp();

// Mock the AI agent to return deterministic results
jest.mock('../src/services/ai/agent', () => ({
  ...jest.requireActual('../src/services/ai/agent'),
  generateLearningPath: jest.fn(),
}));

describe('Learning Path Generation', () => {
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    // Create a test user with Firebase UID
    const user = await User.create({
      firebaseUid: 'test-firebase-uid-plan',
      email: 'plantest@example.com',
      name: 'Plan Test User',
    });
    userId = user._id.toString();

    // Mock Firebase authentication
    authToken = 'mock-firebase-token';

    // Mock the authenticate middleware to use our test user
    jest.spyOn(require('../src/middleware/auth'), 'authenticate').mockImplementation(
      (req: any, _res: any, next: any) => {
        req.user = user;
        req.userId = userId;
        next();
      }
    );
  });

  afterAll(async () => {
    await User.deleteMany({});
    await LearningPath.deleteMany({});
  });

  beforeEach(async () => {
    await LearningPath.deleteMany({});

    // Setup mock to return deterministic learning path
    (aiAgent.generateLearningPath as jest.Mock).mockResolvedValue({
      title: 'Learn TypeScript',
      description: 'A comprehensive guide to TypeScript',
      topic: 'TypeScript',
      difficulty: 'intermediate',
      totalDurationWeeks: 4,
      estimatedHoursPerWeek: 10,
      prerequisites: ['JavaScript basics'],
      outcomes: ['Master TypeScript syntax', 'Build type-safe applications'],
      weeks: [
        {
          weekNumber: 1,
          title: 'Week 1: Fundamentals',
          objectives: ['Learn basic types', 'Understand interfaces'],
          days: [
            {
              dayNumber: 1,
              title: 'Day 1: Introduction',
              estimatedMinutes: 120,
              sections: [
                {
                  type: 'items',
                  title: 'Resources',
                  items: [
                    {
                      title: 'TypeScript Handbook',
                      description: 'Official documentation',
                      url: 'https://www.typescriptlang.org/docs/',
                      duration: '30 minutes',
                      resourceType: 'documentation',
                    },
                  ],
                },
                {
                  type: 'concept_explainer',
                  title: 'What is TypeScript?',
                  concept: 'TypeScript Basics',
                  explanation: 'TypeScript is a typed superset of JavaScript',
                  examples: ['Type annotations', 'Interfaces'],
                },
              ],
              checklist: ['Read documentation', 'Complete exercises'],
            },
          ],
        },
      ],
      tags: ['typescript', 'programming'],
      metadata: {},
    });
  });

  describe('POST /api/v1/plan/generate', () => {
    const validRequest = {
      topic: 'TypeScript',
      currentSkillLevel: 'intermediate',
      duration: { value: 4, unit: 'weeks' },
      hoursPerDay: 2,
      daysPerWeek: 5,
      resourcePreferences: ['video', 'article', 'tutorial'],
      depth: 'moderate',
      learningStyle: 'visual',
      startDate: '2025-01-01',
      timezone: 'America/New_York',
    };

    it('should generate and save a learning path', async () => {
      const response = await request(app)
        .post('/api/v1/plan/generate')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validRequest)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('_id');
      expect(response.body.data).toHaveProperty('plan');
      expect(response.body.data.plan.title).toBe('Learn TypeScript');
      expect(response.body.data.plan.topic).toBe('TypeScript');
      expect(response.body.data.status).toBe('Active');

      // Verify dates were computed
      expect(response.body.data.plan).toHaveProperty('startDate');
      expect(response.body.data.plan).toHaveProperty('endDate');
      expect(response.body.data.plan.weeks[0]).toHaveProperty('startDate');
      expect(response.body.data.plan.weeks[0].days[0]).toHaveProperty('date');
      expect(response.body.data.plan.weeks[0].days[0]).toHaveProperty('dayKey');

      // Verify it was saved to database
      const saved = await LearningPath.findById(response.body.data._id);
      expect(saved).toBeDefined();
      expect(saved?.userId.toString()).toBe(userId);
      expect(saved?.status).toBe('Active');
    });

    it('should return 400 for invalid request body', async () => {
      const invalidRequest = {
        topic: 'T', // Too short
        currentSkillLevel: 'invalid',
        duration: { value: -1, unit: 'weeks' },
      };

      const response = await request(app)
        .post('/api/v1/plan/generate')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidRequest)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toBeDefined();
    });

    it('should return 401 without authentication', async () => {
      await request(app)
        .post('/api/v1/plan/generate')
        .send(validRequest)
        .expect(401);
    });

    it('should handle AI service failures with 502', async () => {
      const correlationId = 'test-correlation-id';

      (aiAgent.generateLearningPath as jest.Mock).mockRejectedValue({
        correlationId,
        message: 'AI service unavailable',
        error: 'Connection timeout',
      });

      const response = await request(app)
        .post('/api/v1/plan/generate')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validRequest)
        .expect(502);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('AI service');
      expect(response.body.correlationId).toBe(correlationId);
    });

    it('should use mock generator when OPENAI_API_KEY is not set', async () => {
      // Temporarily remove OpenAI key
      const originalKey = process.env.OPENAI_API_KEY;
      delete process.env.OPENAI_API_KEY;

      const response = await request(app)
        .post('/api/v1/plan/generate')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validRequest)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('plan');

      // Restore key
      if (originalKey) process.env.OPENAI_API_KEY = originalKey;
    });

    it('should compute correct dates based on daysPerWeek', async () => {
      const requestWith5Days = {
        ...validRequest,
        daysPerWeek: 5,
        startDate: '2025-01-06', // Monday
      };

      const response = await request(app)
        .post('/api/v1/plan/generate')
        .set('Authorization', `Bearer ${authToken}`)
        .send(requestWith5Days)
        .expect(201);

      const plan = response.body.data.plan;
      const firstDay = plan.weeks[0].days[0];

      expect(firstDay.date).toBe('2025-01-06'); // Monday
      expect(firstDay.dayKey).toContain('week-1-day-1');
    });

    it('should include all required metadata in plan', async () => {
      const response = await request(app)
        .post('/api/v1/plan/generate')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validRequest)
        .expect(201);

      const plan = response.body.data.plan;

      expect(plan).toHaveProperty('title');
      expect(plan).toHaveProperty('description');
      expect(plan).toHaveProperty('topic');
      expect(plan).toHaveProperty('difficulty');
      expect(plan).toHaveProperty('totalDurationWeeks');
      expect(plan).toHaveProperty('estimatedHoursPerWeek');
      expect(plan).toHaveProperty('weeks');
      expect(plan).toHaveProperty('outcomes');
      expect(plan).toHaveProperty('generatedAt');
      expect(Array.isArray(plan.weeks)).toBe(true);
      expect(plan.weeks.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/v1/plan', () => {
    beforeEach(async () => {
      // Create test learning paths
      await LearningPath.create({
        userId,
        plan: {
          title: 'Learn React',
          topic: 'React',
          difficulty: 'beginner',
          weeks: [],
        },
        status: 'Active',
      });

      await LearningPath.create({
        userId,
        plan: {
          title: 'Learn Node.js',
          topic: 'Node.js',
          difficulty: 'intermediate',
          weeks: [],
        },
        status: 'Archived',
      });
    });

    it('should return all learning paths for user', async () => {
      const response = await request(app)
        .get('/api/v1/plan')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.learningPaths).toHaveLength(2);
      expect(response.body.data.pagination).toBeDefined();
    });

    it('should filter by status', async () => {
      const response = await request(app)
        .get('/api/v1/plan?status=Active')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data.learningPaths).toHaveLength(1);
      expect(response.body.data.learningPaths[0].status).toBe('Active');
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get('/api/v1/plan?page=1&limit=1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data.learningPaths).toHaveLength(1);
      expect(response.body.data.pagination.page).toBe(1);
      expect(response.body.data.pagination.limit).toBe(1);
      expect(response.body.data.pagination.total).toBe(2);
    });
  });
});
