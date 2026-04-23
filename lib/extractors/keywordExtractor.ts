/**
 * Keyword Extractor with TF-IDF Algorithm
 * Extracts important keywords from job descriptions for proposal optimization
 * Features: Stopword removal, entity detection, skill matching, competitive phrase extraction
 */

import { STOPWORDS, TECH_SKILLS, SOFT_SKILLS } from './constants';

export interface ExtractedKeyword {
  term: string;
  score: number;
  type: 'entity' | 'skill' | 'keyword' | 'phrase';
  frequency: number;
  category?: string;
}

export interface ExtractionResult {
  keywords: ExtractedKeyword[];
  entities: string[];
  skills: string[];
  keyPhrases: string[];
  metadata: {
    wordCount: number;
    uniqueTerms: number;
    technicalDensity: number;
    estimatedReadTime: number;
  };
}

/**
 * Core TF-IDF calculation
 * TF = (frequency of term in document) / (total terms in document)
 * IDF = log(total documents / documents containing term)
 * For single document, we use inverse term frequency as IDF approximation
 */
function calculateTFIDF(
  term: string,
  termFreq: number,
  totalTerms: number,
  corpusSize: number = 1000
): number {
  const tf = termFreq / totalTerms;
  // Simulate IDF using term rarity (inverse of normalized frequency)
  const idf = Math.log(corpusSize / (termFreq + 1));
  return tf * idf;
}

/**
 * Advanced entity detection using regex patterns
 * Detects: Companies, technologies, certifications, proper nouns
 */
function extractEntities(text: string): string[] {
  const entities: Set<string> = new Set();
  
  // Company patterns (Inc., LLC, Corp., Ltd.)
  const companyPattern = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:Inc\.|LLC|Corp\.|Ltd\.|GmbH|Limited)\b/g;
  let match;
  while ((match = companyPattern.exec(text)) !== null) {
    entities.add(match[1]);
  }
  
  // Technology/framework patterns (React.js, Node.js, AWS, etc.)
  const techPattern = /\b([A-Z][a-z]*\.?[jJ][sS]|[A-Z]{2,}|[A-Z][a-z]+[A-Z][a-z]+)\b/g;
  while ((match = techPattern.exec(text)) !== null) {
    const term = match[1];
    if (term.length > 2 && !STOPWORDS.has(term.toLowerCase())) {
      entities.add(term);
    }
  }
  
  // Certification patterns (AWS Certified, Google Cloud, Microsoft Azure, etc.)
  const certPattern = /\b(?:AWS|Google|Microsoft|Oracle|Cisco|CompTIA|PMP|Scrum|SAFe)\s+(?:Certified|Cloud|Azure|Professional)\b/gi;
  while ((match = certPattern.exec(text)) !== null) {
    entities.add(match[0]);
  }
  
  // Proper nouns (capitalized words not at sentence start)
  const sentences = text.split(/[.!?]+/);
  sentences.forEach(sentence => {
    const words = sentence.trim().split(/\s+/);
    words.slice(1).forEach(word => {
      if (/^[A-Z][a-z]+$/.test(word) && word.length > 3) {
        entities.add(word);
      }
    });
  });
  
  return Array.from(entities);
}

/**
 * Skill matching against predefined tech and soft skill databases
 */
function matchSkills(text: string): { tech: string[]; soft: string[] } {
  const lowerText = text.toLowerCase();
  const tech: Set<string> = new Set();
  const soft: Set<string> = new Set();
  
  // Match technical skills
  TECH_SKILLS.forEach(skill => {
    const skillPattern = new RegExp(`\\b${skill.toLowerCase()}\\b`, 'gi');
    if (skillPattern.test(lowerText)) {
      tech.add(skill);
    }
  });
  
  // Match soft skills
  SOFT_SKILLS.forEach(skill => {
    const skillPattern = new RegExp(`\\b${skill.toLowerCase()}\\b`, 'gi');
    if (skillPattern.test(lowerText)) {
      soft.add(skill);
    }
  });
  
  return { tech: Array.from(tech), soft: Array.from(soft) };
}

/**
 * Extract meaningful multi-word phrases (2-3 words)
 * Filters out phrases with stopwords at boundaries
 */
function extractKeyPhrases(text: string, topN: number = 10): string[] {
  const phrases: Map<string, number> = new Map();
  const words = text.toLowerCase().match(/\b[a-z]+\b/g) || [];
  
  // Extract 2-word phrases
  for (let i = 0; i < words.length - 1; i++) {
    if (!STOPWORDS.has(words[i]) && !STOPWORDS.has(words[i + 1])) {
      const phrase = `${words[i]} ${words[i + 1]}`;
      phrases.set(phrase, (phrases.get(phrase) || 0) + 1);
    }
  }
  
  // Extract 3-word phrases
  for (let i = 0; i < words.length - 2; i++) {
    if (!STOPWORDS.has(words[i]) && !STOPWORDS.has(words[i + 2])) {
      const phrase = `${words[i]} ${words[i + 1]} ${words[i + 2]}`;
      phrases.set(phrase, (phrases.get(phrase) || 0) + 1);
    }
  }
  
  // Sort by frequency and return top N
  return Array.from(phrases.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([phrase]) => phrase);
}

/**
 * Count syllables in a word (for readability calculation support)
 */
export function countSyllables(word: string): number {
  word = word.toLowerCase();
  if (word.length <= 3) return 1;
  
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  
  const syllables = word.match(/[aeiouy]{1,2}/g);
  return syllables ? syllables.length : 1;
}

/**
 * Main extraction function
 * Combines TF-IDF, entity detection, skill matching, and phrase extraction
 */
export function extractKeywords(text: string, options?: {
  maxKeywords?: number;
  minScore?: number;
  includeEntities?: boolean;
  includeSkills?: boolean;
}): ExtractionResult {
  const {
    maxKeywords = 15,
    minScore = 0.01,
    includeEntities = true,
    includeSkills = true,
  } = options || {};
  
  // Preprocessing
  const cleanText = text
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  
  const words = cleanText.toLowerCase().split(/\s+/);
  const totalWords = words.length;
  
  // Calculate term frequencies
  const termFreq: Map<string, number> = new Map();
  words.forEach(word => {
    if (!STOPWORDS.has(word) && word.length > 2) {
      termFreq.set(word, (termFreq.get(word) || 0) + 1);
    }
  });
  
  // Calculate TF-IDF scores
  const tfidfScores: Map<string, number> = new Map();
  termFreq.forEach((freq, term) => {
    const score = calculateTFIDF(term, freq, totalWords);
    if (score >= minScore) {
      tfidfScores.set(term, score);
    }
  });
  
  // Extract entities and skills
  const entities = includeEntities ? extractEntities(text) : [];
  const { tech, soft } = includeSkills ? matchSkills(text) : { tech: [], soft: [] };
  const allSkills = [...tech, ...soft];
  
  // Extract key phrases
  const keyPhrases = extractKeyPhrases(text);
  
  // Build keyword results
  const keywords: ExtractedKeyword[] = [];
  
  // Add TF-IDF keywords
  Array.from(tfidfScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxKeywords)
    .forEach(([term, score]) => {
      keywords.push({
        term,
        score,
        type: 'keyword',
        frequency: termFreq.get(term) || 0,
      });
    });
  
  // Add entities with boosted scores
  entities.forEach(entity => {
    const lowerEntity = entity.toLowerCase();
    const freq = (text.match(new RegExp(entity, 'gi')) || []).length;
    keywords.push({
      term: entity,
      score: calculateTFIDF(lowerEntity, freq, totalWords) * 1.5, // Boost entities
      type: 'entity',
      frequency: freq,
    });
  });
  
  // Add skills with boosted scores
  allSkills.forEach(skill => {
    const lowerSkill = skill.toLowerCase();
    const freq = (text.match(new RegExp(skill, 'gi')) || []).length;
    keywords.push({
      term: skill,
      score: calculateTFIDF(lowerSkill, freq, totalWords) * 2.0, // Boost skills higher
      type: 'skill',
      frequency: freq,
      category: tech.includes(skill) ? 'technical' : 'soft',
    });
  });
  
  // Sort all keywords by score and deduplicate
  const uniqueKeywords = new Map<string, ExtractedKeyword>();
  keywords.forEach(kw => {
    const key = kw.term.toLowerCase();
    if (!uniqueKeywords.has(key) || uniqueKeywords.get(key)!.score < kw.score) {
      uniqueKeywords.set(key, kw);
    }
  });
  
  const finalKeywords = Array.from(uniqueKeywords.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, maxKeywords);
  
  // Calculate metadata
  const uniqueTerms = new Set(words.filter(w => !STOPWORDS.has(w)));
  const technicalTerms = finalKeywords.filter(k => k.type === 'skill' && k.category === 'technical');
  
  return {
    keywords: finalKeywords,
    entities,
    skills: allSkills,
    keyPhrases,
    metadata: {
      wordCount: totalWords,
      uniqueTerms: uniqueTerms.size,
      technicalDensity: (technicalTerms.length / Math.max(totalWords, 1)) * 100,
      estimatedReadTime: Math.ceil(totalWords / 200), // 200 words per minute
    },
  };
}

/**
 * Utility: Format keywords for display
 */
export function formatKeywordsForDisplay(keywords: ExtractedKeyword[]): string {
  return keywords
    .slice(0, 10)
    .map(k => `${k.term} (${k.type}, score: ${k.score.toFixed(2)})`)
    .join(', ');
}

/**
 * Utility: Get competitive advantage hints
 * Analyzes keywords to suggest positioning strategies
 */
export function getCompetitiveHints(result: ExtractionResult): string[] {
  const hints: string[] = [];
  
  if (result.metadata.technicalDensity > 5) {
    hints.push('High technical density - emphasize technical expertise and certifications');
  }
  
  const skillKeywords = result.keywords.filter(k => k.type === 'skill');
  if (skillKeywords.length > 5) {
    hints.push(`Mention all ${skillKeywords.length} identified skills explicitly in your proposal`);
  }
  
  if (result.entities.length > 3) {
    hints.push(`Reference ${result.entities.slice(0, 3).join(', ')} to show industry knowledge`);
  }
  
  const topKeyword = result.keywords[0];
  if (topKeyword && topKeyword.frequency > 3) {
    hints.push(`"${topKeyword.term}" appears ${topKeyword.frequency} times - make it your central theme`);
  }
  
  return hints;
}
