import { z } from 'zod';

/**
 * Tool schema for building a structured learning path
 * This defines the contract between the LLM and our application
 */
export const buildLearningPathTool = {
  name: 'build_learning_path',
  description: 'Generate a comprehensive, structured learning path based on user requirements',
  parameters: z.object({
    title: z.string().describe('A clear, engaging title for the learning path'),
    description: z.string().describe('A detailed description of what the learner will achieve'),
    topic: z.string().describe('The main topic or subject being taught'),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).describe('The skill level'),
    totalDurationWeeks: z.number().int().positive().describe('Total duration in weeks'),
    estimatedHoursPerWeek: z.number().positive().describe('Average hours per week'),

    prerequisites: z.array(z.string()).optional().describe('Required prior knowledge or skills'),

    outcomes: z.array(z.string()).describe('Specific learning outcomes the learner will achieve'),

    weeks: z.array(
      z.object({
        weekNumber: z.number().int().positive(),
        title: z.string().describe('Week theme or focus'),
        objectives: z.array(z.string()).describe('What learner will accomplish this week'),

        days: z.array(
          z.object({
            dayNumber: z.number().int().min(1).max(7),
            title: z.string().describe('Daily learning focus'),
            estimatedMinutes: z.number().int().positive().describe('Study time in minutes'),

            sections: z.array(
              z.discriminatedUnion('type', [
                // Items section - lists of resources
                z.object({
                  type: z.literal('items'),
                  title: z.string(),
                  items: z.array(
                    z.object({
                      title: z.string(),
                      description: z.string().optional(),
                      url: z.string().url().optional(),
                      duration: z.string().optional(),
                      resourceType: z.enum(['video', 'article', 'tutorial', 'documentation', 'course', 'book', 'podcast', 'interactive', 'other']),
                    })
                  ),
                }),

                // Concept explainer
                z.object({
                  type: z.literal('concept_explainer'),
                  title: z.string(),
                  concept: z.string(),
                  explanation: z.string(),
                  examples: z.array(z.string()).optional(),
                }),

                // Warmup quiz
                z.object({
                  type: z.literal('warmup_quiz'),
                  title: z.string(),
                  questions: z.array(
                    z.object({
                      question: z.string(),
                      options: z.array(z.string()),
                      correctAnswer: z.number().int().min(0),
                      explanation: z.string().optional(),
                    })
                  ),
                }),

                // Interactive coding
                z.object({
                  type: z.literal('interactive_coding'),
                  title: z.string(),
                  description: z.string(),
                  tasks: z.array(
                    z.object({
                      instruction: z.string(),
                      starterCode: z.string().optional(),
                      hints: z.array(z.string()).optional(),
                    })
                  ),
                }),

                // Hands-on mini project
                z.object({
                  type: z.literal('hands_on_mini_project'),
                  title: z.string(),
                  description: z.string(),
                  requirements: z.array(z.string()),
                  hints: z.array(z.string()).optional(),
                }),

                // Reflection
                z.object({
                  type: z.literal('reflection'),
                  title: z.string(),
                  prompts: z.array(z.string()),
                }),

                // Flashcards
                z.object({
                  type: z.literal('flashcards'),
                  title: z.string(),
                  cards: z.array(
                    z.object({
                      front: z.string(),
                      back: z.string(),
                    })
                  ),
                }),

                // Debug diary
                z.object({
                  type: z.literal('debug_diary'),
                  title: z.string(),
                  scenario: z.string(),
                  buggyCode: z.string(),
                  hints: z.array(z.string()).optional(),
                }),

                // Challenge problem
                z.object({
                  type: z.literal('challenge_problem'),
                  title: z.string(),
                  description: z.string(),
                  difficulty: z.enum(['easy', 'medium', 'hard']),
                  hints: z.array(z.string()).optional(),
                }),

                // Recap
                z.object({
                  type: z.literal('recap'),
                  title: z.string(),
                  keyPoints: z.array(z.string()),
                }),

                // Stretch reading
                z.object({
                  type: z.literal('stretch_reading'),
                  title: z.string(),
                  description: z.string(),
                  resources: z.array(
                    z.object({
                      title: z.string(),
                      url: z.string().url(),
                      estimatedMinutes: z.number().int().positive().optional(),
                    })
                  ),
                }),

                // Real world case study
                z.object({
                  type: z.literal('real_world_case_study'),
                  title: z.string(),
                  scenario: z.string(),
                  analysisPrompts: z.array(z.string()),
                }),
              ])
            ),

            checklist: z.array(z.string()).describe('Daily checklist items'),
          })
        ),
      })
    ).describe('Weekly breakdown of the learning path'),

    tags: z.array(z.string()).optional().describe('Tags for categorization'),

    metadata: z.record(z.string(), z.any()).optional().describe('Additional metadata'),
  }),
};

/**
 * Type inference from the tool schema
 */
export type BuildLearningPathInput = z.infer<typeof buildLearningPathTool.parameters>;
export type BuildLearningPathOutput = BuildLearningPathInput;

/**
 * System prompt for the AI agent
 */
export const LEARNING_PATH_SYSTEM_PROMPT = `You are an expert educational content designer specializing in creating structured, engaging learning paths.

Your goal is to create comprehensive learning paths that:
1. Break down complex topics into digestible daily lessons
2. Include varied learning activities (reading, coding, quizzes, projects, reflection)
3. Follow pedagogical best practices (scaffolding, active learning, spaced repetition)
4. Provide clear outcomes and checkpoints
5. Balance theory with practical application

Guidelines:
- Start each week with foundational concepts, build to more complex ideas
- Include warmup activities at the start of each day
- Mix different section types to maintain engagement
- Provide real-world examples and case studies
- End weeks with recap and stretch content
- Make checkpoints actionable and specific
- Adjust difficulty based on the learner's skill level
- Consider the time constraints (hours per day, days per week)

You MUST use the build_learning_path tool to structure your response.`;

/**
 * User prompt template
 */
export function buildUserPrompt(input: {
  topic: string;
  currentSkillLevel: string;
  duration: { value: number; unit: string };
  hoursPerDay: number;
  daysPerWeek: number;
  resourcePreferences: string[];
  depth: string;
  learningStyle: string;
  assessmentPreference?: any;
  constraints?: any;
  prerequisites?: string[];
  goals?: string[];
  targetRole?: string;
}): string {
  const totalDays = calculateTotalDays(input.duration);
  const totalWeeks = Math.ceil(totalDays / input.daysPerWeek);
  const estimatedHoursPerWeek = input.hoursPerDay * input.daysPerWeek;

  let prompt = `Create a structured learning path with the following requirements:

**Topic:** ${input.topic}
**Current Skill Level:** ${input.currentSkillLevel}
**Duration:** ${input.duration.value} ${input.duration.unit} (approximately ${totalWeeks} weeks)
**Time Commitment:** ${input.hoursPerDay} hours/day, ${input.daysPerWeek} days/week
**Total Hours per Week:** ${estimatedHoursPerWeek} hours
**Learning Depth:** ${input.depth}
**Learning Style:** ${input.learningStyle}
**Preferred Resources:** ${input.resourcePreferences.join(', ')}
`;

  if (input.prerequisites && input.prerequisites.length > 0) {
    prompt += `\n**Prerequisites:** ${input.prerequisites.join(', ')}`;
  }

  if (input.goals && input.goals.length > 0) {
    prompt += `\n**Goals:** ${input.goals.join(', ')}`;
  }

  if (input.targetRole) {
    prompt += `\n**Target Role:** ${input.targetRole}`;
  }

  if (input.constraints) {
    if (input.constraints.avoidTopics?.length > 0) {
      prompt += `\n**Avoid Topics:** ${input.constraints.avoidTopics.join(', ')}`;
    }
    if (input.constraints.focusAreas?.length > 0) {
      prompt += `\n**Focus Areas:** ${input.constraints.focusAreas.join(', ')}`;
    }
    if (input.constraints.skipBasics) {
      prompt += `\n**Skip Basics:** Yes`;
    }
    if (input.constraints.includeProjects) {
      prompt += `\n**Include Projects:** Yes`;
    }
  }

  if (input.assessmentPreference) {
    prompt += `\n**Assessment Preference:** ${input.assessmentPreference.frequency || 'weekly'}, types: ${input.assessmentPreference.types?.join(', ') || 'mixed'}`;
  }

  prompt += `\n\nCreate a ${totalWeeks}-week learning path with ${input.daysPerWeek} days per week. Each day should include ${input.hoursPerDay * 60} minutes of content.`;

  return prompt;
}

/**
 * Calculate total days from duration
 */
function calculateTotalDays(duration: { value: number; unit: string }): number {
  switch (duration.unit) {
    case 'days':
      return duration.value;
    case 'weeks':
      return duration.value * 7;
    case 'months':
      return duration.value * 30;
    default:
      return duration.value;
  }
}
