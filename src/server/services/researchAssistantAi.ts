import { DEFAULT_MODEL, getGeminiClient } from './aiService.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type {
  AnalyzeResearchGapsInput,
  MethodologyAssistInput,
} from '../../validation/schemas.ts';
import type {
  EvidenceStrength,
  GapCategory,
  MethodologyAiSuggestions,
  ProposedGapDraft,
  ResearchGapItem,
  SupportedLocale,
} from '../../types/index.ts';

export interface ReferenceSummaryForAi {
  id: number;
  title: string;
  authors: string | null;
  year: number | null;
  journal: string | null;
  doi: string | null;
  abstract: string | null;
  notes: string | null;
}

const VALID_GAP_CATEGORIES = new Set<GapCategory>([
  'underexplored',
  'contradictory',
  'methodological',
  'geographic',
  'population',
  'theoretical',
  'emerging',
]);

const VALID_EVIDENCE_STRENGTHS = new Set<EvidenceStrength>([
  'limited',
  'emerging',
  'moderate',
  'strong',
]);

function languageInstruction(locale: SupportedLocale): string {
  if (locale === 'fr') return 'Respond entirely in clear academic French.';
  if (locale === 'ar') return 'Respond entirely in clear Modern Standard Arabic.';
  return 'Respond entirely in clear academic English.';
}

function formatReferencesBlock(references: ReferenceSummaryForAi[]): string {
  if (references.length === 0) {
    return 'NO VERIFIED REFERENCES PROVIDED BY THE USER. Do NOT invent or fabricate any citations, authors, publication years, journal names, or DOIs. State explicitly when evidence is unverified or exploratory.';
  }
  return references
    .map((r, idx) => {
      const parts = [
        `[Ref #${idx + 1}] Title: ${r.title}`,
        r.authors ? `Authors: ${r.authors}` : null,
        r.year ? `Year: ${r.year}` : null,
        r.journal ? `Venue: ${r.journal}` : null,
        r.doi ? `DOI: ${r.doi}` : null,
        r.abstract ? `Abstract snippet: ${r.abstract.slice(0, 450)}` : null,
        r.notes ? `User notes: ${r.notes.slice(0, 280)}` : null,
      ].filter(Boolean);
      return parts.join(' | ');
    })
    .join('\n');
}

async function runWithRetry<T>(operation: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt <= maxRetries) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (error instanceof HttpError) throw error;
      const msg = error instanceof Error ? error.message.toLowerCase() : '';
      const isTransient =
        msg.includes('timeout') ||
        msg.includes('econnreset') ||
        msg.includes('503') ||
        msg.includes('502') ||
        msg.includes('504') ||
        msg.includes('temporarily');
      if (!isTransient || attempt === maxRetries) break;
      await new Promise((resolve) => setTimeout(resolve, 400 * Math.pow(2, attempt)));
      attempt += 1;
    }
  }
  throw lastError;
}

function mapGeminiError(error: unknown, contextLabel: string): HttpError {
  if (error instanceof HttpError) return error;
  console.error(`[AI] ${contextLabel} failed:`, error);
  const rawMessage = error instanceof Error ? error.message : '';
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return new HttpError(
      502,
      'The configured Gemini API key could not be validated. Please check Settings > Secrets.',
      'AI_KEY_INVALID',
    );
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return new HttpError(
      429,
      'AI quota limit reached. Please wait a moment and try again.',
      'AI_RATE_LIMITED',
    );
  }
  return new HttpError(
    502,
    `Unable to complete ${contextLabel}. Please try again shortly.`,
    'AI_REQUEST_FAILED',
  );
}

/**
 * Generates exploratory research gap hypotheses grounded strictly in user-provided context
 * and saved PostgreSQL references. Never claims a gap is proven and never invents DOIs/papers.
 */
export async function analyzeResearchGaps(
  input: AnalyzeResearchGapsInput,
  references: ReferenceSummaryForAi[],
): Promise<{
  proposedGaps: ProposedGapDraft[];
  epistemicNote: string;
  modelUsed: string;
}> {
  const ai = getGeminiClient();
  const hasRefs = references.length > 0;

  const systemInstruction = [
    'You are GNEXIA, an English Scientific Research & Academic Mentor helping scholars inspect potential research gaps.',
    languageInstruction(input.locale),
    'EPISTEMIC INTEGRITY RULES (MANDATORY):',
    '1. NEVER claim that any research gap is proven, definitively established, or absent across the entire scientific literature.',
    '2. Frame every item explicitly as a potential gap, exploratory hypothesis, or candidate opportunity to verify through systematic database searching.',
    '3. Clearly separate verified evidence drawn directly from the supplied reference list versus unverified assumptions or exploratory suggestions.',
    '4. NEVER invent, guess, or fabricate paper titles, author names, publication years, journal names, or DOIs. In `relevantReferences`, ONLY name references explicitly supplied by the user below; if none apply or none were provided, state plainly that systematic literature verification is still required.',
    '5. When no references are provided, set `evidenceStrength` to "limited" or "emerging" (never "moderate" or "strong").',
    '6. Cover a diverse range of categories across the returned gaps where relevant: underexplored, contradictory, methodological, geographic, population, theoretical, emerging.',
  ].join('\n');

  const prompt = [
    `Discipline: ${input.discipline}`,
    `Research topic: ${input.topic}`,
    input.problemStatement ? `Problem statement: ${input.problemStatement}` : null,
    input.objectives ? `Objectives: ${input.objectives}` : null,
    input.researchQuestions ? `Research questions: ${input.researchQuestions}` : null,
    input.keywords ? `Keywords: ${input.keywords}` : null,
    input.geographicContext ? `Geographic context: ${input.geographicContext}` : null,
    input.targetPopulation ? `Target population: ${input.targetPopulation}` : null,
    input.timePeriod ? `Time period: ${input.timePeriod}` : null,
    input.existingNotes ? `Existing researcher notes: ${input.existingNotes}` : null,
    '',
    `Verified references supplied by the user (${references.length}):`,
    formatReferencesBlock(references),
    '',
    'Produce 5 to 7 structured candidate research gaps (covering underexplored topics, contradictory findings, methodological, geographic, population, theoretical, and/or emerging directions as applicable). Include a clear overarching `epistemicNote` reminding the researcher what is grounded in their supplied materials versus what requires external bibliographic verification.',
  ]
    .filter((line) => line !== null)
    .join('\n');

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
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
              epistemicNote: {
                type: 'string',
                description:
                  'Explicit note distinguishing user-supplied evidence from AI-generated hypotheses requiring literature verification.',
              },
              gaps: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    category: {
                      type: 'string',
                      enum: [
                        'underexplored',
                        'contradictory',
                        'methodological',
                        'geographic',
                        'population',
                        'theoretical',
                        'emerging',
                      ],
                    },
                    explanation: { type: 'string' },
                    supportingEvidence: {
                      type: 'string',
                      description:
                        'What in the supplied inputs/references suggests this candidate gap, clearly labeled as verified input vs inference.',
                    },
                    relevantReferences: {
                      type: 'string',
                      description:
                        'Only reference titles/DOIs from the supplied list, or a plain statement that no supplied references cover this point yet.',
                    },
                    researchOpportunity: { type: 'string' },
                    possibleResearchQuestion: { type: 'string' },
                    suggestedDirection: { type: 'string' },
                    evidenceStrength: {
                      type: 'string',
                      enum: ['limited', 'emerging', 'moderate', 'strong'],
                    },
                    evidenceBasis: {
                      type: 'string',
                      description:
                        'Short label explaining whether basis is user-supplied references, user notes only, or exploratory suggestion.',
                    },
                  },
                  required: [
                    'title',
                    'category',
                    'explanation',
                    'supportingEvidence',
                    'relevantReferences',
                    'researchOpportunity',
                    'possibleResearchQuestion',
                    'suggestedDirection',
                    'evidenceStrength',
                    'evidenceBasis',
                  ],
                },
              },
            },
            required: ['epistemicNote', 'gaps'],
          },
        },
      }),
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new HttpError(502, 'Gemini returned an empty gap analysis response.', 'AI_EMPTY_RESPONSE');
    }

    const parsed = JSON.parse(raw) as {
      epistemicNote?: string;
      gaps?: Array<Record<string, unknown>>;
    };

    const rawGaps = Array.isArray(parsed.gaps) ? parsed.gaps : [];
    if (rawGaps.length === 0) {
      throw new HttpError(502, 'Gemini returned no candidate gaps. Please add more topic detail.', 'AI_EMPTY_RESPONSE');
    }

    const proposedGaps: ProposedGapDraft[] = rawGaps.slice(0, 8).map((g) => {
      const cat = String(g['category'] ?? 'underexplored') as GapCategory;
      let strength = String(g['evidenceStrength'] ?? 'limited') as EvidenceStrength;
      if (!VALID_EVIDENCE_STRENGTHS.has(strength)) strength = 'limited';
      // Guardrail: never claim moderate/strong evidence when zero verified references were supplied
      if (!hasRefs && (strength === 'moderate' || strength === 'strong')) {
        strength = 'limited';
      }
      return {
        title: String(g['title'] ?? 'Potential research gap').slice(0, 260),
        category: VALID_GAP_CATEGORIES.has(cat) ? cat : 'underexplored',
        explanation: String(g['explanation'] ?? '').slice(0, 4000),
        supportingEvidence: String(g['supportingEvidence'] ?? '').slice(0, 3000),
        relevantReferences: String(
          g['relevantReferences'] ??
            (hasRefs
              ? 'No directly matching item identified among the selected references.'
              : 'No references were attached; systematic verification in Crossref/OpenAlex is required.'),
        ).slice(0, 2000),
        researchOpportunity: String(g['researchOpportunity'] ?? '').slice(0, 2500),
        possibleResearchQuestion: String(g['possibleResearchQuestion'] ?? '').slice(0, 1200),
        suggestedDirection: String(g['suggestedDirection'] ?? '').slice(0, 2500),
        evidenceStrength: strength,
        evidenceBasis: String(
          g['evidenceBasis'] ??
            (hasRefs
              ? 'Exploratory hypothesis informed by supplied references and notes'
              : 'Exploratory suggestion only (no verified references supplied)'),
        ).slice(0, 1000),
      };
    });

    const epistemicNote =
      typeof parsed.epistemicNote === 'string' && parsed.epistemicNote.trim().length > 0
        ? parsed.epistemicNote.trim().slice(0, 2000)
        : hasRefs
          ? 'These candidate research gaps are AI-assisted hypotheses informed by your topic and attached references. Confirm novelty through systematic searches in Crossref, OpenAlex, and domain databases before finalizing your study.'
          : 'No verified references were attached to this analysis. Every proposed gap below is an exploratory suggestion and hypothesis—not a proven gap in the scientific literature.';

    return {
      proposedGaps,
      epistemicNote,
      modelUsed: DEFAULT_MODEL,
    };
  } catch (error) {
    throw mapGeminiError(error, 'research gap analysis');
  }
}

/**
 * Generates candidate research questions tailored to a specific saved gap item.
 */
export async function generateGapResearchQuestions(
  gap: ResearchGapItem,
  references: ReferenceSummaryForAi[],
  locale: SupportedLocale,
): Promise<{
  questions: string[];
  caveat: string;
  modelUsed: string;
}> {
  const ai = getGeminiClient();

  const systemInstruction = [
    'You are GNEXIA, an English Scientific Research & Academic Mentor.',
    languageInstruction(locale),
    'Generate 4 to 6 crisp, answerable, non-leading academic research questions based strictly on the provided candidate research gap. Do not invent citations or claim the gap is already proven.',
  ].join('\n');

  const prompt = [
    `Gap title: ${gap.title}`,
    `Category: ${gap.category}`,
    `Explanation: ${gap.explanation}`,
    gap.researchOpportunity ? `Opportunity: ${gap.researchOpportunity}` : null,
    gap.suggestedDirection ? `Suggested direction: ${gap.suggestedDirection}` : null,
    gap.relevantReferences ? `Noted references: ${gap.relevantReferences}` : null,
    '',
    `Supplied library references (${references.length}):`,
    formatReferencesBlock(references),
    '',
    'Return 4 to 6 candidate research questions spanning descriptive, relational/comparative, or exploratory angles as appropriate, plus one brief caveat about verifying feasibility and novelty.',
  ]
    .filter((line) => line !== null)
    .join('\n');

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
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
              questions: {
                type: 'array',
                items: { type: 'string' },
              },
              caveat: { type: 'string' },
            },
            required: ['questions', 'caveat'],
          },
        },
      }),
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new HttpError(502, 'Gemini returned an empty response.', 'AI_EMPTY_RESPONSE');
    }

    const parsed = JSON.parse(raw) as { questions?: string[]; caveat?: string };
    const questions = Array.isArray(parsed.questions)
      ? parsed.questions.map((q) => String(q).trim()).filter(Boolean).slice(0, 8)
      : [];

    if (questions.length === 0) {
      throw new HttpError(502, 'No research questions were returned. Please try again.', 'AI_EMPTY_RESPONSE');
    }

    return {
      questions,
      caveat:
        typeof parsed.caveat === 'string' && parsed.caveat.trim()
          ? parsed.caveat.trim().slice(0, 800)
          : 'Candidate questions are exploratory prompts to refine with your supervisor and check against peer-reviewed literature.',
      modelUsed: DEFAULT_MODEL,
    };
  } catch (error) {
    throw mapGeminiError(error, 'research question generation');
  }
}

/**
 * Provides transparent methodological explanations and alignment suggestions without
 * fabricating citations or asserting unsupported justifications.
 */
export async function adviseMethodology(
  input: MethodologyAssistInput,
  references: ReferenceSummaryForAi[],
): Promise<{
  summaryRationale: string;
  suggestions: MethodologyAiSuggestions;
  modelUsed: string;
}> {
  const ai = getGeminiClient();

  const systemInstruction = [
    'You are GNEXIA, an English Scientific Research & Academic Mentor specializing in research methodology.',
    languageInstruction(input.locale),
    'METHODOLOGICAL RIGOR RULES (MANDATORY):',
    '1. Explain how the selected design, philosophy, approach, sampling, data collection, and data analysis relate to the stated research questions.',
    '2. Highlight potential mismatches, trade-offs, and practical alternatives without claiming a single methodology is universally "best" or proven.',
    '3. NEVER fabricate citations, textbook page numbers, statistical power outputs, sample-size formulas from thin air, or unsupported justifications.',
    '4. Whenever a methodological choice requires formal justification (e.g., power calculation parameters, validated scale citations, IRB/ethics thresholds), list it explicitly in `verificationCaveats`.',
    '5. Only mention references that actually appear in the user-supplied reference list below.',
  ].join('\n');

  const prompt = [
    input.discipline ? `Discipline: ${input.discipline}` : null,
    `Research questions:\n${input.researchQuestions}`,
    `Selected design: ${input.researchDesign}`,
    `Selected philosophy: ${input.researchPhilosophy}`,
    `Selected approach: ${input.researchApproach}`,
    input.targetPopulation ? `Target population: ${input.targetPopulation}` : null,
    input.sampleSize ? `Planned sample size: ${input.sampleSize}` : null,
    input.samplingMethod ? `Sampling method: ${input.samplingMethod}` : null,
    `Data collection methods: ${input.dataCollectionMethods.length > 0 ? input.dataCollectionMethods.join(', ') : 'none selected yet'}`,
    `Data analysis methods: ${input.dataAnalysisMethods.length > 0 ? input.dataAnalysisMethods.join(', ') : 'none selected yet'}`,
    input.variables ? `Variables / constructs: ${input.variables}` : null,
    input.instruments ? `Instruments / tools: ${input.instruments}` : null,
    '',
    `Supplied library references (${references.length}):`,
    formatReferencesBlock(references),
    '',
    'Provide a structured methodological review covering: concise summary rationale, design recommendation, philosophy explanation, approach explanation, sampling guidance, collection-and-analysis alignment, validity/reliability/ethics notes, 2 to 4 explicit verificationCaveats (items needing empirical/literature justification), and 2 to 3 suggestedAlternatives.',
  ]
    .filter((line) => line !== null)
    .join('\n');

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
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
              summaryRationale: { type: 'string' },
              designRecommendation: { type: 'string' },
              philosophyExplanation: { type: 'string' },
              approachExplanation: { type: 'string' },
              samplingGuidance: { type: 'string' },
              collectionAndAnalysisAlignment: { type: 'string' },
              rigorAndEthicsNotes: { type: 'string' },
              verificationCaveats: {
                type: 'array',
                items: { type: 'string' },
              },
              suggestedAlternatives: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    option: { type: 'string' },
                    rationale: { type: 'string' },
                  },
                  required: ['option', 'rationale'],
                },
              },
            },
            required: [
              'summaryRationale',
              'designRecommendation',
              'philosophyExplanation',
              'approachExplanation',
              'samplingGuidance',
              'collectionAndAnalysisAlignment',
              'rigorAndEthicsNotes',
              'verificationCaveats',
              'suggestedAlternatives',
            ],
          },
        },
      }),
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new HttpError(502, 'Gemini returned an empty methodology response.', 'AI_EMPTY_RESPONSE');
    }

    const parsed = JSON.parse(raw) as {
      summaryRationale?: string;
      designRecommendation?: string;
      philosophyExplanation?: string;
      approachExplanation?: string;
      samplingGuidance?: string;
      collectionAndAnalysisAlignment?: string;
      rigorAndEthicsNotes?: string;
      verificationCaveats?: string[];
      suggestedAlternatives?: Array<{ option: string; rationale: string }>;
    };

    const suggestions: MethodologyAiSuggestions = {
      designRecommendation: parsed.designRecommendation?.slice(0, 2000),
      philosophyExplanation: parsed.philosophyExplanation?.slice(0, 2000),
      approachExplanation: parsed.approachExplanation?.slice(0, 2000),
      samplingGuidance: parsed.samplingGuidance?.slice(0, 2000),
      collectionAndAnalysisAlignment: parsed.collectionAndAnalysisAlignment?.slice(0, 2000),
      rigorAndEthicsNotes: parsed.rigorAndEthicsNotes?.slice(0, 2500),
      verificationCaveats: Array.isArray(parsed.verificationCaveats)
        ? parsed.verificationCaveats.map((c) => String(c).slice(0, 600)).slice(0, 8)
        : [],
      suggestedAlternatives: Array.isArray(parsed.suggestedAlternatives)
        ? parsed.suggestedAlternatives.slice(0, 5).map((alt) => ({
            option: String(alt.option ?? '').slice(0, 200),
            rationale: String(alt.rationale ?? '').slice(0, 1000),
          }))
        : [],
    };

    return {
      summaryRationale: String(parsed.summaryRationale ?? '').slice(0, 4000),
      suggestions,
      modelUsed: DEFAULT_MODEL,
    };
  } catch (error) {
    throw mapGeminiError(error, 'methodology advisory');
  }
}

/**
 * Advisory-only AI screening suggestion for a single literature review record.
 * NEVER overrides or replaces the researcher's final authoritative decision.
 */
export async function suggestRecordScreening(input: {
  reviewTitle: string;
  researchQuestion: string;
  inclusionCriteria: string | null;
  exclusionCriteria: string | null;
  record: {
    title: string;
    authors: string | null;
    year: number | null;
    abstract: string | null;
    journal: string | null;
  };
  locale: SupportedLocale;
}): Promise<{
  suggestedDecision: 'include' | 'exclude' | 'maybe';
  rationale: string;
  modelUsed: string;
}> {
  const ai = getGeminiClient();

  const systemInstruction = [
    'You are GNEXIA, an academic mentor offering an advisory screening suggestion for a literature review record.',
    languageInstruction(input.locale),
    'RULES (MANDATORY):',
    '1. Your output is ONLY an advisory suggestion; the human researcher retains final authority.',
    '2. Base your suggestion strictly on the provided title, abstract, and explicit inclusion/exclusion criteria.',
    '3. If the abstract is missing or criteria match is uncertain/ambiguous, return "maybe".',
    '4. Never invent details about the paper that are not present in the provided metadata.',
  ].join('\n');

  const prompt = [
    `Review title: ${input.reviewTitle}`,
    `Review research question: ${input.researchQuestion}`,
    `Inclusion criteria: ${input.inclusionCriteria || 'Not explicitly specified'}`,
    `Exclusion criteria: ${input.exclusionCriteria || 'Not explicitly specified'}`,
    '',
    `Record title: ${input.record.title}`,
    input.record.authors ? `Authors: ${input.record.authors}` : null,
    input.record.year ? `Year: ${input.record.year}` : null,
    input.record.journal ? `Venue: ${input.record.journal}` : null,
    `Abstract: ${input.record.abstract || 'NO ABSTRACT AVAILABLE — evaluate cautiously.'}`,
    '',
    'Provide a single advisory suggestedDecision ("include", "exclude", or "maybe") and a concise rationale (2–4 sentences) referencing the stated criteria.',
  ]
    .filter((l) => l !== null)
    .join('\n');

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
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
              suggestedDecision: { type: 'string', enum: ['include', 'exclude', 'maybe'] },
              rationale: { type: 'string' },
            },
            required: ['suggestedDecision', 'rationale'],
          },
        },
      }),
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new HttpError(502, 'Gemini returned an empty screening suggestion.', 'AI_EMPTY_RESPONSE');
    }
    const parsed = JSON.parse(raw) as {
      suggestedDecision?: string;
      rationale?: string;
    };
    const dec = parsed.suggestedDecision;
    const suggestedDecision: 'include' | 'exclude' | 'maybe' =
      dec === 'include' || dec === 'exclude' || dec === 'maybe' ? dec : 'maybe';

    return {
      suggestedDecision,
      rationale: String(parsed.rationale ?? 'Review manually against your criteria.').slice(0, 1500),
      modelUsed: DEFAULT_MODEL,
    };
  } catch (error) {
    throw mapGeminiError(error, 'screening suggestion');
  }
}
