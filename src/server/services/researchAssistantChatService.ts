import { DEFAULT_MODEL, getGeminiClient } from './aiService.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import { db } from '../../db/index.ts';
import { aiUsageLogs } from '../../db/schema.ts';
import type { SupportedLocale } from '../../types/index.ts';

export interface ResearchChatContext {
  userId: number;
  language: SupportedLocale;
  discipline?: string | null;
  projectTitle?: string | null;
  projectTopic?: string | null;
  projectObjectives?: string | null;
  projectQuestions?: string | null;
  projectReferences: Array<{
    title: string;
    authors: string | null;
    year: number | null;
    doi: string | null;
  }>;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  userPrompt: string;
}

function languageDirective(locale: SupportedLocale): string {
  if (locale === 'fr') return 'Respond in clear academic French.';
  if (locale === 'ar') return 'Respond in Modern Standard Academic Arabic.';
  return 'Respond in clear academic English.';
}

async function logAiUsage(params: {
  userId: number;
  module: string;
  modelUsed: string;
  promptChars: number;
  responseChars: number;
  status: 'ok' | 'error';
}) {
  try {
    await db.insert(aiUsageLogs).values(params);
  } catch (err) {
    console.error('[AI] Failed to write usage log:', err);
  }
}

/**
 * Generates an academic research assistant response via stateless Gemini Interactions API.
 * Strictly forbids fabricating references, DOIs, or empirical findings.
 */
export async function generateResearchAssistantReply(
  ctx: ResearchChatContext,
): Promise<{ content: string; modelUsed: string }> {
  const ai = getGeminiClient();

  const refBlock =
    ctx.projectReferences.length > 0
      ? ctx.projectReferences
          .slice(0, 15)
          .map(
            (r, i) =>
              `${i + 1}. ${r.title}${r.authors ? ` — ${r.authors}` : ''}${r.year ? ` (${r.year})` : ''}${r.doi ? ` [DOI: ${r.doi}]` : ''}`,
          )
          .join('\n')
      : 'No saved references attached to this project context.';

  const systemInstruction = [
    'You are GNEXIA AI Research Assistant, an academic mentor supporting scholars across:',
    '- Explaining research concepts and academic terminology',
    '- Formulating research questions and suggesting research topics',
    '- Explaining methodologies and study designs',
    '- Summarizing supplied text and comparing findings',
    '- Organizing literature and planning literature reviews',
    '- Explaining citation styles (APA 7, MLA, Chicago, Harvard, IEEE, Vancouver)',
    '- Improving academic writing clarity, tone, and structure',
    '- Explaining publication requirements and peer-review expectations',
    languageDirective(ctx.language),
    '',
    'Strict academic integrity rules (mandatory):',
    '- NEVER fabricate or invent citations, references, author names, journal articles, statistics, or DOI identifiers.',
    '- Cite ONLY references explicitly listed in the Verified Project References section below or supplied directly by the user.',
    '- Explicitly distinguish established facts/definitions from exploratory suggestions or hypotheses.',
    '- Clearly state uncertainty or areas that require verification against primary literature or official journal guidelines.',
    '- Format replies cleanly with readable Markdown headings or bullets when helpful.',
  ].join('\n');

  const contextSection = [
    ctx.discipline ? `Discipline: ${ctx.discipline}` : null,
    ctx.projectTitle ? `Active Project: ${ctx.projectTitle}` : null,
    ctx.projectTopic ? `Project Topic: ${ctx.projectTopic}` : null,
    ctx.projectObjectives ? `Project Objectives: ${ctx.projectObjectives}` : null,
    ctx.projectQuestions ? `Project Research Questions: ${ctx.projectQuestions}` : null,
    '',
    'Verified Project References (use ONLY these if citing sources):',
    refBlock,
  ]
    .filter((v) => v !== null)
    .join('\n');

  const recentHistory = ctx.history
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n\n');

  const inputPayload = [
    contextSection,
    recentHistory ? `\nRecent conversation context:\n${recentHistory}` : '',
    `\nUser request:\n${ctx.userPrompt}`,
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_MODEL,
      system_instruction: systemInstruction,
      input: inputPayload,
      store: false,
    });

    const content = interaction.output_text?.trim();
    if (!content) {
      await logAiUsage({
        userId: ctx.userId,
        module: 'ai_assistant',
        modelUsed: DEFAULT_MODEL,
        promptChars: inputPayload.length,
        responseChars: 0,
        status: 'error',
      });
      throw new HttpError(502, 'AI assistant returned an empty response.', 'AI_EMPTY_RESPONSE');
    }

    await logAiUsage({
      userId: ctx.userId,
      module: 'ai_assistant',
      modelUsed: DEFAULT_MODEL,
      promptChars: inputPayload.length,
      responseChars: content.length,
      status: 'ok',
    });

    return { content, modelUsed: DEFAULT_MODEL };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('[AI Assistant] Gemini request failed:', error);
    await logAiUsage({
      userId: ctx.userId,
      module: 'ai_assistant',
      modelUsed: DEFAULT_MODEL,
      promptChars: inputPayload.length,
      responseChars: 0,
      status: 'error',
    });
    throw new HttpError(
      502,
      'Unable to reach the AI Research Assistant right now. Please try again shortly.',
      'AI_REQUEST_FAILED',
    );
  }
}
