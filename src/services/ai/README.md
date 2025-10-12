# AI Services Architecture

## Overview

Our AI system uses a **two-agent architecture** to generate personalized learning paths:

1. **Resource Gatherer Agent** (`resourceGatherer.ts`) - Uses `generateText` with tools
2. **Main Learning Path Agent** (`generateRoadmap.controller.ts`) - Uses `generateObject` for structured output

## Why Two Agents?

### The Problem
We need to:
- Call external tools (web search, document retrieval) to find real learning resources
- Generate structured JSON output for the learning path

**Challenge**: `generateObject` from Vercel AI SDK doesn't support tool calling.

### The Solution
We split the work between two agents:

```
User Request
    ↓
┌─────────────────────────────────────┐
│  Resource Gatherer Agent            │
│  (generateText with tools)          │
│                                     │
│  - Calls web search tools           │
│  - Retrieves documentation          │
│  - Finds videos, articles, courses  │
│  - Returns structured text          │
└─────────────────────────────────────┘
    ↓
    Resources (formatted text)
    ↓
┌─────────────────────────────────────┐
│  Main Learning Path Agent           │
│  (generateObject without tools)     │
│                                     │
│  - Receives resources in system     │
│    prompt                           │
│  - Generates structured JSON        │
│  - Creates day-by-day plan          │
│  - Returns validated schema         │
└─────────────────────────────────────┘
    ↓
    Structured Learning Path (JSON)
```

## Resource Gatherer Agent

### Location
`src/services/ai/resourceGatherer.ts`

### Purpose
- Gather external learning resources
- Search the web for relevant content
- Find documentation, tutorials, videos, courses
- Return formatted text with links and descriptions

### Usage
```typescript
import { gatherResources, formatResourcesForSystemPrompt } from './resourceGatherer';

const resources = await gatherResources({
  topic: 'React Hooks',
  skillLevel: 'intermediate',
  learningDepth: 'comprehensive',
  resourcePreferences: ['videos', 'articles', 'documentation'],
  focusAreas: ['useState', 'useEffect', 'custom hooks'],
});

// Format for inclusion in system prompt
const formattedResources = formatResourcesForSystemPrompt(resources);
```

### Tools (Coming Soon)
Will support:
- `web_search` - Search the web for learning resources
- `get_documentation` - Fetch official documentation
- `find_videos` - Search for educational videos
- `get_course_info` - Find online courses

### Current Status
✅ Basic `generateText` implementation working
⏳ Tools will be added in the next iteration

## Main Learning Path Agent

### Location
`src/controllers/learningPath/generateRoadmap.controller.ts`

### Purpose
- Receive gathered resources
- Generate structured learning path
- Create week-by-week, day-by-day plans
- Include quizzes, assessments, and activities

### Flow
```typescript
// Step 1: Gather resources
const gatheredResources = await gatherResources({
  topic: prompt,
  skillLevel: currentSkillLevel,
  learningDepth,
  resourcePreferences,
});

// Step 2: Create base system prompt
const baseSystemPrompt = generateSystemPrompt({...});

// Step 3: Enhance with resources
const systemPrompt = baseSystemPrompt + formatResourcesForSystemPrompt(gatheredResources);

// Step 4: Generate structured learning path
const generatedPath = await generateObject({
  model: openaiModel,
  schema: z_generateLearningPath,
  system: systemPrompt,
  messages: userPromptMessages,
});
```

## Benefits of This Architecture

### 1. Separation of Concerns
- Resource gathering is isolated from path generation
- Each agent has a single, clear responsibility

### 2. Tool Support
- Resource gatherer can call multiple tools
- Main agent focuses on structured output

### 3. Flexibility
- Easy to add new tools to resource gatherer
- Main agent schema can evolve independently

### 4. Better Prompting
- Resources are provided as context in system prompt
- Main agent can reference specific URLs and resources

### 5. Cost Efficiency
- Resource gathering happens once
- Results are cached and reused

### 6. Error Handling
- If resource gathering fails, we can fall back to LLM knowledge
- Path generation is independent of external tool availability

## Adding Tools

To add tools to the resource gatherer agent, follow these steps:

### Step 1: Define the tool
```typescript
// In resourceGatherer.ts
const webSearchTool = {
  name: 'web_search',
  description: 'Search the web for learning resources',
  parameters: z.object({
    query: z.string(),
    type: z.enum(['video', 'article', 'course', 'documentation']).optional(),
  }),
};
```

### Step 2: Implement the tool function
```typescript
async function executeWebSearch(params: { query: string; type?: string }) {
  // Call external API (e.g., Google Custom Search, Brave Search)
  const results = await fetch(`https://api.search.com?q=${params.query}`);
  return results;
}
```

### Step 3: Add tool to generateText call
```typescript
const response = await generateText({
  model: openaiModel,
  system: RESOURCE_GATHERER_SYSTEM_PROMPT,
  messages: messages,
  tools: {
    web_search: webSearchTool,
  },
  temperature: 0.7,
});
```

### Step 4: Handle tool calls
```typescript
// Process tool calls and execute them
const toolResults = await processToolCalls(response.toolCalls);
return formatToolResults(toolResults);
```

## Next Steps

1. ✅ Create basic `generateText` agent
2. ⏳ Add web search tool
3. ⏳ Add documentation retrieval tool
4. ⏳ Add video search tool
5. ⏳ Add course finder tool
6. ⏳ Implement tool call handling
7. ⏳ Add caching for resource results

## Testing

To test the current implementation:

```bash
# Start the server
npm run dev

# Make a POST request to generate a learning path
curl -X POST http://localhost:3000/api/learning-paths/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "prompt": "Learn React Hooks",
    "currentSkillLevel": "intermediate",
    "learningDepth": "comprehensive",
    "totalWeeks": 4,
    "hoursPerDay": 2,
    "daysPerWeek": 5,
    "resourcePreferences": ["videos", "articles", "documentation"]
  }'
```

You should see:
1. Console log: "Step 1: Gathering learning resources..."
2. Console log: "Resources gathered successfully"
3. The main agent generates the learning path with gathered resources

## Files

- `resourceGatherer.ts` - Resource gathering agent (generateText with tools)
- `generateRoadmap.controller.ts` - Main controller using both agents
- `models.ts` - AI model configuration
- `tools.ts` - Tool schemas (legacy, for reference)
- `generate-system-prompt.ts` - System prompt generation utilities

## Questions?

For implementation details or questions, refer to:
- Vercel AI SDK docs: https://sdk.vercel.ai/docs
- OpenAI API docs: https://platform.openai.com/docs

