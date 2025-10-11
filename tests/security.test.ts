import {
    sanitizeUrl,
    sanitizeResourceItem,
    sanitizeResourceItems,
    isBinaryContent,
    validateCodeSubmission,
    redactMCQAnswers,
    redactAssessmentAnswers,
    redactPlanSensitiveInfo,
} from '../src/utils/security';
import { ResourceItem } from '../src/types/learningPath';

describe('Security Utils - URL Sanitization', () => {
    describe('sanitizeUrl', () => {
        it('should allow valid http URLs', () => {
            const url = 'http://example.com/path';
            const result = sanitizeUrl(url);
            expect(result).toBe(url);
        });

        it('should allow valid https URLs', () => {
            const url = 'https://example.com/path';
            const result = sanitizeUrl(url);
            expect(result).toBe(url);
        });

        it('should reject ftp URLs', () => {
            expect(() => sanitizeUrl('ftp://example.com')).toThrow('Disallowed URL protocol');
        });

        it('should reject file URLs', () => {
            expect(() => sanitizeUrl('file:///etc/passwd')).toThrow('Disallowed URL protocol');
        });

        it('should reject javascript URLs', () => {
            expect(() => sanitizeUrl('javascript:alert(1)')).toThrow('Disallowed URL protocol');
        });

        it('should reject data URLs', () => {
            expect(() => sanitizeUrl('data:text/html,<script>alert(1)</script>')).toThrow(
                'Disallowed URL protocol'
            );
        });

        it('should remove utm tracking parameters', () => {
            const url =
                'https://example.com/article?utm_source=twitter&utm_medium=social&utm_campaign=summer';
            const result = sanitizeUrl(url);
            expect(result).toBe('https://example.com/article');
        });

        it('should remove fbclid tracking parameter', () => {
            const url = 'https://example.com/page?fbclid=IwAR123456';
            const result = sanitizeUrl(url);
            expect(result).toBe('https://example.com/page');
        });

        it('should remove gclid tracking parameter', () => {
            const url = 'https://example.com/page?gclid=ABC123';
            const result = sanitizeUrl(url);
            expect(result).toBe('https://example.com/page');
        });

        it('should remove multiple tracking parameters', () => {
            const url =
                'https://example.com/page?utm_source=google&fbclid=123&gclid=456&important=keep';
            const result = sanitizeUrl(url);
            expect(result).toBe('https://example.com/page?important=keep');
        });

        it('should preserve non-tracking query parameters', () => {
            const url = 'https://example.com/search?q=test&page=2&utm_source=google';
            const result = sanitizeUrl(url);
            expect(result).toBe('https://example.com/search?q=test&page=2');
        });

        it('should handle URLs with fragments', () => {
            const url = 'https://example.com/page?utm_source=twitter#section';
            const result = sanitizeUrl(url);
            expect(result).toBe('https://example.com/page#section');
        });

        it('should throw error for empty string', () => {
            expect(() => sanitizeUrl('')).toThrow('URL must be a non-empty string');
        });

        it('should throw error for invalid URL format', () => {
            expect(() => sanitizeUrl('not a url')).toThrow('Invalid URL format');
        });

        it('should handle URLs with encoded characters', () => {
            const url = 'https://example.com/path%20with%20spaces?utm_source=test';
            const result = sanitizeUrl(url);
            expect(result).toBe('https://example.com/path%20with%20spaces');
        });
    });

    describe('sanitizeResourceItem', () => {
        it('should sanitize resource item URL', () => {
            const resource: ResourceItem = {
                title: 'Test Article',
                url: 'https://example.com/article?utm_source=google',
                type: 'article',
            };

            const result = sanitizeResourceItem(resource);
            expect(result.url).toBe('https://example.com/article');
            expect(result.title).toBe('Test Article');
            expect(result.type).toBe('article');
        });

        it('should throw error for invalid resource URL', () => {
            const resource: ResourceItem = {
                title: 'Test',
                url: 'javascript:alert(1)',
                type: 'article',
            };

            expect(() => sanitizeResourceItem(resource)).toThrow();
        });
    });

    describe('sanitizeResourceItems', () => {
        it('should sanitize multiple resource items', () => {
            const resources: ResourceItem[] = [
                {
                    title: 'Article 1',
                    url: 'https://example.com/1?utm_source=google',
                    type: 'article',
                },
                {
                    title: 'Video 1',
                    url: 'https://youtube.com/watch?v=123&fbclid=abc',
                    type: 'video',
                },
            ];

            const result = sanitizeResourceItems(resources);
            expect(result[0].url).toBe('https://example.com/1');
            expect(result[1].url).toBe('https://youtube.com/watch?v=123');
        });
    });
});

describe('Security Utils - Binary Detection', () => {
    describe('isBinaryContent', () => {
        it('should detect null bytes as binary', () => {
            const content = 'Hello\0World';
            expect(isBinaryContent(content)).toBe(true);
        });

        it('should not detect normal text as binary', () => {
            const content = 'This is a normal JavaScript function() { return true; }';
            expect(isBinaryContent(content)).toBe(false);
        });

        it('should not detect code with special characters as binary', () => {
            const content = 'const emoji = "🎉"; // Unicode is fine';
            expect(isBinaryContent(content)).toBe(false);
        });

        it('should detect high ratio of non-printable chars as binary', () => {
            // Create string with many non-printable characters
            const nonPrintable = Array.from({ length: 500 }, () =>
                String.fromCharCode(Math.floor(Math.random() * 20))
            ).join('');
            expect(isBinaryContent(nonPrintable)).toBe(true);
        });

        it('should handle empty string', () => {
            expect(isBinaryContent('')).toBe(false);
        });
    });

    describe('validateCodeSubmission', () => {
        it('should validate normal code', () => {
            const code = 'function add(a, b) { return a + b; }';
            expect(() => validateCodeSubmission(code)).not.toThrow();
        });

        it('should reject code exceeding size limit', () => {
            const largeCode = 'a'.repeat(2 * 1024 * 1024); // 2MB
            expect(() => validateCodeSubmission(largeCode, 1024 * 1024)).toThrow(
                'Code submission exceeds maximum size'
            );
        });

        it('should reject binary content', () => {
            const binaryCode = 'function test() {\0\0\0}';
            expect(() => validateCodeSubmission(binaryCode)).toThrow(
                'Binary content is not allowed'
            );
        });

        it('should reject empty string', () => {
            expect(() => validateCodeSubmission('')).toThrow('Code must be a non-empty string');
        });

        it('should accept code with unicode characters', () => {
            const code = 'const message = "Hello 世界! 🎉";';
            expect(() => validateCodeSubmission(code)).not.toThrow();
        });
    });
});

describe('Security Utils - MCQ Answer Redaction', () => {
    describe('redactMCQAnswers', () => {
        it('should remove correctAnswer from MCQ questions', () => {
            const questions = [
                {
                    id: 'q1',
                    question: 'What is 2+2?',
                    options: ['3', '4', '5'],
                    correctAnswer: 1,
                    explanation: 'The answer is 4',
                },
                {
                    id: 'q2',
                    question: 'What is the capital of France?',
                    options: ['London', 'Paris', 'Berlin'],
                    correctAnswer: 1,
                    explanation: 'Paris is the capital',
                },
            ];

            const redacted = redactMCQAnswers(questions);

            expect(redacted).toHaveLength(2);
            expect(redacted[0]).not.toHaveProperty('correctAnswer');
            expect(redacted[0]).not.toHaveProperty('explanation');
            expect(redacted[0]).toHaveProperty('question');
            expect(redacted[0]).toHaveProperty('options');
            expect(redacted[1]).not.toHaveProperty('correctAnswer');
            expect(redacted[1]).not.toHaveProperty('explanation');
        });

        it('should handle empty array', () => {
            const result = redactMCQAnswers([]);
            expect(result).toEqual([]);
        });

        it('should preserve other properties', () => {
            const questions = [
                {
                    id: 'q1',
                    question: 'Test?',
                    options: ['A', 'B'],
                    correctAnswer: 0,
                    difficulty: 'easy',
                    points: 10,
                },
            ];

            const redacted = redactMCQAnswers(questions);
            expect(redacted[0]).toHaveProperty('difficulty', 'easy');
            expect(redacted[0]).toHaveProperty('points', 10);
        });
    });

    describe('redactAssessmentAnswers', () => {
        it('should redact MCQ questions in assessment', () => {
            const assessment = {
                type: 'MCQ',
                title: 'Test Assessment',
                questions: [
                    {
                        id: 'q1',
                        question: 'What is 2+2?',
                        options: ['3', '4', '5'],
                        correctAnswer: 1,
                    },
                ],
            };

            const redacted = redactAssessmentAnswers(assessment);
            expect(redacted.questions[0]).not.toHaveProperty('correctAnswer');
            expect(redacted.questions[0]).toHaveProperty('question');
        });

        it('should redact hidden test cases for coding tasks', () => {
            const assessment = {
                type: 'Coding',
                title: 'Coding Assessment',
                codingTasks: [
                    {
                        id: 'task1',
                        title: 'Sum function',
                        description: 'Write a sum function',
                        testCases: [
                            { input: '1,2', expectedOutput: '3', isHidden: false },
                            { input: '10,20', expectedOutput: '30', isHidden: true },
                            { input: '0,0', expectedOutput: '0', isHidden: false },
                        ],
                    },
                ],
            };

            const redacted = redactAssessmentAnswers(assessment);
            expect(redacted.codingTasks[0].testCases).toHaveLength(2); // Only non-hidden
            expect(redacted.codingTasks[0].testCases[0].input).toBe('1,2');
            expect(redacted.codingTasks[0].testCases[1].input).toBe('0,0');
        });

        it('should handle null assessment', () => {
            expect(redactAssessmentAnswers(null)).toBeNull();
        });

        it('should handle assessment without questions', () => {
            const assessment = { type: 'MCQ', title: 'Empty' };
            const redacted = redactAssessmentAnswers(assessment);
            expect(redacted).toEqual(assessment);
        });
    });

    describe('redactPlanSensitiveInfo', () => {
        it('should redact MCQ answers from day assessments', () => {
            const plan = {
                title: 'Learning Plan',
                weeks: [
                    {
                        week: 1,
                        days: [
                            {
                                day: 1,
                                title: 'Day 1',
                                assessment: {
                                    type: 'MCQ',
                                    questions: [
                                        {
                                            id: 'q1',
                                            question: 'Test?',
                                            options: ['A', 'B'],
                                            correctAnswer: 0,
                                        },
                                    ],
                                },
                            },
                        ],
                    },
                ],
            };

            const redacted = redactPlanSensitiveInfo(plan);
            expect(redacted.weeks[0].days[0].assessment.questions[0]).not.toHaveProperty(
                'correctAnswer'
            );
        });

        it('should redact MCQ answers from WarmupQuiz sections', () => {
            const plan = {
                title: 'Learning Plan',
                weeks: [
                    {
                        week: 1,
                        days: [
                            {
                                day: 1,
                                sections: [
                                    {
                                        type: 'WarmupQuiz',
                                        title: 'Quiz',
                                        questions: [
                                            {
                                                id: 'q1',
                                                question: 'Test?',
                                                correctAnswer: 0,
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            };

            const redacted = redactPlanSensitiveInfo(plan);
            expect(redacted.weeks[0].days[0].sections[0].questions[0]).not.toHaveProperty(
                'correctAnswer'
            );
        });

        it('should redact test cases from InteractiveCoding sections', () => {
            const plan = {
                title: 'Learning Plan',
                weeks: [
                    {
                        week: 1,
                        days: [
                            {
                                day: 1,
                                sections: [
                                    {
                                        type: 'InteractiveCoding',
                                        tasks: [
                                            {
                                                id: 't1',
                                                title: 'Task',
                                                testCases: [
                                                    { input: '1', expectedOutput: '1', isHidden: false },
                                                    { input: '2', expectedOutput: '2', isHidden: true },
                                                ],
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            };

            const redacted = redactPlanSensitiveInfo(plan);
            const tasks = redacted.weeks[0].days[0].sections[0].tasks;
            expect(tasks[0].testCases).toHaveLength(1); // Only non-hidden
        });

        it('should handle plans with months structure', () => {
            const plan = {
                title: 'Learning Plan',
                months: [
                    {
                        month: 1,
                        weeks: [
                            {
                                week: 1,
                                days: [
                                    {
                                        day: 1,
                                        assessment: {
                                            questions: [{ id: 'q1', correctAnswer: 0 }],
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                ],
            };

            const redacted = redactPlanSensitiveInfo(plan);
            expect(
                redacted.months[0].weeks[0].days[0].assessment.questions[0]
            ).not.toHaveProperty('correctAnswer');
        });

        it('should not modify original plan object', () => {
            const plan = {
                title: 'Test',
                weeks: [
                    {
                        week: 1,
                        days: [
                            {
                                day: 1,
                                assessment: {
                                    questions: [{ id: 'q1', correctAnswer: 0 }],
                                },
                            },
                        ],
                    },
                ],
            };

            const redacted = redactPlanSensitiveInfo(plan);
            // Original should still have correctAnswer
            expect(plan.weeks[0].days[0].assessment.questions[0].correctAnswer).toBe(0);
            // Redacted should not
            expect(redacted.weeks[0].days[0].assessment.questions[0]).not.toHaveProperty(
                'correctAnswer'
            );
        });

        it('should handle null plan', () => {
            expect(redactPlanSensitiveInfo(null)).toBeNull();
        });
    });
});

