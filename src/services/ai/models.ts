import { openai } from '@ai-sdk/openai';

/**
 * GPT-4o model name - Latest OpenAI model with structured output support
 * Best for complex reasoning and structured data generation
 */
export const GPT_4O_MODEL = 'gpt-5';

/**
 * GPT-4o-mini model name - Faster and more cost-effective
 * Good for simpler tasks while maintaining quality
 */
export const GPT_4O_MINI_MODEL = 'gpt-4o-mini';

/**
 * Default model name for learning path generation
 * Using GPT-4o for best quality structured outputs
 */
export const LEARNING_PATH_MODEL = GPT_4O_MODEL;

export const openaiModel = openai(LEARNING_PATH_MODEL);

/**
 * Model configuration constants
 */
export const MODEL_CONFIG = {
    // Temperature settings
    TEMPERATURE: {
        DEFAULT: 0.7,
        RETRY: 0.3, // Lower temperature for retries to get more consistent results
        CREATIVE: 0.9,
        PRECISE: 0.1,
    },

    // Retry settings
    RETRY: {
        MAX_ATTEMPTS: 3,
        INITIAL_BACKOFF_MS: 1000,
    },
} as const;

