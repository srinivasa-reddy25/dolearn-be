import {
    scoreMCQ,
    executeCode,
    validateCodeSubmission,
    extractAnswerKey,
    MCQAnswer,
} from '../src/services/assessment/scorer';

describe('Assessment Scorer Service', () => {
    describe('scoreMCQ', () => {
        it('should score MCQ correctly with all correct answers', () => {
            const answers: MCQAnswer[] = [
                { questionId: 'q1', answer: 0 },
                { questionId: 'q2', answer: 2 },
                { questionId: 'q3', answer: 1 },
            ];

            const answerKey = new Map([
                ['q1', 0],
                ['q2', 2],
                ['q3', 1],
            ]);

            const result = scoreMCQ(answers, answerKey);

            expect(result.score).toBe(3);
            expect(result.maxScore).toBe(3);
            expect(result.percentage).toBe(100);
            expect(result.breakdown).toHaveLength(3);
            expect(result.breakdown.every((b) => b.correct)).toBe(true);
        });

        it('should score MCQ with some incorrect answers', () => {
            const answers: MCQAnswer[] = [
                { questionId: 'q1', answer: 0 }, // Correct
                { questionId: 'q2', answer: 1 }, // Incorrect
                { questionId: 'q3', answer: 1 }, // Correct
            ];

            const answerKey = new Map([
                ['q1', 0],
                ['q2', 2],
                ['q3', 1],
            ]);

            const result = scoreMCQ(answers, answerKey);

            expect(result.score).toBe(2);
            expect(result.maxScore).toBe(3);
            expect(result.percentage).toBeCloseTo(66.67, 1);
            expect(result.breakdown[0].correct).toBe(true);
            expect(result.breakdown[1].correct).toBe(false);
            expect(result.breakdown[2].correct).toBe(true);
        });

        it('should handle multiple choice answers (arrays)', () => {
            const answers: MCQAnswer[] = [
                { questionId: 'q1', answer: [0, 2] },
                { questionId: 'q2', answer: [1, 3] },
            ];

            const answerKey = new Map([
                ['q1', [0, 2]],
                ['q2', [1, 2]], // Different order
            ]);

            const result = scoreMCQ(answers, answerKey);

            expect(result.breakdown[0].correct).toBe(true); // Order doesn't matter
            expect(result.breakdown[1].correct).toBe(false); // Different values
        });

        it('should be deterministic with same inputs', () => {
            const answers: MCQAnswer[] = [
                { questionId: 'q1', answer: 0 },
                { questionId: 'q2', answer: 2 },
            ];

            const answerKey = new Map([
                ['q1', 0],
                ['q2', 2],
            ]);

            const result1 = scoreMCQ(answers, answerKey);
            const result2 = scoreMCQ(answers, answerKey);

            expect(result1).toEqual(result2);
        });
    });

    describe('executeCode', () => {
        it('should execute simple function with passing tests', () => {
            const code = `
        function add(a, b) {
          return a + b;
        }
      `;

            const result = executeCode({
                code,
                language: 'javascript',
                taskId: 'task1',
                tests: [
                    { input: [1, 2], expected: 3 },
                    { input: [5, 5], expected: 10 },
                    { input: [0, 0], expected: 0 },
                ],
            });

            expect(result.passed).toBe(true);
            expect(result.passedTests).toBe(3);
            expect(result.totalTests).toBe(3);
            expect(result.score).toBe(3);
            expect(result.testResults.every((t) => t.passed)).toBe(true);
        });

        it('should handle failing tests', () => {
            const code = `
        function multiply(a, b) {
          return a + b; // Wrong implementation
        }
      `;

            const result = executeCode({
                code,
                language: 'javascript',
                taskId: 'task1',
                tests: [
                    { input: [2, 3], expected: 6 },
                    { input: [5, 4], expected: 20 },
                ],
            });

            expect(result.passed).toBe(false);
            expect(result.passedTests).toBe(0);
            expect(result.totalTests).toBe(2);
            expect(result.testResults.every((t) => !t.passed)).toBe(true);
        });

        it('should timeout infinite loops', () => {
            const code = `
        function infiniteLoop() {
          while(true) {}
          return 1;
        }
      `;

            const result = executeCode(
                {
                    code,
                    language: 'javascript',
                    taskId: 'task1',
                    tests: [{ input: [], expected: 1 }],
                },
                { timeout: 1000 }
            );

            expect(result.passed).toBe(false);
            expect(result.testResults[0].error).toContain('timeout');
        });

        it('should handle runtime errors safely', () => {
            const code = `
        function buggyFunction(x) {
          return x.nonExistent.property;
        }
      `;

            const result = executeCode({
                code,
                language: 'javascript',
                taskId: 'task1',
                tests: [{ input: [{}], expected: 'anything' }],
            });

            expect(result.passed).toBe(false);
            expect(result.testResults[0].error).toBeDefined();
        });

        it('should handle array comparisons', () => {
            const code = `
        function reverseArray(arr) {
          return arr.reverse();
        }
      `;

            const result = executeCode({
                code,
                language: 'javascript',
                taskId: 'task1',
                tests: [
                    { input: [[1, 2, 3]], expected: [3, 2, 1] },
                    { input: [['a', 'b']], expected: ['b', 'a'] },
                ],
            });

            expect(result.passed).toBe(true);
            expect(result.passedTests).toBe(2);
        });

        it('should handle object comparisons', () => {
            const code = `
        function createPerson(name, age) {
          return { name, age };
        }
      `;

            const result = executeCode({
                code,
                language: 'javascript',
                taskId: 'task1',
                tests: [
                    { input: ['John', 30], expected: { name: 'John', age: 30 } },
                    { input: ['Jane', 25], expected: { name: 'Jane', age: 25 } },
                ],
            });

            expect(result.passed).toBe(true);
            expect(result.passedTests).toBe(2);
        });

        it('should be safe from require/import', () => {
            const code = `
        function tryRequire() {
          const fs = require('fs');
          return fs;
        }
      `;

            const result = executeCode({
                code,
                language: 'javascript',
                taskId: 'task1',
                tests: [{ input: [], expected: {} }],
            });

            expect(result.passed).toBe(false);
            expect(result.testResults[0].error).toBeDefined();
        });
    });

    describe('validateCodeSubmission', () => {
        it('should accept valid code', () => {
            const code = `
        function validFunction(x, y) {
          return x + y;
        }
      `;

            const result = validateCodeSubmission(code);

            expect(result.valid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should reject code with require', () => {
            const code = `
        const fs = require('fs');
        function readFile() {}
      `;

            const result = validateCodeSubmission(code);

            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('require'))).toBe(true);
        });

        it('should reject code with eval', () => {
            const code = `
        function dangerousCode(x) {
          return eval(x);
        }
      `;

            const result = validateCodeSubmission(code);

            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('eval'))).toBe(true);
        });

        it('should reject code with fs access', () => {
            const code = `
        function tryFs() {
          fs.readFileSync('/etc/passwd');
        }
      `;

            const result = validateCodeSubmission(code);

            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('fs'))).toBe(true);
        });

        it('should reject code exceeding length limit', () => {
            const code = 'a'.repeat(20000);

            const result = validateCodeSubmission(code);

            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('length'))).toBe(true);
        });

        it('should reject code with too many loops', () => {
            const code = `
        function manyLoops() {
          for(let i=0; i<10; i++) {}
          for(let i=0; i<10; i++) {}
          for(let i=0; i<10; i++) {}
          for(let i=0; i<10; i++) {}
          for(let i=0; i<10; i++) {}
          for(let i=0; i<10; i++) {}
          for(let i=0; i<10; i++) {}
          for(let i=0; i<10; i++) {}
          for(let i=0; i<10; i++) {}
          for(let i=0; i<10; i++) {}
          for(let i=0; i<10; i++) {}
        }
      `;

            const result = validateCodeSubmission(code);

            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('loop'))).toBe(true);
        });
    });

    describe('extractAnswerKey', () => {
        it('should extract answer key from assessment plan', () => {
            const assessmentPlan = {
                questions: [
                    { id: 'q1', correctAnswer: 0 },
                    { id: 'q2', correctAnswer: 2 },
                    { id: 'q3', correctAnswer: [1, 3] },
                ],
            };

            const answerKey = extractAnswerKey(assessmentPlan);

            expect(answerKey.size).toBe(3);
            expect(answerKey.get('q1')).toBe(0);
            expect(answerKey.get('q2')).toBe(2);
            expect(answerKey.get('q3')).toEqual([1, 3]);
        });

        it('should return empty map for invalid plan', () => {
            const answerKey = extractAnswerKey(null);
            expect(answerKey.size).toBe(0);
        });
    });

    describe('Integration: Sample Coding Task', () => {
        it('should correctly evaluate a two-sum solution', () => {
            const code = `
        function twoSum(nums, target) {
          const map = {};
          for (let i = 0; i < nums.length; i++) {
            const complement = target - nums[i];
            if (complement in map) {
              return [map[complement], i];
            }
            map[nums[i]] = i;
          }
          return [];
        }
      `;

            const result = executeCode({
                code,
                language: 'javascript',
                taskId: 'two-sum',
                tests: [
                    { input: [[2, 7, 11, 15], 9], expected: [0, 1] },
                    { input: [[3, 2, 4], 6], expected: [1, 2] },
                    { input: [[3, 3], 6], expected: [0, 1] },
                ],
            });

            expect(result.passed).toBe(true);
            expect(result.passedTests).toBe(3);
            expect(result.score).toBe(3);
            expect(result.maxScore).toBe(3);
        });

        it('should correctly evaluate a palindrome solution', () => {
            const code = `
        function isPalindrome(s) {
          const cleaned = s.toLowerCase().replace(/[^a-z0-9]/g, '');
          return cleaned === cleaned.split('').reverse().join('');
        }
      `;

            const result = executeCode({
                code,
                language: 'javascript',
                taskId: 'palindrome',
                tests: [
                    { input: ['A man, a plan, a canal: Panama'], expected: true },
                    { input: ['race a car'], expected: false },
                    { input: [' '], expected: true },
                ],
            });

            expect(result.passed).toBe(true);
            expect(result.score).toBe(3);
        });
    });
});

