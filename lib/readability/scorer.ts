/**
 * Readability Scorer
 * Implements multiple readability metrics including Flesch-Kincaid
 * Provides actionable suggestions for improving readability
 */

import { countSyllables } from '../extractors/keywordExtractor';

export interface ReadabilityScore {
  fleschReading: number;
  fleschKincaid: number;
  grade: string;
  interpretation: string;
  suggestions: string[];
  metrics: {
    wordCount: number;
    sentenceCount: number;
    syllableCount: number;
    avgWordsPerSentence: number;
    avgSyllablesPerWord: number;
    complexWords: number;
    longSentences: number;
  };
}

/**
 * Count sentences in text
 * Handles common abbreviations and edge cases
 */
function countSentences(text: string): number {
  // Replace common abbreviations to avoid false sentence breaks
  let cleaned = text
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|etc|e\.g|i\.e)\./gi, '$1')
    .replace(/\d+\.\d+/g, 'NUMBER'); // Handle decimals
  
  // Split on sentence terminators
  const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 0);
  
  return Math.max(sentences.length, 1); // Minimum 1 sentence
}

/**
 * Count words in text
 */
function countWords(text: string): number {
  const words = text.match(/\b[a-z]+\b/gi);
  return words ? words.length : 0;
}

/**
 * Count total syllables in text
 */
function countTotalSyllables(text: string): number {
  const words = text.match(/\b[a-z]+\b/gi) || [];
  return words.reduce((total, word) => total + countSyllables(word), 0);
}

/**
 * Identify complex words (3+ syllables)
 */
function countComplexWords(text: string): number {
  const words = text.match(/\b[a-z]+\b/gi) || [];
  return words.filter(word => countSyllables(word) >= 3).length;
}

/**
 * Count sentences with more than 20 words
 */
function countLongSentences(text: string): number {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  return sentences.filter(sentence => {
    const words = sentence.match(/\b[a-z]+\b/gi);
    return words && words.length > 20;
  }).length;
}

/**
 * Calculate Flesch Reading Ease Score
 * Formula: 206.835 - 1.015 * (total words / total sentences) - 84.6 * (total syllables / total words)
 * Score interpretation:
 * 90-100: Very Easy (5th grade)
 * 80-89: Easy (6th grade)
 * 70-79: Fairly Easy (7th grade)
 * 60-69: Standard (8th-9th grade)
 * 50-59: Fairly Difficult (10th-12th grade)
 * 30-49: Difficult (College)
 * 0-29: Very Confusing (College graduate)
 */
function calculateFleschReading(wordCount: number, sentenceCount: number, syllableCount: number): number {
  if (wordCount === 0 || sentenceCount === 0) return 0;
  
  const avgWordsPerSentence = wordCount / sentenceCount;
  const avgSyllablesPerWord = syllableCount / wordCount;
  
  const score = 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);
  
  return Math.max(0, Math.min(100, score)); // Clamp between 0-100
}

/**
 * Calculate Flesch-Kincaid Grade Level
 * Formula: 0.39 * (total words / total sentences) + 11.8 * (total syllables / total words) - 15.59
 * Returns US school grade level needed to understand the text
 */
function calculateFleschKincaid(wordCount: number, sentenceCount: number, syllableCount: number): number {
  if (wordCount === 0 || sentenceCount === 0) return 0;
  
  const avgWordsPerSentence = wordCount / sentenceCount;
  const avgSyllablesPerWord = syllableCount / wordCount;
  
  const grade = (0.39 * avgWordsPerSentence) + (11.8 * avgSyllablesPerWord) - 15.59;
  
  return Math.max(0, grade);
}

/**
 * Interpret Flesch Reading Ease score
 */
function interpretScore(score: number): { grade: string; interpretation: string } {
  if (score >= 90) {
    return {
      grade: '5th grade',
      interpretation: 'Very Easy - Easily understood by an average 11-year-old',
    };
  } else if (score >= 80) {
    return {
      grade: '6th grade',
      interpretation: 'Easy - Conversational English for consumers',
    };
  } else if (score >= 70) {
    return {
      grade: '7th grade',
      interpretation: 'Fairly Easy - Plain English',
    };
  } else if (score >= 60) {
    return {
      grade: '8th-9th grade',
      interpretation: 'Standard - Fairly easy to read',
    };
  } else if (score >= 50) {
    return {
      grade: '10th-12th grade',
      interpretation: 'Fairly Difficult - High school level',
    };
  } else if (score >= 30) {
    return {
      grade: 'College',
      interpretation: 'Difficult - College level reading',
    };
  } else {
    return {
      grade: 'College Graduate',
      interpretation: 'Very Confusing - Best understood by university graduates',
    };
  }
}

/**
 * Generate actionable suggestions based on readability metrics
 */
function generateSuggestions(metrics: ReadabilityScore['metrics'], fleschReading: number): string[] {
  const suggestions: string[] = [];
  
  // Sentence length suggestions
  if (metrics.avgWordsPerSentence > 25) {
    suggestions.push('Break up long sentences - aim for 15-20 words per sentence');
  } else if (metrics.avgWordsPerSentence > 20) {
    suggestions.push('Consider shortening some sentences for better clarity');
  }
  
  // Complex words suggestions
  const complexWordPercentage = (metrics.complexWords / metrics.wordCount) * 100;
  if (complexWordPercentage > 20) {
    suggestions.push('Replace complex words with simpler alternatives where possible');
  } else if (complexWordPercentage > 15) {
    suggestions.push('Consider simplifying technical jargon for broader appeal');
  }
  
  // Syllable suggestions
  if (metrics.avgSyllablesPerWord > 2.0) {
    suggestions.push('Use shorter, more common words to improve readability');
  }
  
  // Long sentences
  if (metrics.longSentences > metrics.sentenceCount * 0.3) {
    suggestions.push(`${metrics.longSentences} sentences are too long (>20 words) - break them up`);
  }
  
  // Overall score suggestions
  if (fleschReading < 50) {
    suggestions.push('Overall text is difficult - aim for Flesch score of 60+ for business writing');
  } else if (fleschReading < 60) {
    suggestions.push('Text could be clearer - simplify language for better engagement');
  }
  
  // Positive feedback
  if (fleschReading >= 70 && suggestions.length === 0) {
    suggestions.push('Excellent readability! Your text is clear and easy to understand');
  }
  
  return suggestions;
}

/**
 * Main readability scoring function
 */
export function calculateReadability(text: string): ReadabilityScore {
  if (!text || text.trim().length === 0) {
    return {
      fleschReading: 0,
      fleschKincaid: 0,
      grade: 'N/A',
      interpretation: 'No text to analyze',
      suggestions: ['Add text to see readability analysis'],
      metrics: {
        wordCount: 0,
        sentenceCount: 0,
        syllableCount: 0,
        avgWordsPerSentence: 0,
        avgSyllablesPerWord: 0,
        complexWords: 0,
        longSentences: 0,
      },
    };
  }
  
  // Calculate metrics
  const wordCount = countWords(text);
  const sentenceCount = countSentences(text);
  const syllableCount = countTotalSyllables(text);
  const complexWords = countComplexWords(text);
  const longSentences = countLongSentences(text);
  
  const avgWordsPerSentence = wordCount / Math.max(sentenceCount, 1);
  const avgSyllablesPerWord = syllableCount / Math.max(wordCount, 1);
  
  // Calculate scores
  const fleschReading = calculateFleschReading(wordCount, sentenceCount, syllableCount);
  const fleschKincaid = calculateFleschKincaid(wordCount, sentenceCount, syllableCount);
  
  // Interpret
  const { grade, interpretation } = interpretScore(fleschReading);
  
  // Build metrics object
  const metrics = {
    wordCount,
    sentenceCount,
    syllableCount,
    avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
    avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 10) / 10,
    complexWords,
    longSentences,
  };
  
  // Generate suggestions
  const suggestions = generateSuggestions(metrics, fleschReading);
  
  return {
    fleschReading: Math.round(fleschReading * 10) / 10,
    fleschKincaid: Math.round(fleschKincaid * 10) / 10,
    grade,
    interpretation,
    suggestions,
    metrics,
  };
}

/**
 * Quick readability check - returns just the score and grade
 */
export function quickReadabilityCheck(text: string): { score: number; grade: string } {
  const wordCount = countWords(text);
  const sentenceCount = countSentences(text);
  const syllableCount = countTotalSyllables(text);
  
  const score = calculateFleschReading(wordCount, sentenceCount, syllableCount);
  const { grade } = interpretScore(score);
  
  return { score: Math.round(score * 10) / 10, grade };
}

/**
 * Compare readability between two texts
 */
export function compareReadability(text1: string, text2: string): {
  text1: ReadabilityScore;
  text2: ReadabilityScore;
  improvement: string;
} {
  const score1 = calculateReadability(text1);
  const score2 = calculateReadability(text2);
  
  let improvement: string;
  const scoreDiff = score2.fleschReading - score1.fleschReading;
  
  if (scoreDiff > 5) {
    improvement = `Improved by ${scoreDiff.toFixed(1)} points - much easier to read!`;
  } else if (scoreDiff > 0) {
    improvement = `Slightly improved by ${scoreDiff.toFixed(1)} points`;
  } else if (scoreDiff < -5) {
    improvement = `Decreased by ${Math.abs(scoreDiff).toFixed(1)} points - consider simplifying`;
  } else if (scoreDiff < 0) {
    improvement = `Slightly decreased by ${Math.abs(scoreDiff).toFixed(1)} points`;
  } else {
    improvement = 'No change in readability';
  }
  
  return { text1: score1, text2: score2, improvement };
}

/**
 * Get readability target for different contexts
 */
export function getReadabilityTarget(context: 'proposal' | 'cover_letter' | 'blog' | 'email'): {
  targetScore: number;
  description: string;
} {
  const targets: Record<string, { targetScore: number; description: string }> = {
    proposal: {
      targetScore: 60,
      description: 'Business proposals should be clear and professional (60-70 score)',
    },
    cover_letter: {
      targetScore: 65,
      description: 'Cover letters should be accessible and engaging (65-75 score)',
    },
    blog: {
      targetScore: 70,
      description: 'Blog posts should be easy to read for broader audiences (70-80 score)',
    },
    email: {
      targetScore: 75,
      description: 'Emails should be quick and easy to scan (75-85 score)',
    },
  };
  
  return targets[context] || targets.proposal;
}
