import { GoogleGenAI } from '@google/genai';
import { isGeminiConfigured, serverEnv } from '../config/env.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { MentorQuestionInput } from '../../validation/schemas.ts';
import type { MentorSuggestionResponse } from '../../types/index.ts';

export const DEFAULT_MODEL = 'gemini-helium';

let geminiClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    throw new HttpError(
      503,
      'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
      'AI_NOT_CONFIGURED',
    );
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: serverEnv.geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return geminiClient;
}

/**
 * Server-side academic mentoring helper powered by the Interactions API.
 * Strictly stateless (`store: false`).
 */
export async function refineResearchQuestion(
  input: MentorQuestionInput,
): Promise<MentorSuggestionResponse> {
  const ai = getGeminiClient();

  const languageDirective =
    input.locale === 'fr'
      ? 'Respond in French.'
      : input.locale === 'ar'
        ? 'Respond in Modern Standard Arabic.'
        : 'Respond in clear academic English.';

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_MODEL,
      system_instruction: `You are GNEXIA, an English Scientific Research & Academic Mentor. Help scholars transform broad topics into precise, testable research questions with disciplined methodology suggestions. ${languageDirective}`,
      input: `Discipline: ${input.discipline}\nResearch topic: ${input.topic}\n\nProvide a refined research question, a concise suggested methodology, and 4 to 6 academic search terms.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            refinedQuestion: { type: 'string' },
            suggestedMethodology: { type: 'string' },
            keySearchTerms: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['refinedQuestion', 'suggestedMethodology', 'keySearchTerms'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new HttpError(502, 'AI mentor returned an empty response.', 'AI_EMPTY_RESPONSE');
    }

    const parsed = JSON.parse(raw) as {
      refinedQuestion: string;
      suggestedMethodology: string;
      keySearchTerms: string[];
    };

    return {
      refinedQuestion: parsed.refinedQuestion,
      suggestedMethodology: parsed.suggestedMethodology,
      keySearchTerms: parsed.keySearchTerms,
      modelUsed: DEFAULT_MODEL,
    };
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    console.error('[AI] Gemini mentor call failed:', error);
    throw new HttpError(
      502,
      'Unable to complete the AI mentor request. Please verify server Gemini configuration and try again.',
      'AI_REQUEST_FAILED',
    );
  }
}
