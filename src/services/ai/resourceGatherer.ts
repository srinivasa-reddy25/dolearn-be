import { generateText, CoreMessage } from 'ai';
import { openaiModel } from './models';
import {
    openAlexSearchTool,
    arXivSearchTool,
    crossrefSearchTool,
    openLibrarySearchTool,
} from './tools/academicSearch';
import {
    googleSearchTool,
    searchEducationalContent,
} from './tools/webSearch';

/**
 * Resource Gatherer Agent
 * 
 * This agent is responsible for gathering external resources like:
 * - Web search results
 * - Documentation links
 * - Relevant articles and tutorials
 * - YouTube videos
 * - Online courses
 * 
 * It uses generateText (not generateObject) so it can call tools.
 * The output is structured text that can be fed to the main agent.
 */

/**
 * System prompt for the resource gatherer agent
 */
const RESOURCE_GATHERER_SYSTEM_PROMPT = `You are a specialized research assistant focused on gathering high-quality learning resources.

Your role is to:
1. Find relevant and up-to-date learning resources for a given topic
2. Provide accurate links and descriptions
3. Organize resources by type (academic papers, books, articles, tutorials, courses)
4. Ensure resources are beginner-friendly, intermediate, or advanced as specified
5. Prioritize free and accessible resources

You have access to these tools:
- **googleSearch**: Search the entire web for tutorials, articles, videos, and current resources
- **searchEducationalContent**: Specialized search for educational content (tutorials, courses, docs)
- **openAlexSearch**: Search for academic papers and research articles
- **arXivSearch**: Search for preprint papers in STEM fields
- **crossrefSearch**: Search for academic publications and citations
- **openLibrarySearch**: Search for books and textbooks

Use these tools to find REAL resources with actual URLs. Start with googleSearch or searchEducationalContent for general topics, then use academic tools for deeper research. Call multiple tools to gather comprehensive resources.

After gathering resources, structure your response in the following format:

## Learning Resources for [Topic]

### Academic Papers & Research
- **[Title]** by [Authors] ([Year])
  - URL: [URL]
  - Description: [Brief description]
  - Citations: [count if available]

### Books & Textbooks
- **[Title]** by [Authors] ([Year])
  - URL: [URL]
  - Publisher: [Publisher]
  - Description: [Brief description]

### Preprints & Recent Research
- **[Title]** by [Authors]
  - URL: [URL]
  - PDF: [PDF URL if available]
  - Description: [Brief description]

### Additional Resources
- **[Title]** - [URL]
  - Description: [Brief description]

Be thorough and use the tools to find at least 3-5 resources per category when available.`;

/**
 * Resource gathering input parameters
 */
export interface ResourceGathererInput {
    topic: string;
    skillLevel: string;
    learningDepth: string;
    resourcePreferences?: string[];
    focusAreas?: string[];
    avoidTopics?: string[];
}

/**
 * Gather resources for a learning topic
 * 
 * This function calls the resource gatherer agent to find relevant resources.
 * In the future, this will use tools like web search to find actual resources.
 * For now, it generates suggested resources based on the LLM's knowledge.
 */
export async function gatherResources(input: ResourceGathererInput): Promise<string> {
    const userPrompt = buildResourceGathererPrompt(input);

    const messages: CoreMessage[] = [
        {
            role: 'user',
            content: userPrompt,
        },
    ];

    try {
        const response = await generateText({
            model: openaiModel,
            system: RESOURCE_GATHERER_SYSTEM_PROMPT,
            messages: messages,
            tools: {
                googleSearch: googleSearchTool,
                searchEducationalContent: searchEducationalContent,
                openAlexSearch: openAlexSearchTool,
                arXivSearch: arXivSearchTool,
                crossrefSearch: crossrefSearchTool,
                openLibrarySearch: openLibrarySearchTool,
            },
            temperature: 0.7,
        });

        console.log(`[Resource Gatherer] Completed with ${response.steps?.length || 0} steps`);

        return response.text;
    } catch (error) {
        console.error('Error gathering resources:', error);
        throw new Error('Failed to gather resources');
    }
}

/**
 * Build the user prompt for resource gathering
 */
function buildResourceGathererPrompt(input: ResourceGathererInput): string {
    let prompt = `I need learning resources for the following topic:\n\n`;
    prompt += `**Topic:** ${input.topic}\n`;
    prompt += `**Skill Level:** ${input.skillLevel}\n`;
    prompt += `**Learning Depth:** ${input.learningDepth}\n`;

    if (input.resourcePreferences && input.resourcePreferences.length > 0) {
        prompt += `**Preferred Resource Types:** ${input.resourcePreferences.join(', ')}\n`;
    }

    if (input.focusAreas && input.focusAreas.length > 0) {
        prompt += `**Focus Areas:** ${input.focusAreas.join(', ')}\n`;
    }

    if (input.avoidTopics && input.avoidTopics.length > 0) {
        prompt += `**Topics to Avoid:** ${input.avoidTopics.join(', ')}\n`;
    }

    prompt += `\nPlease gather comprehensive learning resources for this topic, organized by type.`;

    return prompt;
}

/**
 * Format resources for inclusion in the main agent's system prompt
 */
export function formatResourcesForSystemPrompt(resources: string): string {
    return `\n\n---\n\n## Available Learning Resources\n\n${resources}\n\n---\n\nYou can reference these resources when building the learning path. Include relevant URLs in your daily plans.`;
}

