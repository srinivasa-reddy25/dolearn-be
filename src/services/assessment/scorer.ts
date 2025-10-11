import vm from 'vm';
import { validateCodeSubmission as validateCode, isBinaryContent } from '../../utils/security';
import { env } from '../../configs/env';

export interface TestCase {
    input: any[];
    expected: any;
    description?: string;
}

export interface CodeSubmission {
    code: string;
    language: string;
    taskId: string;
    tests?: TestCase[];
}

export interface CodeExecutionResult {
    passed: boolean;
    testResults: Array<{
        testIndex: number;
        passed: boolean;
        expected: any;
        actual: any;
        error?: string;
        executionTime: number;
    }>;
    totalTests: number;
    passedTests: number;
    score: number;
    maxScore: number;
}

export interface MCQAnswer {
    questionId: string;
    answer: number | string | number[];
    correctAnswer?: number | string | number[];
}

export interface MCQScoreResult {
    score: number;
    maxScore: number;
    percentage: number;
    breakdown: Array<{
        questionId: string;
        correct: boolean;
        pointsAwarded: number;
        maxPoints: number;
    }>;
}

/**
 * Score MCQ assessment
 * Pure function - deterministic scoring based on answer key
 */
export function scoreMCQ(
    answers: MCQAnswer[],
    answerKey: Map<string, number | string | number[]>
): MCQScoreResult {
    const breakdown: MCQScoreResult['breakdown'] = [];
    let totalScore = 0;
    const pointsPerQuestion = 1;

    for (const answer of answers) {
        const correctAnswer = answerKey.get(answer.questionId);
        const isCorrect = compareAnswers(answer.answer, correctAnswer);

        const pointsAwarded = isCorrect ? pointsPerQuestion : 0;
        totalScore += pointsAwarded;

        breakdown.push({
            questionId: answer.questionId,
            correct: isCorrect,
            pointsAwarded,
            maxPoints: pointsPerQuestion,
        });
    }

    const maxScore = answers.length * pointsPerQuestion;

    return {
        score: totalScore,
        maxScore,
        percentage: (totalScore / maxScore) * 100,
        breakdown,
    };
}

/**
 * Compare user answer with correct answer
 */
function compareAnswers(
    userAnswer: number | string | number[],
    correctAnswer: number | string | number[] | undefined
): boolean {
    if (correctAnswer === undefined) return false;

    // Handle array answers (multiple choice)
    if (Array.isArray(userAnswer) && Array.isArray(correctAnswer)) {
        if (userAnswer.length !== correctAnswer.length) return false;
        const sortedUser = [...userAnswer].sort();
        const sortedCorrect = [...correctAnswer].sort();
        return sortedUser.every((val, idx) => val === sortedCorrect[idx]);
    }

    // Handle single answers
    return userAnswer === correctAnswer;
}

/**
 * Execute user code safely with tests
 * Uses Node.js vm module with strict timeout and disabled require
 */
export function executeCode(
    submission: CodeSubmission,
    options?: {
        timeout?: number;
        memoryLimit?: number;
    }
): CodeExecutionResult {
    const { code, tests = [] } = submission;
    const { timeout = 5000 } = options || {};

    const testResults: CodeExecutionResult['testResults'] = [];
    let passedTests = 0;

    // Extract function from code
    const functionMatch = code.match(/function\s+(\w+)/);
    const functionName = functionMatch ? functionMatch[1] : 'solution';

    for (let i = 0; i < tests.length; i++) {
        const test = tests[i];
        const startTime = Date.now();

        try {
            // Create isolated context
            const context = vm.createContext({
                console: {
                    log: () => { }, // Disable console output
                },
                setTimeout: undefined,
                setInterval: undefined,
                setImmediate: undefined,
                process: undefined,
                require: undefined,
                module: undefined,
                exports: undefined,
                __dirname: undefined,
                __filename: undefined,
            });

            // Wrap user code to return function
            const wrappedCode = `
        ${code}
        ${functionName};
      `;

            // Compile and run code
            const script = new vm.Script(wrappedCode);

            const userFunction = script.runInContext(context, {
                timeout,
                displayErrors: true,
            });

            // Execute with test inputs
            const actual = userFunction(...test.input);
            const executionTime = Date.now() - startTime;

            // Compare result
            const passed = deepEqual(actual, test.expected);

            if (passed) passedTests++;

            testResults.push({
                testIndex: i,
                passed,
                expected: test.expected,
                actual,
                executionTime,
            });
        } catch (error) {
            const executionTime = Date.now() - startTime;

            let errorMessage = 'Execution error';
            if (error instanceof Error) {
                errorMessage = error.message;

                // Check for timeout
                if (errorMessage.includes('timeout') || executionTime >= timeout) {
                    errorMessage = `Code execution timed out (${timeout}ms limit)`;
                }
            }

            testResults.push({
                testIndex: i,
                passed: false,
                expected: test.expected,
                actual: undefined,
                error: errorMessage,
                executionTime,
            });
        }
    }

    const maxScore = tests.length;
    const score = passedTests;

    return {
        passed: passedTests === tests.length && tests.length > 0,
        testResults,
        totalTests: tests.length,
        passedTests,
        score,
        maxScore,
    };
}

/**
 * Deep equality check for test results
 */
function deepEqual(a: any, b: any): boolean {
    if (a === b) return true;

    if (a == null || b == null) return a === b;

    if (typeof a !== typeof b) return false;

    if (Array.isArray(a) && Array.isArray(b)) {
        if (a.length !== b.length) return false;
        return a.every((val, idx) => deepEqual(val, b[idx]));
    }

    if (typeof a === 'object' && typeof b === 'object') {
        const keysA = Object.keys(a);
        const keysB = Object.keys(b);
        if (keysA.length !== keysB.length) return false;
        return keysA.every((key) => deepEqual(a[key], b[key]));
    }

    return false;
}

/**
 * Extract answer key from plan's assessment section
 */
export function extractAnswerKey(assessmentPlan: any): Map<string, number | string | number[]> {
    const answerKey = new Map<string, number | string | number[]>();

    if (!assessmentPlan || !assessmentPlan.questions) {
        return answerKey;
    }

    for (const question of assessmentPlan.questions) {
        if (question.id && question.correctAnswer !== undefined) {
            answerKey.set(question.id, question.correctAnswer);
        }
    }

    return answerKey;
}

/**
 * Extract test cases from plan's coding assessment
 */
export function extractTestCases(assessmentPlan: any): TestCase[] {
    if (!assessmentPlan || !assessmentPlan.testCases) {
        return [];
    }

    return assessmentPlan.testCases.map((tc: any) => ({
        input: tc.input || [],
        expected: tc.expected,
        description: tc.description,
    }));
}

/**
 * Validate code submission for security
 */
export function validateCodeSubmission(code: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Use enhanced security validation
    try {
        validateCode(code, env.MAX_CODE_SIZE_BYTES);
    } catch (error) {
        if (error instanceof Error) {
            errors.push(error.message);
            return { valid: false, errors };
        }
    }

    // Check for binary content
    if (isBinaryContent(code)) {
        errors.push('Binary content detected in code submission');
        return { valid: false, errors };
    }

    // Check for dangerous patterns
    const dangerousPatterns = [
        /require\s*\(/i,
        /import\s+/i,
        /eval\s*\(/i,
        /Function\s*\(/i,
        /child_process/i,
        /fs\./i,
        /process\./i,
        /global\./i,
        /__dirname/i,
        /__filename/i,
    ];

    for (const pattern of dangerousPatterns) {
        if (pattern.test(code)) {
            errors.push(`Forbidden pattern detected: ${pattern.source}`);
        }
    }

    // Check code length
    if (code.length > 10000) {
        errors.push('Code exceeds maximum length (10,000 characters)');
    }

    // Check for infinite loops (basic check)
    const whileCount = (code.match(/while\s*\(/g) || []).length;
    const forCount = (code.match(/for\s*\(/g) || []).length;
    if (whileCount + forCount > 10) {
        errors.push('Too many loop constructs detected');
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * Generate feedback for coding submission
 */
export function analyzeCodingSubmission(result: CodeExecutionResult): {
    strengths: string[];
    improvements: string[];
} {
    const strengths: string[] = [];
    const improvements: string[] = [];

    const passRate = result.passedTests / result.totalTests;

    if (passRate === 1) {
        strengths.push('All test cases passed!');
        strengths.push('Code executes correctly');
    } else if (passRate >= 0.7) {
        strengths.push('Most test cases passed');
        improvements.push('Review failing test cases for edge cases');
    } else if (passRate >= 0.5) {
        improvements.push('Several test cases failing');
        improvements.push('Review logic and test inputs carefully');
    } else {
        improvements.push('Most test cases failing');
        improvements.push('Review problem requirements');
        improvements.push('Test with simple inputs first');
    }

    // Check execution time
    const avgExecutionTime =
        result.testResults.reduce((sum, t) => sum + t.executionTime, 0) / result.testResults.length;

    if (avgExecutionTime > 1000) {
        improvements.push('Code execution is slow - consider optimization');
    } else if (avgExecutionTime < 100) {
        strengths.push('Efficient execution time');
    }

    // Check for errors
    const hasErrors = result.testResults.some((t) => t.error);
    if (hasErrors) {
        improvements.push('Fix runtime errors before continuing');
    }

    return { strengths, improvements };
}
