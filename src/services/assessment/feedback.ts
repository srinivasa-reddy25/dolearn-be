import { createLogger } from '../../configs/logger';

const logger = createLogger('feedback-generator');

export interface FeedbackRequest {
  assessmentType: 'MCQ' | 'Coding' | 'Mixed';
  answers: Array<{
    question: string;
    userAnswer: string;
    correctAnswer?: string;
    isCorrect?: boolean;
  }>;
  topic?: string;
  level?: string;
}

export interface GeneratedFeedback {
  overall: string;
  strengths: string[];
  improvements: string[];
  nextSteps: string[];
  generatedAt: string;
  generatedBy: 'ai' | 'manual';
}

/**
 * Generate personalized feedback for assessment submissions
 * This is a placeholder that will be implemented with AI integration
 */
export async function generateFeedback(
  request: FeedbackRequest
): Promise<GeneratedFeedback> {
  logger.info({ assessmentType: request.assessmentType }, 'Generating feedback');

  // TODO: Integrate with AI service for intelligent feedback
  // For now, return rule-based feedback

  const correctAnswers = request.answers.filter((a) => a.isCorrect).length;
  const totalAnswers = request.answers.length;
  const percentage = (correctAnswers / totalAnswers) * 100;

  let overall = '';
  const strengths: string[] = [];
  const improvements: string[] = [];
  const nextSteps: string[] = [];

  if (percentage >= 90) {
    overall = 'Excellent work! You have demonstrated a strong understanding of the material.';
    strengths.push('Strong grasp of core concepts');
    strengths.push('Consistent performance across questions');
    nextSteps.push('Continue to the next module');
    nextSteps.push('Try advanced practice problems');
  } else if (percentage >= 70) {
    overall = 'Good job! You have a solid understanding with room for improvement.';
    strengths.push('Good understanding of fundamental concepts');
    improvements.push('Review areas where you had difficulty');
    nextSteps.push('Practice similar problems');
    nextSteps.push('Review missed concepts before proceeding');
  } else if (percentage >= 50) {
    overall = 'You are making progress, but there are key concepts that need more attention.';
    improvements.push('Focus on understanding core concepts');
    improvements.push('Spend more time on practice exercises');
    nextSteps.push('Review the learning materials');
    nextSteps.push('Try practice problems before retaking assessment');
  } else {
    overall = 'This topic needs more study. Don\'t worry, learning takes time!';
    improvements.push('Review the basics thoroughly');
    improvements.push('Take notes while studying');
    improvements.push('Practice with simpler examples first');
    nextSteps.push('Go back to the learning materials');
    nextSteps.push('Break down the topic into smaller parts');
    nextSteps.push('Seek additional resources if needed');
  }

  // Add specific feedback based on wrong answers
  const wrongAnswers = request.answers.filter((a) => !a.isCorrect);
  if (wrongAnswers.length > 0) {
    improvements.push(`Review ${wrongAnswers.length} question(s) you got wrong`);
  }

  return {
    overall,
    strengths,
    improvements,
    nextSteps,
    generatedAt: new Date().toISOString(),
    generatedBy: 'manual',
  };
}

/**
 * Generate feedback for coding assessments
 */
export async function generateCodingFeedback(request: {
  code: string;
  task: string;
  testResults?: Array<{ passed: boolean; message: string }>;
}): Promise<GeneratedFeedback> {
  logger.info('Generating coding feedback');

  // TODO: Integrate with AI for code review
  // For now, provide basic feedback based on test results

  const passedTests = request.testResults?.filter((t) => t.passed).length || 0;
  const totalTests = request.testResults?.length || 0;
  const percentage = totalTests > 0 ? (passedTests / totalTests) * 100 : 0;

  const strengths: string[] = [];
  const improvements: string[] = [];
  const nextSteps: string[] = [];

  let overall = 'Code submitted for review.';

  if (percentage === 100) {
    overall = 'Excellent! All test cases passed.';
    strengths.push('Correct implementation');
    strengths.push('All edge cases handled');
    nextSteps.push('Try optimizing your solution');
    nextSteps.push('Consider alternative approaches');
  } else if (percentage >= 70) {
    overall = 'Good effort! Most test cases passed.';
    strengths.push('Core logic is correct');
    improvements.push('Handle edge cases more carefully');
    nextSteps.push('Review failed test cases');
    nextSteps.push('Debug and fix remaining issues');
  } else {
    overall = 'Keep working on it. Review the requirements carefully.';
    improvements.push('Review the problem requirements');
    improvements.push('Test your code with different inputs');
    nextSteps.push('Break down the problem into smaller steps');
    nextSteps.push('Write pseudocode before coding');
  }

  return {
    overall,
    strengths,
    improvements,
    nextSteps,
    generatedAt: new Date().toISOString(),
    generatedBy: 'manual',
  };
}
