import { ResourceItem } from '../types/learningPath';
import { createLogger } from '../configs/logger';

const logger = createLogger('security-utils');

/**
 * List of tracking parameters to remove from URLs
 */
const TRACKING_PARAMS = [
    // Google Analytics
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'utm_id',
    'utm_source_platform',
    'utm_creative_format',
    'utm_marketing_tactic',
    // Facebook
    'fbclid',
    'fb_action_ids',
    'fb_action_types',
    'fb_source',
    'fb_ref',
    // Google Ads
    'gclid',
    'gclsrc',
    'dclid',
    // Microsoft/Bing
    'msclkid',
    // Twitter
    'twclid',
    // TikTok
    'ttclid',
    // Other common tracking
    'mc_cid',
    'mc_eid',
    '_ga',
    '_gl',
    'ref',
    'referrer',
];

/**
 * Validates and sanitizes a URL
 * @param url - URL to validate
 * @returns Sanitized URL
 * @throws Error if URL is invalid or uses disallowed protocol
 */
export function sanitizeUrl(url: string): string {
    if (!url || typeof url !== 'string') {
        throw new Error('URL must be a non-empty string');
    }

    // Trim whitespace
    url = url.trim();

    // Parse URL
    let parsedUrl: URL;
    try {
        parsedUrl = new URL(url);
    } catch (error) {
        throw new Error('Invalid URL format');
    }

    // Only allow http and https protocols
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error(`Disallowed URL protocol: ${parsedUrl.protocol}. Only http and https are allowed.`);
    }

    // Remove tracking parameters
    TRACKING_PARAMS.forEach((param) => {
        parsedUrl.searchParams.delete(param);
    });

    return parsedUrl.toString();
}

/**
 * Validates and sanitizes resource items
 * @param resource - Resource item to sanitize
 * @returns Sanitized resource item
 */
export function sanitizeResourceItem(resource: ResourceItem): ResourceItem {
    try {
        const sanitizedUrl = sanitizeUrl(resource.url);
        return {
            ...resource,
            url: sanitizedUrl,
        };
    } catch (error) {
        logger.warn({ url: resource.url, error: error instanceof Error ? error.message : 'Unknown error' }, 'Failed to sanitize resource URL');
        throw error;
    }
}

/**
 * Sanitizes an array of resource items
 * @param resources - Array of resource items
 * @returns Array of sanitized resource items
 */
export function sanitizeResourceItems(resources: ResourceItem[]): ResourceItem[] {
    return resources.map((resource) => sanitizeResourceItem(resource));
}

/**
 * Detects if content appears to be binary data
 * @param content - String content to check
 * @returns true if content appears to be binary
 */
export function isBinaryContent(content: string): boolean {
    if (!content || typeof content !== 'string') {
        return false;
    }

    // Check for null bytes (common in binary files)
    if (content.includes('\0')) {
        return true;
    }

    // Check for high percentage of non-printable characters
    const totalChars = content.length;
    if (totalChars === 0) return false;

    let nonPrintableCount = 0;
    const sampleSize = Math.min(totalChars, 1000); // Sample first 1000 chars for performance

    for (let i = 0; i < sampleSize; i++) {
        const charCode = content.charCodeAt(i);
        // Count non-printable ASCII characters (excluding common whitespace)
        if (
            (charCode < 32 && charCode !== 9 && charCode !== 10 && charCode !== 13) ||
            charCode === 127
        ) {
            nonPrintableCount++;
        }
    }

    // If more than 30% of sampled characters are non-printable, likely binary
    const nonPrintableRatio = nonPrintableCount / sampleSize;
    return nonPrintableRatio > 0.3;
}

/**
 * Validates code submission size and content
 * @param code - Code string to validate
 * @param maxSizeBytes - Maximum allowed size in bytes
 * @throws Error if validation fails
 */
export function validateCodeSubmission(code: string, maxSizeBytes: number = 1024 * 1024): void {
    if (!code || typeof code !== 'string') {
        throw new Error('Code must be a non-empty string');
    }

    // Check size
    const sizeBytes = Buffer.byteLength(code, 'utf8');
    if (sizeBytes > maxSizeBytes) {
        throw new Error(
            `Code submission exceeds maximum size of ${maxSizeBytes} bytes (received ${sizeBytes} bytes)`
        );
    }

    // Check for binary content
    if (isBinaryContent(code)) {
        throw new Error('Binary content is not allowed in code submissions');
    }
}

/**
 * Removes correct answers from MCQ questions
 * @param questions - Array of MCQ questions
 * @returns Array of questions with answers redacted
 */
export function redactMCQAnswers<T extends { correctAnswer?: any; explanation?: string }>(
    questions: T[]
): Omit<T, 'correctAnswer' | 'explanation'>[] {
    return questions.map((question) => {
        const { correctAnswer, explanation, ...rest } = question;
        return rest;
    });
}

/**
 * Removes correct answers from assessment plan
 * @param assessment - Assessment plan object
 * @returns Assessment plan with answers redacted
 */
export function redactAssessmentAnswers(assessment: any): any {
    if (!assessment) return assessment;

    const redacted = { ...assessment };

    // Redact MCQ questions
    if (redacted.questions && Array.isArray(redacted.questions)) {
        redacted.questions = redactMCQAnswers(redacted.questions);
    }

    // Don't expose test cases for coding tasks
    if (redacted.codingTasks && Array.isArray(redacted.codingTasks)) {
        redacted.codingTasks = redacted.codingTasks.map((task: any) => {
            const { testCases, ...rest } = task;
            return {
                ...rest,
                // Only return non-hidden test cases
                testCases: testCases?.filter((tc: any) => !tc.isHidden).map((tc: any) => ({
                    input: tc.input,
                    expectedOutput: tc.expectedOutput,
                })),
            };
        });
    }

    return redacted;
}

/**
 * Redacts sensitive information from a learning path plan
 * @param plan - Learning path plan
 * @returns Plan with sensitive info redacted
 */
export function redactPlanSensitiveInfo(plan: any): any {
    if (!plan) return plan;

    const redacted = JSON.parse(JSON.stringify(plan)); // Deep clone

    // Process weeks
    if (redacted.weeks && Array.isArray(redacted.weeks)) {
        redacted.weeks = redacted.weeks.map((week: any) => {
            if (week.days && Array.isArray(week.days)) {
                week.days = week.days.map((day: any) => {
                    // Redact assessment answers
                    if (day.assessment) {
                        day.assessment = redactAssessmentAnswers(day.assessment);
                    }

                    // Redact section assessments
                    if (day.sections && Array.isArray(day.sections)) {
                        day.sections = day.sections.map((section: any) => {
                            if (section.type === 'WarmupQuiz' && section.questions) {
                                return {
                                    ...section,
                                    questions: redactMCQAnswers(section.questions),
                                };
                            }
                            if (section.type === 'InteractiveCoding' && section.tasks) {
                                return {
                                    ...section,
                                    tasks: section.tasks.map((task: any) => {
                                        const { testCases, ...rest } = task;
                                        return {
                                            ...rest,
                                            testCases: testCases?.filter((tc: any) => !tc.isHidden).map((tc: any) => ({
                                                input: tc.input,
                                                expectedOutput: tc.expectedOutput,
                                            })),
                                        };
                                    }),
                                };
                            }
                            return section;
                        });
                    }

                    return day;
                });
            }

            // Redact weekly assessment
            if (week.weeklyAssessment) {
                week.weeklyAssessment = redactAssessmentAnswers(week.weeklyAssessment);
            }

            return week;
        });
    }

    // Process months
    if (redacted.months && Array.isArray(redacted.months)) {
        redacted.months = redacted.months.map((month: any) => {
            if (month.weeks && Array.isArray(month.weeks)) {
                month.weeks = month.weeks.map((week: any) => {
                    // Use same logic as above
                    if (week.days && Array.isArray(week.days)) {
                        week.days = week.days.map((day: any) => {
                            if (day.assessment) {
                                day.assessment = redactAssessmentAnswers(day.assessment);
                            }
                            if (day.sections && Array.isArray(day.sections)) {
                                day.sections = day.sections.map((section: any) => {
                                    if (section.type === 'WarmupQuiz' && section.questions) {
                                        return {
                                            ...section,
                                            questions: redactMCQAnswers(section.questions),
                                        };
                                    }
                                    if (section.type === 'InteractiveCoding' && section.tasks) {
                                        return {
                                            ...section,
                                            tasks: section.tasks.map((task: any) => {
                                                const { testCases, ...rest } = task;
                                                return {
                                                    ...rest,
                                                    testCases: testCases?.filter((tc: any) => !tc.isHidden).map((tc: any) => ({
                                                        input: tc.input,
                                                        expectedOutput: tc.expectedOutput,
                                                    })),
                                                };
                                            }),
                                        };
                                    }
                                    return section;
                                });
                            }
                            return day;
                        });
                    }
                    if (week.weeklyAssessment) {
                        week.weeklyAssessment = redactAssessmentAnswers(week.weeklyAssessment);
                    }
                    return week;
                });
            }
            return month;
        });
    }

    return redacted;
}

