# AI Integration Guide for Learning Path Generation

## Overview

This guide explains how to integrate AI into the `generateRoadmap` function in the learning path controller.

## Location

**File:** `src/controllers/learningPath.controller.ts`

**Function:** `generateRoadmap` (lines ~11-72)

## Input Data Available

When the AI is called, you'll have access to the following user inputs:

```typescript
const {
    field,              // string: e.g., "Python Programming", "Web Development"
    currentSkillLevel,  // "beginner" | "intermediate" | "advanced"
    totalWeeks,        // number: 1-12
    hoursPerDay,        // number: 0.5-12
    daysPerWeek,        // number: 1-7
    startDate,          // string: "YYYY-MM-DD" (optional)
    timezone,           // string: e.g., "America/New_York", "UTC" (default)
    goals,              // string[]: max 10 items (optional)
} = req.body;
```

Additional fields in `req.body` (if needed):
- `currentLevel` - Detailed description of current knowledge (optional)
- `learningDepth` - "surface" | "moderate" | "deep"
- `language` - 2-char ISO code (default: "en")
- `resourcePreferences` - Array of preferred resource types

## Required Output Structure

The AI must generate data matching the `LearningPath` model structure:

```typescript
{
    title: string,              // Learning path title
    description: string,        // Overall description
    plan: Week[],               // Array of weeks
    schedule: {
        totalWeeks: number,
        daysPerWeek: number,
        hoursPerDay: number,
        startDate?: string,
        timezone?: string
    },
    goals: string[],           // Learning goals
    skills: string[]           // Skills covered
}
```

### Week Structure

```typescript
{
    number: number,            // 1, 2, 3...
    title: string,             // "Week 1: Python Basics"
    description?: string,      // Brief description of the week
    daysPlan: DayPlan[]       // Array of days in this week
}
```

### DayPlan Structure

```typescript
{
    day: number,                    // 1-7 (day within the week)
    title: string,                  // "Day 1: Getting Started with Python"
    description?: string,           // Brief description
    status: "not-started",          // Always start with "not-started"
    mainContent: string,            // Markdown content (main learning material)
    assessment?: string,            // Markdown content (project/exercise)
    quiz?: QuizQuestion[],          // Optional quiz questions
    capacityMinutes?: number,       // hoursPerDay * 60
    dateISO?: string               // "YYYY-MM-DD" if startDate is provided
}
```

### QuizQuestion Structure

```typescript
{
    question: string,
    options: [
        { optionId: "A", text: "Option A text" },
        { optionId: "B", text: "Option B text" },
        { optionId: "C", text: "Option C text" },
        { optionId: "D", text: "Option D text" }
    ],
    correctOptionIds: ["A"],        // Can be multiple: ["A", "B"]
    explanationMarkdown?: string,   // Explanation of the correct answer
    difficulty?: "beginner" | "intermediate" | "advanced",
    skills?: string[]              // Related skills
}
```

## Implementation Example

Replace the TODO section (lines ~30-55) with your AI implementation:

```typescript
// TODO: AI IMPLEMENTATION HERE
// Replace the placeholder below with actual AI generation

// Example pseudo-code:
const aiPrompt = `
Generate a ${totalWeeks}-month learning roadmap for ${field}.
User's current level: ${currentSkillLevel}
Available time: ${hoursPerDay} hours/day, ${daysPerWeek} days/week
Goals: ${goals?.join(', ') || 'General mastery'}

Create a structured plan with:
- Appropriate number of weeks based on totalWeeks and daysPerWeek
- Daily content with mainContent in markdown format
- Assessments and projects
- Progressive difficulty
- Quiz questions for knowledge checks
`;

const aiResponse = await yourAIService.generate(aiPrompt);

// Parse AI response to match the required structure
const generatedPlan = {
    title: aiResponse.title,
    description: aiResponse.description,
    plan: aiResponse.weeks.map((week, index) => ({
        number: index + 1,
        title: week.title,
        description: week.description,
        daysPlan: week.days.map((day, dayIndex) => ({
            day: dayIndex + 1,
            title: day.title,
            description: day.description,
            status: "not-started",
            mainContent: day.content,
            assessment: day.project,
            quiz: day.quiz || [],
            capacityMinutes: hoursPerDay * 60,
            dateISO: startDate ? calculateDate(startDate, index, dayIndex) : undefined
        }))
    })),
    schedule: {
        totalWeeks,
        daysPerWeek,
        hoursPerDay,
        startDate: startDate || new Date().toISOString().split('T')[0],
        timezone: timezone || 'UTC'
    },
    goals: goals || [],
    skills: aiResponse.skills || []
};
```

## Calculation Helpers

### Total Weeks Calculation

```typescript
const weeksPerMonth = 4; // Approximate
const totalWeeks = Math.ceil((totalWeeks * daysPerWeek * weeksPerMonth) / daysPerWeek);
```

### Date Calculation (if startDate provided)

```typescript
import dayjs from 'dayjs';

function calculateDate(startDate: string, weekIndex: number, dayIndex: number, daysPerWeek: number): string {
    const totalDaysOffset = (weekIndex * daysPerWeek) + dayIndex;
    return dayjs(startDate).add(totalDaysOffset, 'day').format('YYYY-MM-DD');
}
```

### Capacity Minutes

```typescript
const capacityMinutes = hoursPerDay * 60;
```

## AI Service Integration Options

### Option 1: OpenAI API

```typescript
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const completion = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
        { role: "system", content: "You are a learning path generator expert." },
        { role: "user", content: aiPrompt }
    ],
    response_format: { type: "json_object" }
});

const aiResponse = JSON.parse(completion.choices[0].message.content);
```

### Option 2: Anthropic Claude

```typescript
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const message = await anthropic.messages.create({
    model: "claude-3-sonnet-20240229",
    max_tokens: 4096,
    messages: [
        { role: "user", content: aiPrompt }
    ]
});

const aiResponse = JSON.parse(message.content[0].text);
```

### Option 3: Custom AI Service

```typescript
// If you have your own AI service
const aiResponse = await yourCustomAIService.generateLearningPath({
    field,
    currentSkillLevel,
    totalWeeks,
    hoursPerDay,
    daysPerWeek,
    goals
});
```

## Resource Preferences Handling

Use the `resourcePreferences` array to guide content generation:

```typescript
const resourcePreferences = req.body.resourcePreferences; 
// e.g., ["youtube-videos", "tutorials", "hands-on-projects"]

// In your AI prompt:
const resourceGuidance = `
Prefer these types of resources:
${resourcePreferences.map(pref => `- ${pref}`).join('\n')}
`;
```

## Learning Depth Handling

```typescript
const learningDepth = req.body.learningDepth; // "surface" | "moderate" | "deep"

const depthGuidance = {
    surface: "Cover fundamental concepts with practical examples. Focus on breadth over depth.",
    moderate: "Balance theory and practice. Include intermediate concepts and real-world applications.",
    deep: "Comprehensive coverage with advanced topics, best practices, and complex projects."
};

// Add to AI prompt:
const depthInstruction = depthGuidance[learningDepth];
```

## Error Handling

```typescript
try {
    const aiResponse = await generateWithAI(prompt);
    
    // Validate AI response structure
    if (!aiResponse.plan || !Array.isArray(aiResponse.plan)) {
        throw new Error('Invalid AI response structure');
    }
    
    // Generate learning path
    const generatedPlan = {
        // ... structure as shown above
    };
    
    // Save to database
    const learningPath = await LearningPath.create({
        userId,
        ...generatedPlan
    });
    
    return HttpResponse.created(res, {
        message: 'Learning roadmap generated successfully',
        data: learningPath
    });
    
} catch (error: any) {
    console.error('AI generation error:', error);
    
    // Fallback to basic structure if AI fails
    return HttpResponse.serverError(res, 'Failed to generate roadmap. Please try again.');
}
```

## Testing

1. **Test with minimal input:**
```json
{
  "field": "JavaScript",
  "currentSkillLevel": "beginner",
  "totalWeeks": 3,
  "hoursPerDay": 2,
  "daysPerWeek": 5,
  "resourcePreferences": ["tutorials", "hands-on-projects"]
}
```

2. **Test with full input:**
```json
{
  "field": "Machine Learning",
  "currentSkillLevel": "intermediate",
  "currentLevel": "I know Python and basic statistics",
  "learningDepth": "deep",
  "language": "en",
  "totalWeeks": 6,
  "hoursPerDay": 3,
  "daysPerWeek": 5,
  "resourcePreferences": ["online-courses", "documentation", "hands-on-projects"],
  "startDate": "2025-01-01",
  "timezone": "America/New_York",
  "goals": [
    "Build ML models",
    "Understand deep learning",
    "Deploy production systems"
  ]
}
```

## Next Steps

1. Choose your AI provider (OpenAI, Anthropic, custom)
2. Install required packages (`npm install openai` or `npm install @anthropic-ai/sdk`)
3. Set up environment variables (OPENAI_API_KEY or ANTHROPIC_API_KEY)
4. Replace the TODO section with your AI implementation
5. Test with various inputs
6. Fine-tune prompts for better results
7. Add caching/rate limiting if needed

## References

- LearningPath Model: `src/db/models/LearningPath.ts`
- Controller: `src/controllers/learningPath.controller.ts`
- Schema Validation: `src/schemas/learningPath.ts`
- Existing AI Service (if any): Check `src/services/` folder

