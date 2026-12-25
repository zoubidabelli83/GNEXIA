import { DEFAULT_MODEL, getGeminiClient } from './aiService.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { WritingAiAssistInput } from '../../validation/schemas.ts';
import type { WritingAiAction, WritingAiResponse } from '../../types/index.ts';

const LANGUAGE_LABELS: Record<'en' | 'fr' | 'ar', string> = {
  en: 'academic English',
  fr: 'academic French',
  ar: 'formal Modern Standard Arabic (academic register)',
};

const ACTION_INSTRUCTIONS: Record<WritingAiAction, string> = {
  improve_style:
    'Elevate the text into formal, precise, publication-ready academic prose while preserving exact meaning, technical terms, and existing citations.',
  rewrite:
    'Rewrite the paragraph with improved sentence variety, scholarly tone, and clear logical flow without adding unsupported factual claims.',
  simplify:
    'Simplify overly dense or convoluted sentences into clear, accessible academic language while preserving precision and meaning.',
  expand:
    'Expand the explanation thoughtfully by clarifying conceptual links, definitions, or implications. Do NOT fabricate empirical statistics, study findings, or citations.',
  shorten:
    'Condense the text concisely to remove redundancy and filler words while retaining all core arguments and existing citations.',
  improve_coherence:
    'Strengthen the logical sequencing, topic sentences, and argument progression across paragraphs.',
  improve_cohesion:
    'Enhance transitions, signposting, and lexical ties between sentences so the prose flows smoothly.',
  correct_grammar:
    'Correct grammar, punctuation, agreement, and spelling errors with minimal unnecessary rephrasing. Summarize the main corrections in notes.',
  suggest_headings:
    'Suggest a clear hierarchy of academic section and subsection headings tailored to the provided text. Output Markdown headings (#, ##, ###).',
  generate_outline:
    'Generate a structured academic outline suitable for the specified document type using Markdown headings (#, ##, ###) and brief bullet notes describing what belongs in each section. Do NOT fabricate citations or findings.',
  summarize:
    'Produce a concise, faithful academic summary capturing the key points, scope, and conclusions present in the supplied text.',
  identify_repetition:
    'Identify repeated words, redundant phrases, or duplicated arguments in the text. List specific examples and concise alternatives in both resultText and notes.',
  improve_clarity:
    'Eliminate ambiguity, vague pronouns, and passive voice where clearer active framing improves scholarly readability.',
  translate:
    'Translate the text accurately into the specified target academic language while preserving technical terminology, existing citation markers, and paragraph structure.',
};

const EPISTEMIC_NOTICE =
  'AI-assisted draft: review every sentence before inserting. GNEXIA never inserts fabricated citations and does not guarantee plagiarism-free or automated-check outcomes.';

/**
 * Runs one of 14 server-side Gemini academic writing functions.
 * Strictly stateless (`store: false`). Never fabricates citations or empirical data.
 */
export async function runWritingAiAssist(
  input: WritingAiAssistInput,
): Promise<WritingAiResponse> {
  const ai = getGeminiClient();

  const targetLangLabel = LANGUAGE_LABELS[input.targetLanguage];
  const sourceLangLabel = LANGUAGE_LABELS[input.sourceLanguage];

  const systemInstruction = [
    'You are GNEXIA, a rigorous academic writing mentor.',
    'STRICT ACADEMIC INTEGRITY RULES:',
    '1. NEVER invent, guess, or fabricate author names, years, journals, DOIs, URLs, sample sizes, or statistics.',
    '2. Preserve any existing citation markers exactly as written (e.g., (Smith, 2022), [1]).',
    '3. If supporting evidence is needed, write "[CITATION NEEDED]" instead of inventing a source.',
    '4. Never claim the output is plagiarism-free or guaranteed to pass academic integrity checks.',
    input.action === 'translate'
      ? `Translate accurately from ${sourceLangLabel} into ${targetLangLabel}.`
      : `Respond in ${targetLangLabel}.`,
    'Output valid JSON matching the requested schema.',
  ].join('\n');

  const promptParts = [
    `Task: ${ACTION_INSTRUCTIONS[input.action]}`,
    input.docType ? `Document type: ${input.docType.replace(/_/g, ' ')}` : '',
    input.documentTitle ? `Document title: ${input.documentTitle}` : '',
    input.additionalInstructions
      ? `Author guidance: ${input.additionalInstructions}`
      : '',
    '',
    'Text to process:',
    '"""',
    input.text,
    '"""',
  ].filter(Boolean);

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_MODEL,
      system_instruction: systemInstruction,
      input: promptParts.join('\n'),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            resultText: {
              type: 'string',
              description:
                'The processed academic text, outline, heading list, translation, or repetition report. Use clean plain text or simple Markdown headings (#, ##, ###) and bullet lists.',
            },
            notes: {
              type: 'string',
              description:
                'Brief factual summary of edits made or items flagged, reminding the author where citations or verification are needed.',
            },
          },
          required: ['resultText', 'notes'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new HttpError(502, 'AI writing assistant returned an empty response.', 'AI_EMPTY_RESPONSE');
    }

    const parsed = JSON.parse(raw) as { resultText?: string; notes?: string };
    const resultText = typeof parsed.resultText === 'string' ? parsed.resultText.trim() : '';
    if (!resultText) {
      throw new HttpError(502, 'AI writing assistant returned no editable text.', 'AI_EMPTY_RESPONSE');
    }

    return {
      action: input.action,
      resultText,
      notes:
        typeof parsed.notes === 'string' && parsed.notes.trim()
          ? parsed.notes.trim()
          : 'Review carefully before applying to your manuscript.',
      epistemicNotice: EPISTEMIC_NOTICE,
      modelUsed: DEFAULT_MODEL,
    };
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    console.error('[AI] Writing assistant request failed:', error);
    throw new HttpError(
      502,
      'Unable to complete the AI writing request. Please check server Gemini configuration and try again.',
      'AI_REQUEST_FAILED',
    );
  }
}
