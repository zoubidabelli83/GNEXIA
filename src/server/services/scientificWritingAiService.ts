import { DEFAULT_MODEL, getGeminiClient } from './aiService.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type {
  PhraseAlternativesInput,
  ScientificWritingReviseInput,
} from '../../validation/schemas.ts';
import type {
  PhraseAlternativesResponse,
  ScientificWritingAction,
  ScientificWritingAssistResponse,
  SupportedLocale,
} from '../../types/index.ts';

const ACTION_INSTRUCTIONS: Record<ScientificWritingAction, string> = {
  vocabulary:
    'Enhance academic vocabulary by replacing vague, informal, or repetitive words with precise scholarly terminology appropriate to the text without making prose needlessly ornate.',
  formal_tone:
    'Adjust register to a formal, objective academic tone: remove contractions, colloquialisms, emotive phrasing, and unsupported absolute claims while preserving the author’s meaning.',
  sentence_structure:
    'Improve sentence structure by balancing clause lengths, fixing awkward syntax or run-on sentences, clarifying subject-verb links, and strengthening academic readability.',
  grammar:
    'Correct grammar, punctuation, agreement, tense consistency, articles, and prepositions while keeping the author’s voice and technical meaning intact.',
  paraphrase:
    'Produce a clear academic paraphrase that restructures syntax and phrasing faithfully without altering facts, scope, or nuance.',
  conciseness:
    'Tighten the passage to remove redundancy, filler expressions, and wordy nominalizations while retaining all substantive scientific meaning.',
  clarity:
    'Maximize clarity and precision: disambiguate pronouns, unpack dense phrases, and make relationships between claims explicit.',
  coherence:
    'Strengthen logical coherence across sentences so ideas progress smoothly from context to claim, evidence, or implication.',
  cohesion:
    'Improve textual cohesion using restrained, natural academic signposting, lexical chains, and clear transitions between sentences.',
  critical_argumentation:
    'Strengthen critical argumentation by distinguishing observation from interpretation, framing claims carefully against potential counter-arguments, and avoiding overstatement.',
  hedging:
    'Apply calibrated academic hedging (e.g., tentative verbs, modal qualifiers, scope markers) so claims reflect appropriate epistemic caution without sounding overly timid.',
  report_findings:
    'Refine the text to report research findings objectively using appropriate past/present tense conventions and clear differentiation between data and interpretation.',
  discuss_results:
    'Frame the passage for a scholarly Discussion section: interpret meaning, connect conceptually to prior inquiry (without inventing citations), and weigh alternative explanations.',
  compare_studies:
    'Refine the wording for comparing previous studies—highlighting convergence, divergence, and methodological differences neutrally without fabricating references.',
  express_limitations:
    'Express study limitations candidly, constructively, and specifically without undermining the legitimate scope or value of the work.',
  write_implications:
    'Articulate practical, theoretical, or methodological implications grounded strictly in the text provided, avoiding inflated generalizations.',
  write_abstract:
    'Structure the provided information into a concise, self-contained academic abstract covering context/purpose, approach, key points or findings present in the input, and takeaway.',
  write_title:
    'Propose a precise, informative academic title reflecting the exact scope of the input text, and offer diverse strong title alternatives (e.g., declarative, descriptive, colon-structured).',
  write_keywords:
    'Suggest concise, discoverable academic keywords/key phrases grounded strictly in the input text, avoiding overly broad filler terms.',
};

const CATEGORY_CONTEXT_LABELS: Record<string, string> = {
  introducing_topic: 'introducing a research topic',
  establishing_context: 'establishing research context',
  identifying_problem: 'identifying a research problem',
  identifying_gap: 'identifying a research gap',
  stating_objectives: 'stating study objectives',
  describing_methodology: 'describing research methodology',
  reporting_results: 'reporting research findings',
  comparing_findings: 'comparing findings with prior studies',
  discussing_findings: 'discussing research findings',
  expressing_limitations: 'expressing study limitations',
  drawing_conclusions: 'drawing conclusions',
  suggesting_future_research: 'suggesting future research directions',
};

function getLanguageDirective(locale: SupportedLocale): string {
  if (locale === 'fr') {
    return 'Write revisedText, explanation, alternatives, and contextCaveat entirely in formal academic French.';
  }
  if (locale === 'ar') {
    return 'Write revisedText, explanation, alternatives, and contextCaveat entirely in Modern Standard Academic Arabic.';
  }
  return 'Write revisedText, explanation, alternatives, and contextCaveat entirely in clear formal academic English.';
}

function getDefaultCaveat(locale: SupportedLocale): string {
  if (locale === 'fr') {
    return 'Vérifiez l’adéquation stylistique selon les conventions de votre discipline, de votre revue cible et du plan de votre étude.';
  }
  if (locale === 'ar') {
    return 'يرجى التحقق من ملاءمة الصياغات لأعراف تخصصك العلمي والمجلة المستهدفة وتصميم دراستك قبل اعتمادها.';
  }
  return 'Verify phrasing against your discipline’s conventions, target journal guidelines, and specific study design; no single formulation suits every academic context.';
}

/**
 * Runs one of 19 scientific writing assistant actions via the stateless Interactions API.
 */
export async function analyzeScientificWriting(
  input: ScientificWritingReviseInput,
): Promise<ScientificWritingAssistResponse> {
  const ai = getGeminiClient();
  const actionRule = ACTION_INSTRUCTIONS[input.action];
  const languageDirective = getLanguageDirective(input.language);

  const systemInstruction = [
    'You are GNEXIA, an academic English and scientific communication mentor.',
    'Task:',
    actionRule,
    languageDirective,
    'Academic integrity rules (mandatory):',
    '- Never invent citations, author names, years, DOIs, statistics, p-values, sample sizes, or empirical findings that are not present in the user text.',
    '- If the user mentions a placeholder like [Author, Year] or [X], preserve the placeholder.',
    '- Never claim that any wording, structure, or phrase is universally appropriate across all disciplines, journals, or research designs.',
    '- Never claim the output is guaranteed plagiarism-free or publication-ready without human scholarly review.',
    '- Provide 3 to 4 distinct, useful alternative formulations that preserve the user’s factual meaning.',
    '- Explain key language improvements concisely and constructively.',
    '- Include a brief contextCaveat reminding the scholar what to check for their specific context.',
  ].join('\n');

  const promptParts = [
    `Selected action: ${input.action}`,
    input.discipline ? `Discipline: ${input.discipline}` : null,
    input.contextNote ? `Context / audience note: ${input.contextNote}` : null,
    '---',
    'Original text:',
    input.text,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_MODEL,
      system_instruction: systemInstruction,
      input: promptParts,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            revisedText: { type: 'string' },
            explanation: { type: 'string' },
            alternatives: {
              type: 'array',
              items: { type: 'string' },
            },
            contextCaveat: { type: 'string' },
          },
          required: ['revisedText', 'explanation', 'alternatives', 'contextCaveat'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new HttpError(
        502,
        'The writing assistant returned an empty response.',
        'AI_EMPTY_RESPONSE',
      );
    }

    const parsed = JSON.parse(raw) as {
      revisedText?: string;
      explanation?: string;
      alternatives?: string[];
      contextCaveat?: string;
    };

    const revisedText = parsed.revisedText?.trim() || input.text;
    const explanation = parsed.explanation?.trim() || '';
    const alternatives = Array.isArray(parsed.alternatives)
      ? parsed.alternatives.map((item) => String(item).trim()).filter(Boolean).slice(0, 6)
      : [];
    const contextCaveat = parsed.contextCaveat?.trim() || getDefaultCaveat(input.language);

    return {
      action: input.action,
      language: input.language,
      originalText: input.text,
      revisedText,
      explanation,
      alternatives,
      contextCaveat,
      modelUsed: DEFAULT_MODEL,
    };
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    console.error('[AI] Scientific writing assistant call failed:', error);
    throw new HttpError(
      502,
      'Unable to process the writing assistant request. Please try again.',
      'AI_REQUEST_FAILED',
    );
  }
}

/**
 * Generates 4–5 context-aware alternative formulations for an academic phrase template.
 */
export async function generatePhraseAlternatives(
  input: PhraseAlternativesInput,
): Promise<PhraseAlternativesResponse> {
  const ai = getGeminiClient();
  const categoryLabel = CATEGORY_CONTEXT_LABELS[input.category] ?? input.category.replace(/_/g, ' ');
  const languageDirective =
    input.language === 'fr'
      ? 'Write all alternatives and contextNote in formal academic French.'
      : input.language === 'ar'
        ? 'Write all alternatives and contextNote in Modern Standard Academic Arabic.'
        : 'Write all alternatives and contextNote in formal academic English.';

  const systemInstruction = [
    'You are GNEXIA, a scientific communication mentor helping scholars vary academic phrasing thoughtfully.',
    languageDirective,
    'Rules:',
    '- Generate 4 to 5 original, varied academic sentence templates serving the same rhetorical move.',
    '- Keep bracketed placeholders like [topic], [method], [finding], or [population] generic so the author supplies their own facts.',
    '- Never invent real citations, author names, statistics, or claim a template fits every discipline or study design.',
    '- Provide a concise contextNote describing nuance differences (e.g., stronger vs. more cautious framing, quantitative vs. qualitative fit).',
  ].join('\n');

  const prompt = [
    `Rhetorical move: ${categoryLabel}`,
    input.discipline ? `Discipline: ${input.discipline}` : null,
    `Starting template: ${input.phraseText}`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_MODEL,
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            alternatives: {
              type: 'array',
              items: { type: 'string' },
            },
            contextNote: { type: 'string' },
          },
          required: ['alternatives', 'contextNote'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new HttpError(
        502,
        'The assistant returned an empty alternatives response.',
        'AI_EMPTY_RESPONSE',
      );
    }

    const parsed = JSON.parse(raw) as {
      alternatives?: string[];
      contextNote?: string;
    };

    return {
      phraseKey: input.phraseKey,
      alternatives: Array.isArray(parsed.alternatives)
        ? parsed.alternatives.map((item) => String(item).trim()).filter(Boolean).slice(0, 6)
        : [],
      contextNote: parsed.contextNote?.trim() || getDefaultCaveat(input.language),
      modelUsed: DEFAULT_MODEL,
    };
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    console.error('[AI] Phrase alternatives call failed:', error);
    throw new HttpError(
      502,
      'Unable to generate alternative formulations. Please try again.',
      'AI_REQUEST_FAILED',
    );
  }
}
