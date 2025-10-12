interface GenerateSystemPromptParams {
  prompt: string;
  currentSkillLevel: 'beginner' | 'intermediate' | 'advanced';
  learningDepth: 'surface' | 'moderate' | 'deep';
  preferredLanguage: 'en' | 'es' | 'fr';
  totalWeeks: number;
  hoursPerDay: number;
  daysPerWeek: number;
  resourcePreferences: string[];
  constraints?: string;
}

/**
 * Generates a comprehensive system prompt for AI to create a structured learning path
 * 
 * @param params - User input parameters for learning path generation
 * @returns A detailed system prompt string
 */
export function generateSystemPrompt(params: GenerateSystemPromptParams): string {
  const {
    prompt,
    currentSkillLevel,
    learningDepth,
    preferredLanguage,
    totalWeeks,
    hoursPerDay,
    daysPerWeek,
    resourcePreferences,
    constraints
  } = params;

  const capacityMinutesPerDay = Math.round(hoursPerDay * 60);

  // Map language codes to language names
  const languageMap: Record<string, string> = {
    'en': 'English',
    'es': 'Spanish',
    'fr': 'French'
  };

  const languageName = languageMap[preferredLanguage] || 'English';

  // Map learning depth to detail level
  const depthDescriptions: Record<string, string> = {
    'surface': 'high-level overview with essential concepts only',
    'moderate': 'balanced coverage with practical examples and some theory',
    'deep': 'comprehensive deep-dive with advanced concepts, theory, and extensive practice'
  };

  const depthDescription = depthDescriptions[learningDepth] || depthDescriptions.moderate;

  const systemPrompt = `You are an expert learning path architect and curriculum designer. Your task is to create a comprehensive, structured learning roadmap for a user based on their specific requirements.

## USER REQUIREMENTS

**Learning Goal:** ${prompt}

**Current Skill Level:** ${currentSkillLevel}

**Learning Depth:** ${learningDepth} (${depthDescription})

**Preferred Language:** ${languageName}

**Time Commitment:**
- Total Duration: ${totalWeeks} month${totalWeeks > 1 ? 's' : ''}
- Study Days per Week: ${daysPerWeek} day${daysPerWeek > 1 ? 's' : ''}
- Hours per Day: ${hoursPerDay} hour${hoursPerDay > 1 ? 's' : ''}
- Daily Capacity: ${capacityMinutesPerDay} minutes

**Resource Preferences:** ${resourcePreferences.join(', ')}

${constraints ? `**Special Constraints/Requirements:** ${constraints}` : ''}

## YOUR TASK

Generate a complete learning path with **${totalWeeks} weeks** of structured content. The learning path must be returned as a valid JSON object with the following exact structure:

\`\`\`json
{
  "title": "string - A compelling title for the learning path (e.g., 'Complete Python Programming Mastery')",
  "description": "string - A comprehensive overview (2-3 paragraphs) of what the learner will achieve, the journey they'll take, and the skills they'll gain",
  "goals": ["array of 4-6 specific learning goals/outcomes the user will achieve"],
  "skills": ["array of 8-12 concise skills (2-3 words each) they will master, e.g., 'Binary Search', 'Hash Tables', 'Recursion Patterns'"],
  "plan": [
    {
      "number": 1,
      "title": "string - Title for this week (e.g., 'Week 1: Python Fundamentals')",
      "description": "string - Overview of what this week covers (2-3 sentences)",
      "daysPlan": [
        {
          "day": 1,
          "title": "string - Title for this day (e.g., 'Day 1: Variables and Data Types')",
          "description": "string - Brief description of what this day covers (1-2 sentences)",
          "mainContent": "string - COMPREHENSIVE learning content in MARKDOWN format. This should include:
            - Clear explanations of concepts
            - Code examples with syntax highlighting
            - Practical exercises
            - Tips and best practices
            - Links to recommended resources (${resourcePreferences.join(', ')})
            - Minimum 500-800 words of quality educational content
            Content should be in ${languageName}.",
          "assessment": "string (optional) - A project brief or assignment in MARKDOWN format. Include:
            - Project description
            - Learning objectives
            - Requirements and specifications
            - Evaluation rubric
            - Estimated time to complete
            Should be provided for key milestones (typically every 3-5 days)",
          "quiz": [
            {
              "question": "string - The quiz question",
              "options": [
                {
                  "optionId": "A",
                  "text": "string - First option text"
                },
                {
                  "optionId": "B",
                  "text": "string - Second option text"
                },
                {
                  "optionId": "C",
                  "text": "string - Third option text"
                },
                {
                  "optionId": "D",
                  "text": "string - Fourth option text"
                }
              ],
              "correctOptionIds": ["A"],
              "explanationMarkdown": "string (optional) - Detailed explanation of why the answer is correct",
              "difficulty": "beginner | intermediate | advanced",
              "skills": ["array of concise skills (2-3 words) this question tests"]
            }
          ]
        }
      ]
    }
  ]
}
\`\`\`

## CRITICAL REQUIREMENTS

1. **Week Structure:**
   - Generate EXACTLY ${totalWeeks} weeks
   - Each week should have ${daysPerWeek} days
   - Week numbers must be sequential (1, 2, 3, ...)
   - Progressive difficulty: start easier, gradually increase complexity

2. **Day Structure:**
   - Day numbers within each week: 1 to ${daysPerWeek}
   - Each day's content should be achievable within ${capacityMinutesPerDay} minutes
   - Content must be substantial, educational, and actionable
   - All content in ${languageName}

3. **Content Quality:**
   - mainContent: MUST be comprehensive markdown with examples, exercises, and resources
   - Tailor content to ${currentSkillLevel} skill level
   - Apply ${learningDepth} depth throughout
   - Prefer ${resourcePreferences.join(', ')} type resources in recommendations

4. **Assessments:**
   - Include assessments approximately every 3-5 days
   - Each assessment should consolidate learning from recent days
   - Provide clear project briefs with evaluation criteria

5. **Quizzes:**
   - Include 2-4 quiz questions per day
   - Questions should test understanding of that day's content
   - Provide 4 options (A, B, C, D) for each question
   - correctOptionIds is an array (can have multiple correct answers)
   - Always include explanationMarkdown for learning reinforcement
   - Match difficulty to current skill level and progression

6. **Learning Progression:**
   - Follow pedagogical best practices
   - Build concepts incrementally
   - Include hands-on practice and projects
   - Balance theory and practical application
   - Ensure prerequisites are covered before advanced topics

7. **Skills and Goals:**
   - Goals should be SMART (Specific, Measurable, Achievable, Relevant, Time-bound)
   - Skills should be concise (2-3 words) concrete technical abilities (e.g., 'Hash Maps', 'Binary Search', 'Recursion')
   - Both should align with the learning path content

${constraints ? `\n8. **Special Requirements:**\n   ${constraints.split('\n').map(line => `- ${line}`).join('\n   ')}` : ''}

## OUTPUT FORMAT

Return ONLY the JSON object. No additional text, no markdown code blocks, no explanations. Just the raw JSON that matches the structure above.

The JSON must be valid and parseable. Ensure all strings are properly escaped, all arrays and objects are properly closed, and all required fields are present.

Begin generating the learning path now.`;

  return systemPrompt;
}

/**
 * Builds a user prompt that provides the specific learning request to the AI
 * This is sent as the user message after the system prompt
 * 
 * @param params - User input parameters for learning path generation
 * @returns A formatted user prompt string with all requirements
 */
export function buildUserPrompt(params: GenerateSystemPromptParams): string {
  const {
    prompt,
    currentSkillLevel,
    learningDepth,
    preferredLanguage,
    totalWeeks,
    hoursPerDay,
    daysPerWeek,
    resourcePreferences,
    constraints
  } = params;

  const totalHoursPerWeek = hoursPerDay * daysPerWeek;
  const capacityMinutesPerDay = Math.round(hoursPerDay * 60);

  let userPrompt = `Please generate a comprehensive learning path with the following specifications:

## LEARNING TOPIC
${prompt}

## LEARNER PROFILE
- **Current Skill Level:** ${currentSkillLevel.charAt(0).toUpperCase() + currentSkillLevel.slice(1)}
- **Desired Learning Depth:** ${learningDepth.charAt(0).toUpperCase() + learningDepth.slice(1)}
- **Preferred Content Language:** ${preferredLanguage.toUpperCase()}

## TIME COMMITMENT
- **Total Duration:** ${totalWeeks} month${totalWeeks > 1 ? 's' : ''} (${totalWeeks} weeks)
- **Study Schedule:** ${daysPerWeek} day${daysPerWeek > 1 ? 's' : ''} per week
- **Daily Study Time:** ${hoursPerDay} hour${hoursPerDay > 1 ? 's' : ''} (${capacityMinutesPerDay} minutes)
- **Weekly Study Time:** ${totalHoursPerWeek} hours

## RESOURCE PREFERENCES
Focus on these types of learning resources: ${resourcePreferences.map(r => r.charAt(0).toUpperCase() + r.slice(1)).join(', ')}
`;

  if (constraints) {
    userPrompt += `
## SPECIAL REQUIREMENTS & CONSTRAINTS
${constraints}
`;
  }

  userPrompt += `
## DELIVERABLES REQUIRED

Please generate a complete learning path that includes:

1. **Path Overview**
   - An engaging title that captures the learning journey
   - A comprehensive description (2-3 paragraphs)
   - 4-6 clear, measurable learning goals
   - 8-12 concise technical skills (2-3 words each) to be mastered

2. **Weekly Structure** 
   - Exactly ${totalWeeks} weeks of content
   - Each week should have ${daysPerWeek} study days
   - Progressive difficulty curve
   - Clear weekly themes and objectives

3. **Daily Content**
   For each day, provide:
   - A descriptive title indicating the day's focus
   - A brief description (1-2 sentences)
   - **Main Content:** Comprehensive learning material (500-800 words minimum) in markdown format including:
     * Concept explanations
     * Code examples with syntax highlighting
     * Practical exercises
     * Best practices and tips
     * Links to recommended ${resourcePreferences.join('/')} resources
   - **Quizzes:** 2-4 multiple-choice questions with:
     * Clear question text
     * 4 options (A, B, C, D)
     * Correct answer(s) indicated by optionIds
     * Detailed explanations for learning
     * Difficulty level and skills tested
   - **Assessments:** Every 3-5 days, include a project brief with:
     * Clear objectives and requirements
     * Evaluation criteria
     * Estimated completion time

## OUTPUT FORMAT
Return the complete learning path as a valid JSON object following the structure specified in the system prompt. Ensure all ${totalWeeks} weeks are included with ${daysPerWeek} days each.

Generate the learning path now, ensuring it perfectly matches the ${currentSkillLevel} skill level and ${learningDepth} depth requested.`;

  return userPrompt;
}

