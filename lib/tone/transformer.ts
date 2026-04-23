/**
 * Tone Transformer
 * Rule-based text transformation for different writing tones
 * Supports: Formal, Confident, Concise, Friendly, Technical, Persuasive
 */

export type ToneType = 'formal' | 'confident' | 'concise' | 'friendly' | 'technical' | 'persuasive';

interface TransformRule {
  pattern: RegExp;
  replacement: string;
  description: string;
}

/**
 * Tone transformation rules database
 */
const TONE_RULES: Record<ToneType, TransformRule[]> = {
  formal: [
    {
      pattern: /\bI think\b/gi,
      replacement: 'I believe',
      description: 'Replace casual thinking with belief',
    },
    {
      pattern: /\bI guess\b/gi,
      replacement: 'I estimate',
      description: 'Replace uncertain language',
    },
    {
      pattern: /\bkinda\b/gi,
      replacement: 'somewhat',
      description: 'Replace informal qualifiers',
    },
    {
      pattern: /\bsort of\b/gi,
      replacement: 'somewhat',
      description: 'Replace informal qualifiers',
    },
    {
      pattern: /\bgonna\b/gi,
      replacement: 'going to',
      description: 'Expand contractions',
    },
    {
      pattern: /\bwanna\b/gi,
      replacement: 'want to',
      description: 'Expand contractions',
    },
    {
      pattern: /\bgot to\b/gi,
      replacement: 'must',
      description: 'Use formal obligation',
    },
    {
      pattern: /\bthanks\b/gi,
      replacement: 'Thank you',
      description: 'Formalize gratitude',
    },
    {
      pattern: /\bhelp out\b/gi,
      replacement: 'assist',
      description: 'Use formal verbs',
    },
    {
      pattern: /\bfigure out\b/gi,
      replacement: 'determine',
      description: 'Use formal verbs',
    },
    {
      pattern: /\blots of\b/gi,
      replacement: 'numerous',
      description: 'Replace informal quantifiers',
    },
    {
      pattern: /\ba lot of\b/gi,
      replacement: 'many',
      description: 'Replace informal quantifiers',
    },
  ],
  
  confident: [
    {
      pattern: /\bI think I can\b/gi,
      replacement: 'I will',
      description: 'Strengthen commitment',
    },
    {
      pattern: /\bI might be able to\b/gi,
      replacement: 'I can',
      description: 'Remove uncertainty',
    },
    {
      pattern: /\bI believe\b/gi,
      replacement: 'I am confident',
      description: 'Assert confidence',
    },
    {
      pattern: /\bmaybe\b/gi,
      replacement: 'likely',
      description: 'Strengthen possibility',
    },
    {
      pattern: /\bperhaps\b/gi,
      replacement: 'certainly',
      description: 'Remove hedging',
    },
    {
      pattern: /\bI hope\b/gi,
      replacement: 'I expect',
      description: 'Show conviction',
    },
    {
      pattern: /\bI'll try to\b/gi,
      replacement: 'I will',
      description: 'Commit fully',
    },
    {
      pattern: /\bshould be able to\b/gi,
      replacement: 'will',
      description: 'Remove conditional language',
    },
    {
      pattern: /\bcould potentially\b/gi,
      replacement: 'will',
      description: 'Assert capability',
    },
    {
      pattern: /\bI suppose\b/gi,
      replacement: 'I know',
      description: 'Show certainty',
    },
    {
      pattern: /\bprobably\b/gi,
      replacement: 'definitely',
      description: 'Strengthen assertion',
    },
  ],
  
  concise: [
    {
      pattern: /\bin order to\b/gi,
      replacement: 'to',
      description: 'Remove redundancy',
    },
    {
      pattern: /\bdue to the fact that\b/gi,
      replacement: 'because',
      description: 'Simplify reasoning',
    },
    {
      pattern: /\bfor the purpose of\b/gi,
      replacement: 'to',
      description: 'Remove wordiness',
    },
    {
      pattern: /\bat this point in time\b/gi,
      replacement: 'now',
      description: 'Simplify time reference',
    },
    {
      pattern: /\bin the event that\b/gi,
      replacement: 'if',
      description: 'Simplify conditionals',
    },
    {
      pattern: /\bwith regard to\b/gi,
      replacement: 'regarding',
      description: 'Reduce prepositions',
    },
    {
      pattern: /\bin spite of the fact that\b/gi,
      replacement: 'although',
      description: 'Simplify concessions',
    },
    {
      pattern: /\bhas the ability to\b/gi,
      replacement: 'can',
      replacement: 'Remove verbose ability',
    },
    {
      pattern: /\bis able to\b/gi,
      replacement: 'can',
      description: 'Simplify capability',
    },
    {
      pattern: /\bvery unique\b/gi,
      replacement: 'unique',
      description: 'Remove redundant modifier',
    },
    {
      pattern: /\bbasically\b/gi,
      replacement: '',
      description: 'Remove filler',
    },
    {
      pattern: /\bactually\b/gi,
      replacement: '',
      description: 'Remove filler',
    },
  ],
  
  friendly: [
    {
      pattern: /\bI am writing to\b/gi,
      replacement: "I'd love to",
      description: 'Add warmth',
    },
    {
      pattern: /\bThank you\b/gi,
      replacement: 'Thanks so much',
      description: 'Warm gratitude',
    },
    {
      pattern: /\bSincerely\b/gi,
      replacement: 'Best regards',
      description: 'Friendly closing',
    },
    {
      pattern: /\bI must inform you\b/gi,
      replacement: 'I wanted to let you know',
      description: 'Soften communication',
    },
    {
      pattern: /\bregarding\b/gi,
      replacement: 'about',
      description: 'Casual language',
    },
    {
      pattern: /\bI would appreciate\b/gi,
      replacement: "I'd really appreciate",
      description: 'Personal touch',
    },
    {
      pattern: /\bassist\b/gi,
      replacement: 'help',
      description: 'Casual service',
    },
    {
      pattern: /\bPlease find attached\b/gi,
      replacement: "I've attached",
      description: 'Conversational',
    },
  ],
  
  technical: [
    {
      pattern: /\bmake\b/gi,
      replacement: 'implement',
      description: 'Technical verb',
    },
    {
      pattern: /\bfix\b/gi,
      replacement: 'resolve',
      description: 'Technical problem-solving',
    },
    {
      pattern: /\buse\b/gi,
      replacement: 'utilize',
      description: 'Formal usage',
    },
    {
      pattern: /\bshow\b/gi,
      replacement: 'demonstrate',
      description: 'Technical presentation',
    },
    {
      pattern: /\bwork on\b/gi,
      replacement: 'develop',
      description: 'Development focus',
    },
    {
      pattern: /\bquickly\b/gi,
      replacement: 'efficiently',
      description: 'Technical efficiency',
    },
    {
      pattern: /\beasily\b/gi,
      replacement: 'seamlessly',
      description: 'Technical smoothness',
    },
  ],
  
  persuasive: [
    {
      pattern: /\bI can\b/gi,
      replacement: 'I excel at',
      description: 'Highlight capability',
    },
    {
      pattern: /\bI have experience\b/gi,
      replacement: 'I bring proven expertise',
      description: 'Emphasize value',
    },
    {
      pattern: /\bI worked on\b/gi,
      replacement: 'I successfully delivered',
      description: 'Result focus',
    },
    {
      pattern: /\bI know\b/gi,
      replacement: 'I am expert in',
      description: 'Assert mastery',
    },
    {
      pattern: /\bI will\b/gi,
      replacement: 'I guarantee to',
      description: 'Strengthen promise',
    },
    {
      pattern: /\bgood at\b/gi,
      replacement: 'exceptional at',
      description: 'Boost competence',
    },
    {
      pattern: /\bhelp you\b/gi,
      replacement: 'transform your',
      description: 'Impact language',
    },
  ],
};

/**
 * Transform text to specified tone
 */
export function transformTone(text: string, targetTone: ToneType): string {
  if (!text || !targetTone) return text;
  
  let transformed = text;
  const rules = TONE_RULES[targetTone];
  
  if (!rules) {
    console.warn(`Unknown tone: ${targetTone}`);
    return text;
  }
  
  // Apply all rules for the target tone
  rules.forEach(rule => {
    transformed = transformed.replace(rule.pattern, rule.replacement);
  });
  
  return transformed;
}

/**
 * Apply multiple tone transformations in sequence
 * Useful for combining tones (e.g., formal + confident)
 */
export function transformMultipleTones(text: string, tones: ToneType[]): string {
  let result = text;
  tones.forEach(tone => {
    result = transformTone(result, tone);
  });
  return result;
}

/**
 * Get transformation suggestions without applying them
 * Useful for showing preview of changes
 */
export function getToneTransformations(text: string, targetTone: ToneType): Array<{
  original: string;
  suggestion: string;
  description: string;
}> {
  const rules = TONE_RULES[targetTone];
  if (!rules) return [];
  
  const suggestions: Array<{
    original: string;
    suggestion: string;
    description: string;
  }> = [];
  
  rules.forEach(rule => {
    const matches = text.match(rule.pattern);
    if (matches && matches.length > 0) {
      matches.forEach(match => {
        suggestions.push({
          original: match,
          suggestion: match.replace(rule.pattern, rule.replacement),
          description: rule.description,
        });
      });
    }
  });
  
  return suggestions;
}

/**
 * Analyze text for tone characteristics
 */
export function analyzeTone(text: string): {
  currentTone: string;
  characteristics: string[];
  suggestions: ToneType[];
} {
  const characteristics: string[] = [];
  const suggestions: ToneType[] = [];
  
  // Check for informal language
  if (/\b(gonna|wanna|kinda|sorta|ya|yep|nope)\b/gi.test(text)) {
    characteristics.push('Informal language detected');
    suggestions.push('formal');
  }
  
  // Check for uncertain language
  if (/\b(maybe|perhaps|might|possibly|probably)\b/gi.test(text)) {
    characteristics.push('Uncertain or hedging language');
    suggestions.push('confident');
  }
  
  // Check for wordiness
  if (/\b(in order to|due to the fact that|at this point in time)\b/gi.test(text)) {
    characteristics.push('Verbose phrasing');
    suggestions.push('concise');
  }
  
  // Check for formal language
  if (/\b(therefore|consequently|furthermore|nevertheless|moreover)\b/gi.test(text)) {
    characteristics.push('Formal connectors present');
  }
  
  // Determine current tone
  let currentTone = 'neutral';
  if (characteristics.length > 0) {
    currentTone = characteristics[0].includes('Informal') ? 'informal' : 'formal';
  }
  
  return {
    currentTone,
    characteristics,
    suggestions: [...new Set(suggestions)],
  };
}

/**
 * Smart tone transformation based on context
 * Automatically selects best tone for proposal writing
 */
export function smartTransform(text: string, context: 'proposal' | 'cover_letter' | 'email'): string {
  const contextTones: Record<string, ToneType[]> = {
    proposal: ['formal', 'confident', 'persuasive'],
    cover_letter: ['formal', 'confident'],
    email: ['friendly', 'concise'],
  };
  
  const tones = contextTones[context] || ['formal'];
  return transformMultipleTones(text, tones);
}

/**
 * Get available tones with descriptions
 */
export function getAvailableTones(): Array<{ value: ToneType; label: string; description: string }> {
  return [
    {
      value: 'formal',
      label: 'Formal',
      description: 'Professional and polished language for business contexts',
    },
    {
      value: 'confident',
      label: 'Confident',
      description: 'Assertive and certain tone without hedging',
    },
    {
      value: 'concise',
      label: 'Concise',
      description: 'Direct and brief, removing unnecessary words',
    },
    {
      value: 'friendly',
      label: 'Friendly',
      description: 'Warm and approachable while maintaining professionalism',
    },
    {
      value: 'technical',
      label: 'Technical',
      description: 'Precise technical terminology for specialized audiences',
    },
    {
      value: 'persuasive',
      label: 'Persuasive',
      description: 'Compelling language that highlights value and impact',
    },
  ];
}
