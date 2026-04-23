'use client';

import { useState, useEffect } from 'react';
import debounce from 'lodash.debounce';
import { extractKeywords, getCompetitiveHints } from '@/lib/extractors/keywordExtractor';
import { transformTone, getAvailableTones, getToneTransformations } from '@/lib/tone/transformer';
import { calculateReadability } from '@/lib/readability/scorer';
import { exportDocument } from '@/lib/utils/export';
import { createProposal, updateProposal } from '@/lib/storage/database';
import { AIEnhancement } from './AIEnhancement';
import type { ExtractedKeyword, ExtractionResult } from '@/lib/extractors/keywordExtractor';
import type { ReadabilityScore } from '@/lib/readability/scorer';
import type { ToneType } from '@/types';

interface ProposalEditorProps {
  proposalId?: number;
  onSave?: (id: number) => void;
}

export function ProposalEditor({ proposalId, onSave }: ProposalEditorProps) {
  const [jobDescription, setJobDescription] = useState('');
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [extractionResult, setExtractionResult] = useState<ExtractionResult | null>(null);
  const [readability, setReadability] = useState<ReadabilityScore | null>(null);
  const [selectedTone, setSelectedTone] = useState<ToneType>('formal');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [showHints, setShowHints] = useState(false);

  // Debounced keyword extraction
  const handleJobDescChange = debounce((text: string) => {
    if (text.length > 50) {
      const result = extractKeywords(text, { maxKeywords: 15 });
      setExtractionResult(result);
    } else {
      setExtractionResult(null);
    }
  }, 500);

  // Debounced readability calculation
  const handleContentChange = debounce((text: string) => {
    if (text.length > 50) {
      const score = calculateReadability(text);
      setReadability(score);
      autoSave(text);
    } else {
      setReadability(null);
    }
  }, 500);

  // Auto-save
  const autoSave = debounce(async (currentContent: string) => {
    if (!currentContent || currentContent.length < 10) return;

    setIsSaving(true);
    try {
      const proposalData = {
        title: title || 'Untitled Proposal',
        content: currentContent,
        jobDescription,
        keywords: extractionResult?.keywords.map(k => k.term) || [],
        wordCount: readability?.metrics.wordCount || 0,
        readabilityScore: readability?.fleschReading || 0,
        status: 'draft' as const,
        tags: [],
      };

      if (proposalId) {
        await updateProposal(proposalId, proposalData);
      } else {
        const id = await createProposal(proposalData);
        onSave?.(id);
      }

      setLastSaved(new Date());
    } catch (error) {
      console.error('Auto-save failed:', error);
    } finally {
      setIsSaving(false);
    }
  }, 2000);

  // Apply tone transformation
  const applyTone = (tone: ToneType) => {
    if (content) {
      const transformed = transformTone(content, tone);
      setContent(transformed);
      setSelectedTone(tone);
    }
  };

  // Export handlers
  const handleExport = async (format: 'pdf' | 'docx' | 'md' | 'txt') => {
    await exportDocument(content, title || 'Proposal', format, {
      metadata: {
        author: 'Your Name', // TODO: Get from user settings
      },
    });
  };

  const availableTones = getAvailableTones();
  const competitiveHints = extractionResult ? getCompetitiveHints(extractionResult) : [];

  return (
    <div className="h-full flex flex-col lg:flex-row gap-6">
      {/* Left Column - Input */}
      <div className="flex-1 flex flex-col gap-4">
        {/* Title Input */}
        <div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Proposal Title"
            className="w-full px-4 py-3 text-2xl font-bold border-b-2 border-slate-200 dark:border-slate-700 bg-transparent focus:border-primary-500 focus:outline-none"
          />
        </div>

        {/* Job Description Input */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Job Description (Optional)
          </label>
          <textarea
            value={jobDescription}
            onChange={(e) => {
              setJobDescription(e.target.value);
              handleJobDescChange(e.target.value);
            }}
            placeholder="Paste the job description here to get keyword suggestions..."
            className="w-full h-32 p-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none text-sm"
          />
        </div>

        {/* Main Content Editor */}
        <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Your Proposal
            </label>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              {isSaving && <span className="animate-pulse">Saving...</span>}
              {lastSaved && !isSaving && (
                <span>Saved {lastSaved.toLocaleTimeString()}</span>
              )}
            </div>
          </div>
          <textarea
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              handleContentChange(e.target.value);
            }}
            placeholder="Start writing your proposal..."
            className="flex-1 w-full p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
          />
        </div>

        {/* Tone & Export Actions */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Tone:
            </span>
            {availableTones.map((tone) => (
              <button
                key={tone.value}
                onClick={() => applyTone(tone.value)}
                className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                  selectedTone === tone.value
                    ? 'bg-primary-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
                title={tone.description}
              >
                {tone.label}
              </button>
            ))}
            <div className="ml-auto">
              <AIEnhancement
                content={content}
                onApply={(enhanced) => setContent(enhanced)}
              />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Export:
            </span>
            <button
              onClick={() => handleExport('pdf')}
              className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg text-sm hover:bg-red-200 dark:hover:bg-red-900/50"
            >
              PDF
            </button>
            <button
              onClick={() => handleExport('docx')}
              className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg text-sm hover:bg-blue-200 dark:hover:bg-blue-900/50"
            >
              Word
            </button>
            <button
              onClick={() => handleExport('md')}
              className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-lg text-sm hover:bg-green-200 dark:hover:bg-green-900/50"
            >
              Markdown
            </button>
            <button
              onClick={() => handleExport('txt')}
              className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-sm hover:bg-slate-200 dark:hover:bg-slate-600"
            >
              Text
            </button>
          </div>
        </div>
      </div>

      {/* Right Column - Analysis */}
      <div className="w-full lg:w-96 flex flex-col gap-4">
        {/* Keywords */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
          <h3 className="text-lg font-bold mb-3 text-slate-800 dark:text-slate-200">
            Extracted Keywords
          </h3>
          {extractionResult ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {extractionResult.keywords.slice(0, 10).map((kw, i) => (
                  <span
                    key={i}
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      kw.type === 'skill'
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                        : kw.type === 'entity'
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {kw.term}
                  </span>
                ))}
              </div>
              
              {competitiveHints.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <button
                    onClick={() => setShowHints(!showHints)}
                    className="text-sm font-semibold text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    {showHints ? 'Hide' : 'Show'} Competitive Hints ({competitiveHints.length})
                  </button>
                  
                  {showHints && (
                    <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      {competitiveHints.map((hint, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-primary-500">💡</span>
                          <span>{hint}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Paste a job description to see keyword analysis
            </p>
          )}
        </div>

        {/* Readability */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm">
          <h3 className="text-lg font-bold mb-3 text-slate-800 dark:text-slate-200">
            Readability Score
          </h3>
          {readability ? (
            <div className="space-y-3">
              <div className="flex items-end gap-3">
                <div className="text-5xl font-bold text-primary-600">
                  {readability.fleschReading}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-400 pb-2">
                  / 100
                </div>
              </div>
              
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {readability.grade}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {readability.interpretation}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 bg-slate-50 dark:bg-slate-900 rounded">
                  <div className="text-slate-500">Words</div>
                  <div className="font-semibold">{readability.metrics.wordCount}</div>
                </div>
                <div className="p-2 bg-slate-50 dark:bg-slate-900 rounded">
                  <div className="text-slate-500">Sentences</div>
                  <div className="font-semibold">{readability.metrics.sentenceCount}</div>
                </div>
                <div className="p-2 bg-slate-50 dark:bg-slate-900 rounded">
                  <div className="text-slate-500">Avg Words/Sentence</div>
                  <div className="font-semibold">{readability.metrics.avgWordsPerSentence}</div>
                </div>
                <div className="p-2 bg-slate-50 dark:bg-slate-900 rounded">
                  <div className="text-slate-500">Complex Words</div>
                  <div className="font-semibold">{readability.metrics.complexWords}</div>
                </div>
              </div>

              {readability.suggestions.length > 0 && (
                <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                  <div className="text-xs font-semibold text-amber-800 dark:text-amber-300 mb-1">
                    Suggestions:
                  </div>
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    {readability.suggestions[0]}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Write at least 50 characters to see readability analysis
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
