import { Request, Response } from 'express';
import { HttpResponse } from '../../utils/http';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezonePlugin from 'dayjs/plugin/timezone';
import { z } from 'zod';

import { generateSystemPrompt, buildUserPrompt } from '../../lib/generate-system-prompt';
import { generateObject, CoreMessage } from 'ai';
import { openaiModel } from '../../services/ai/models';
import { LearningPath } from '../../db/models/LearningPath';
import { gatherResources, formatResourcesForSystemPrompt } from '../../services/ai/resourceGatherer';

dayjs.extend(utc);
dayjs.extend(timezonePlugin);

const z_quizQuestionOption = z.object({
    optionId: z.string(),
    text: z.string(),
});

const z_quizItem = z.object({
    question: z.string(),
    options: z.array(z_quizQuestionOption),
    correctOptionIds: z.array(z.string()),
    explanationMarkdown: z.string().optional(),
    difficulty: z.string().optional(),
    skills: z.array(z.string()).optional(),
});

const z_dayPlan = z.object({
    day: z.number(),
    title: z.string(),
    description: z.string(),
    mainContent: z.string(),
    assessment: z.string().optional(),
    quiz: z.array(z_quizItem).optional(),
});

const z_weekPlan = z.object({
    number: z.number(),
    title: z.string(),
    description: z.string(),
    daysPlan: z.array(z_dayPlan),
});

const z_generateLearningPath = z.object({
    title: z.string(),
    description: z.string(),
    goals: z.array(z.string()),
    skills: z.array(z.string()),
    plan: z.array(z_weekPlan),
});

/**
 * Generate Roadmap
 * POST /api/learning-paths/generate
 * 
 * Generates a personalized learning roadmap based on user preferences
 */
export const generateRoadmap = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;

        if (!userId) {
            return HttpResponse.unauthorized(res, 'User not authenticated');
        }

        // Extract fields from request body
        const {
            prompt,
            currentSkillLevel,
            learningDepth,
            language: preferredLanguage, // Map 'language' from schema to 'preferredLanguage'
            totalWeeks,
            hoursPerDay,
            daysPerWeek,
            resourcePreferences,
            constraints
        } = req.body;


        // Step 1: Gather resources using the resource gatherer agent
        console.log('Step 1: Gathering learning resources...');
        const gatheredResources = await gatherResources({
            topic: prompt,
            skillLevel: currentSkillLevel,
            learningDepth,
            resourcePreferences,
            focusAreas: constraints?.focusAreas,
            avoidTopics: constraints?.avoidTopics,
        });
        console.log('Resources gathered successfully');

        // Step 2: Generate the system prompt for the main AI agent
        const baseSystemPrompt = generateSystemPrompt({
            prompt,
            currentSkillLevel,
            learningDepth,
            preferredLanguage,
            totalWeeks,
            hoursPerDay,
            daysPerWeek,
            resourcePreferences,
            constraints
        });

        // Step 3: Enhance system prompt with gathered resources
        const systemPrompt = baseSystemPrompt + formatResourcesForSystemPrompt(gatheredResources);

        // Generate the user prompt with all requirements
        const userPrompt = buildUserPrompt({
            prompt,
            currentSkillLevel,
            learningDepth,
            preferredLanguage,
            totalWeeks,
            hoursPerDay,
            daysPerWeek,
            resourcePreferences,
            constraints
        });

        const userPromptMessages: CoreMessage[] = [
            {
                role: 'user',
                content: userPrompt,
            },
        ];


        // Call AI to generate the learning path using centralized model configuration
        const generatedPath = await generateObject<typeof z_generateLearningPath>({
            model: openaiModel,
            schema: z_generateLearningPath,
            schemaName: 'LearningPath',
            schemaDescription: 'A structured learning path with weeks and days',
            system: systemPrompt,
            messages: userPromptMessages,
        })

        if (!generatedPath?.object) {
            return HttpResponse.serverError(res, 'Failed to generate learning path');
        }

        // Transform handoff_agents array of IDs to array of {id, name} objects for frontend
        const generated_config = generatedPath.object;
        const learningPath = new LearningPath({
            userId,
            title: generated_config.title,
            description: generated_config.description,
            plan: generated_config.plan,
            goals: generated_config.goals,
            skills: generated_config.skills,
            schedule: {
                totalWeeks,
                daysPerWeek,
                hoursPerDay,
                timezone: 'Indian/Kolkata'
            },
            generationInput: {
                prompt,
                currentSkillLevel,
                learningDepth,
                language: preferredLanguage,
                resourcePreferences,
                constraints
            }
        });
        await learningPath.save();


        return HttpResponse.success(res, {
            message: 'Learning roadmap generated successfully',
            data: "mesage from ai"
        });

    } catch (error: any) {
        console.error('Error generating roadmap:', error);
        return HttpResponse.serverError(res, 'Failed to generate learning roadmap');
    }
};
