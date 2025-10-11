import { generateObject } from 'ai';
import { openai } from '@ai-sdk/openai';
import { createLogger } from '../../config/logger';
import { v4 as uuidv4 } from 'uuid';
import {
  buildLearningPathTool,
  BuildLearningPathOutput,
  LEARNING_PATH_SYSTEM_PROMPT,
  buildUserPrompt,
} from './tools';

const logger = createLogger('ai-agent');

export interface GenerateLearningPathInput {
  topic: string;
  language?: string;
  currentSkillLevel: 'beginner' | 'intermediate' | 'advanced';
  duration: { value: number; unit: 'days' | 'weeks' | 'months' };
  hoursPerDay: number;
  daysPerWeek: number;
  resourcePreferences: string[];
  depth: 'surface' | 'moderate' | 'deep';
  learningStyle: string;
  assessmentPreference?: any;
  constraints?: any;
  startDate?: string;
  timezone?: string;
  prerequisites?: string[];
  goals?: string[];
  targetRole?: string;
}

export interface GenerateLearningPathError {
  correlationId: string;
  message: string;
  error?: any;
}

/**
 * Generate a structured learning path using AI
 */
export async function generateLearningPath(
  input: GenerateLearningPathInput
): Promise<BuildLearningPathOutput> {
  const correlationId = uuidv4();

  logger.info({ correlationId, topic: input.topic }, 'Generating learning path');

  try {
    // Build the user prompt
    const userPrompt = buildUserPrompt(input);

    // Generate the learning path using Vercel AI SDK
    const result = await generateObjectWithRetry({
      model: openai('gpt-4-turbo-preview'),
      schema: buildLearningPathTool.parameters,
      system: LEARNING_PATH_SYSTEM_PROMPT,
      prompt: userPrompt,
      correlationId,
    });

    logger.info(
      { correlationId, topic: input.topic, weeksGenerated: result.weeks.length },
      'Learning path generated successfully'
    );

    return result;
  } catch (error) {
    logger.error(
      { error, correlationId, topic: input.topic },
      'Failed to generate learning path'
    );

    throw {
      correlationId,
      message: 'Failed to generate learning path. The AI service may be unavailable or returned invalid data.',
      error: error instanceof Error ? error.message : String(error),
    } as GenerateLearningPathError;
  }
}

/**
 * Generate object with retry logic
 */
async function generateObjectWithRetry({
  model,
  schema,
  system,
  prompt,
  correlationId,
  maxRetries = 3,
}: {
  model: any;
  schema: any;
  system: string;
  prompt: string;
  correlationId: string;
  maxRetries?: number;
}): Promise<any> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      logger.debug({ correlationId, attempt }, 'Attempting to generate learning path');

      const { object } = await generateObject({
        model,
        schema,
        system,
        prompt,
        temperature: attempt === 1 ? 0.7 : 0.3, // Lower temperature on retries
      });

      // Validate the generated object
      validateLearningPath(object);

      return object;
    } catch (error) {
      lastError = error as Error;
      logger.warn(
        { correlationId, attempt, error: lastError.message },
        'Attempt failed, will retry'
      );

      if (attempt === maxRetries) {
        break;
      }

      // Exponential backoff
      await new Promise((resolve) => setTimeout(resolve, 1000 * Math.pow(2, attempt - 1)));
    }
  }

  throw lastError || new Error('Failed to generate learning path after retries');
}

/**
 * Validate the generated learning path structure
 */
function validateLearningPath(plan: any): void {
  if (!plan.weeks || !Array.isArray(plan.weeks) || plan.weeks.length === 0) {
    throw new Error('Invalid learning path: weeks array is missing or empty');
  }

  for (const week of plan.weeks) {
    if (!week.days || !Array.isArray(week.days) || week.days.length === 0) {
      throw new Error(`Invalid learning path: week ${week.weekNumber} has no days`);
    }

    for (const day of week.days) {
      if (!day.sections || !Array.isArray(day.sections) || day.sections.length === 0) {
        throw new Error(
          `Invalid learning path: week ${week.weekNumber}, day ${day.dayNumber} has no sections`
        );
      }
    }
  }
}

/**
 * Mock learning path generator for testing
 * Returns a deterministic learning path structure
 */
export function generateMockLearningPath(
  input: GenerateLearningPathInput
): BuildLearningPathOutput {
  const totalWeeks = calculateWeeks(input.duration);
  const weeks = [];

  for (let weekNum = 1; weekNum <= Math.min(totalWeeks, 4); weekNum++) {
    const days = [];

    for (let dayNum = 1; dayNum <= Math.min(input.daysPerWeek, 5); dayNum++) {
      days.push({
        dayNumber: dayNum,
        title: `Day ${dayNum}: Introduction to ${input.topic}`,
        estimatedMinutes: input.hoursPerDay * 60,
        sections: [
          {
            type: 'items' as const,
            title: 'Learning Resources',
            items: [
              {
                title: 'Introduction Video',
                description: 'Overview of the topic',
                url: 'https://example.com/video',
                duration: '15 minutes',
                resourceType: 'video' as const,
              },
            ],
          },
          {
            type: 'concept_explainer' as const,
            title: 'Core Concepts',
            concept: 'Fundamentals',
            explanation: 'Understanding the basics',
            examples: ['Example 1', 'Example 2'],
          },
          {
            type: 'warmup_quiz' as const,
            title: 'Quick Quiz',
            questions: [
              {
                question: 'What is the main concept?',
                options: ['Option A', 'Option B', 'Option C', 'Option D'],
                correctAnswer: 0,
                explanation: 'This is the correct answer because...',
              },
            ],
          },
        ],
        checklist: ['Complete reading', 'Watch video', 'Take quiz'],
      });
    }

    weeks.push({
      weekNumber: weekNum,
      title: `Week ${weekNum}: Fundamentals`,
      objectives: ['Learn basics', 'Practice skills', 'Build project'],
      days,
    });
  }

  return {
    title: `Learn ${input.topic}`,
    description: `A comprehensive learning path for ${input.topic}`,
    topic: input.topic,
    difficulty: input.currentSkillLevel,
    totalDurationWeeks: totalWeeks,
    estimatedHoursPerWeek: input.hoursPerDay * input.daysPerWeek,
    prerequisites: input.prerequisites || [],
    outcomes: ['Master the fundamentals', 'Build practical projects', 'Gain confidence'],
    weeks,
    tags: [input.topic, input.currentSkillLevel],
    metadata: {},
  };
}

function calculateWeeks(duration: { value: number; unit: string }): number {
  switch (duration.unit) {
    case 'days':
      return Math.ceil(duration.value / 7);
    case 'weeks':
      return duration.value;
    case 'months':
      return duration.value * 4;
    default:
      return 4;
  }
}
