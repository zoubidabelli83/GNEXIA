import { z } from 'zod';

export const supportedLocaleSchema = z.enum(['en', 'fr', 'ar']);

export const academicRoleSchema = z.enum([
  'undergraduate',
  'masters',
  'phd',
  'researcher',
  'supervisor',
  'institution',
]);

export const citationStyleSchema = z.enum([
  'apa',
  'ieee',
  'chicago',
  'vancouver',
  'mla',
  'harvard',
]);

export const profileVisibilitySchema = z.enum(['private', 'institution', 'public']);

export const researchLifecycleStageSchema = z.enum([
  'discover',
  'analyse',
  'write',
  'publish',
]);

export const projectStatusSchema = z.enum([
  'active',
  'draft',
  'under_review',
  'archived',
]);

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Please enter a valid http or https URL' },
  )
  .nullable()
  .optional();

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .refine((val) => /[A-Za-z]/.test(val) && /\d/.test(val), {
    message: 'Password must include at least one letter and one number',
  });

export const registerFormSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    email: z.string().trim().email('Please enter a valid email address').max(180),
    password: passwordSchema,
    confirmPassword: z.string(),
    academicRole: academicRoleSchema,
    researchDiscipline: z.string().trim().min(2, 'Research discipline is required').max(120),
    institutionName: z.string().trim().min(2, 'Institution name is required').max(180),
    preferredLocale: supportedLocaleSchema.default('en'),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: 'You must accept the Terms and Privacy Policy',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

/**
 * Server-side registration profile payload sent after Firebase Auth creates the account.
 * Note: Administrators cannot be self-assigned through this schema.
 */
export const completeRegistrationSchema = z.object({
  displayName: z.string().trim().min(2).max(120),
  academicRole: academicRoleSchema,
  researchDiscipline: z.string().trim().min(2).max(120),
  institutionName: z.string().trim().min(2).max(180),
  preferredLocale: supportedLocaleSchema.default('en'),
  acceptTerms: z.literal(true),
});

export const loginFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export const resetPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2, 'Full name is required').max(120).optional(),
  photoUrl: optionalHttpUrlSchema,
  academicRole: academicRoleSchema.optional(),
  institutionName: z.string().trim().max(180).nullable().optional(),
  department: z.string().trim().max(140).nullable().optional(),
  researchDiscipline: z.string().trim().max(120).nullable().optional(),
  researchInterests: z.string().trim().max(400).nullable().optional(),
  biography: z.string().trim().max(1500).nullable().optional(),
  preferredLocale: supportedLocaleSchema.optional(),
});

export const updateSettingsSchema = z.object({
  preferredLocale: supportedLocaleSchema.optional(),
  preferredAcademicLanguage: supportedLocaleSchema.optional(),
  timeZone: z.string().trim().min(1).max(80).optional(),
  defaultCitationStyle: citationStyleSchema.optional(),
  profileVisibility: profileVisibilitySchema.optional(),
  notifyProjectUpdates: z.boolean().optional(),
  notifyReviewComments: z.boolean().optional(),
  notifyWeeklyDigest: z.boolean().optional(),
  allowAiDataProcessing: z.boolean().optional(),
  shareAnalytics: z.boolean().optional(),
});

export const deleteAccountSchema = z.object({
  confirmation: z.literal('DELETE', {
    message: 'Type DELETE to confirm account deletion',
  }),
});

export const researchTypeSchema = z.enum([
  'quantitative',
  'qualitative',
  'mixed_methods',
  'experimental',
  'systematic_review',
  'scoping_review',
  'narrative_review',
  'meta_analysis',
  'other',
]);

export const taskPrioritySchema = z.enum(['low', 'medium', 'high']);
export const taskStatusSchema = z.enum(['todo', 'in_progress', 'completed']);
export const documentTypeSchema = z.enum(['outline', 'draft', 'review', 'submission', 'other']);

const optionalDateSchema = z
  .string()
  .trim()
  .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: 'Use YYYY-MM-DD format',
  })
  .nullable()
  .optional();

export const createProjectSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  discipline: z.string().trim().min(2, 'Discipline is required').max(120),
  specialization: z.string().trim().max(140).nullable().optional(),
  academicLevel: academicRoleSchema.default('researcher'),
  researchType: researchTypeSchema.default('other'),
  topic: z.string().trim().max(240).nullable().optional(),
  problemStatement: z.string().trim().max(2500).nullable().optional(),
  objectives: z.string().trim().max(2500).nullable().optional(),
  researchQuestion: z.string().trim().max(2500).nullable().optional(),
  hypotheses: z.string().trim().max(2500).nullable().optional(),
  researchGaps: z.string().trim().max(2500).nullable().optional(),
  methodology: z.string().trim().max(3000).nullable().optional(),
  keywords: z.string().trim().max(400).nullable().optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  supervisor: z.string().trim().max(140).nullable().optional(),
  institution: z.string().trim().max(180).nullable().optional(),
  startDate: optionalDateSchema,
  targetCompletionDate: optionalDateSchema,
  stage: researchLifecycleStageSchema.default('discover'),
  status: projectStatusSchema.default('active'),
  progressPercent: z.coerce.number().int().min(0).max(100).optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

export const createTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required').max(180),
  description: z.string().trim().max(1000).nullable().optional(),
  priority: taskPrioritySchema.default('medium'),
  status: taskStatusSchema.default('todo'),
  dueDate: optionalDateSchema,
});

export const updateTaskSchema = createTaskSchema.partial();

export const createReferenceSchema = z.object({
  title: z.string().trim().min(2, 'Reference title is required').max(400),
  authors: z.string().trim().max(500).nullable().optional(),
  year: z.coerce.number().int().min(1500).max(2100).nullable().optional(),
  venue: z.string().trim().max(240).nullable().optional(),
  doi: z.string().trim().max(180).nullable().optional(),
  url: optionalHttpUrlSchema,
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const createNoteSchema = z.object({
  title: z.string().trim().min(2, 'Note title is required').max(200),
  content: z.string().trim().min(1, 'Note content is required').max(10000),
});

export const updateNoteSchema = createNoteSchema.partial();

export const createDocumentSchema = z.object({
  title: z.string().trim().min(2, 'Document title is required').max(200),
  docType: documentTypeSchema.default('draft'),
  content: z.string().max(30000).default(''),
});

export const updateDocumentSchema = createDocumentSchema.partial();

export const createInquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(180),
  institution: z.string().trim().min(2, 'Institution name is required').max(180),
  role: academicRoleSchema,
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
});

export const mentorQuestionSchema = z.object({
  topic: z.string().trim().min(5, 'Please describe your research topic').max(600),
  discipline: z.string().trim().min(2).max(120),
  locale: supportedLocaleSchema.default('en'),
});

export const semanticScholarSearchSchema = z.object({
  q: z.string().trim().min(2, 'Enter at least 2 characters to search').max(300),
  limit: z.coerce.number().int().min(1).max(20).default(8),
  offset: z.coerce.number().int().min(0).max(1000).default(0),
  yearFrom: z.coerce.number().int().min(1900).max(2100).optional(),
});

export const createContactMessageSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(180),
  subject: z.string().trim().min(3, 'Please enter a subject').max(180),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
});

export const scholarlySourceSchema = z.enum(['crossref', 'openalex']);

export const literatureSearchFieldSchema = z.enum([
  'keywords',
  'title',
  'author',
  'doi',
  'journal',
  'year',
  'topic',
]);

export const literatureSortSchema = z.enum(['relevance', 'newest', 'oldest', 'citations']);

export const publicationTypeFilterSchema = z.enum([
  'all',
  'journal-article',
  'proceedings-article',
  'book-chapter',
  'book',
  'preprint',
  'dissertation',
]);

export const literatureSearchSchema = z.object({
  source: scholarlySourceSchema.default('crossref'),
  q: z.string().trim().max(300).default(''),
  searchField: literatureSearchFieldSchema.default('keywords'),
  yearFrom: z.coerce.number().int().min(1500).max(2100).optional(),
  yearTo: z.coerce.number().int().min(1500).max(2100).optional(),
  author: z.string().trim().max(160).optional(),
  journal: z.string().trim().max(200).optional(),
  discipline: z.string().trim().max(140).optional(),
  publicationType: publicationTypeFilterSchema.default('all'),
  openAccessOnly: z
    .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
    .transform((val) => val === true || val === 'true' || val === '1')
    .default(false),
  sort: literatureSortSchema.default('relevance'),
  page: z.coerce.number().int().min(1).max(50).default(1),
  pageSize: z.coerce.number().int().min(1).max(25).default(10),
});

export const resolveDoiSchema = z.object({
  doi: z.string().trim().min(5, 'Please enter a valid DOI').max(200),
});

export const saveLiteratureSchema = z.object({
  source: z.enum(['crossref', 'openalex', 'doi']).default('crossref'),
  title: z.string().trim().min(2, 'Article title is required').max(500),
  authors: z.string().trim().max(2000).nullable().optional(),
  year: z.coerce.number().int().min(1500).max(2100).nullable().optional(),
  publicationDate: z.string().trim().max(40).nullable().optional(),
  journal: z.string().trim().max(300).nullable().optional(),
  publisher: z.string().trim().max(300).nullable().optional(),
  volume: z.string().trim().max(60).nullable().optional(),
  issue: z.string().trim().max(60).nullable().optional(),
  pages: z.string().trim().max(80).nullable().optional(),
  doi: z.string().trim().max(200).nullable().optional(),
  url: optionalHttpUrlSchema,
  abstract: z.string().trim().max(12000).nullable().optional(),
  publicationType: z.string().trim().max(120).nullable().optional(),
  discipline: z.string().trim().max(200).nullable().optional(),
  isOpenAccess: z.boolean().nullable().optional(),
  openAccessStatus: z.string().trim().max(60).nullable().optional(),
  openAccessUrl: optionalHttpUrlSchema,
  citationCount: z.coerce.number().int().min(0).nullable().optional(),
  inReadingList: z.boolean().default(false),
  notes: z.string().trim().max(5000).nullable().optional(),
  projectId: z.coerce.number().int().positive().nullable().optional(),
});

export const updateLiteratureSchema = z.object({
  inReadingList: z.boolean().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  projectId: z.coerce.number().int().positive().nullable().optional(),
});

export const addLibraryToProjectSchema = z.object({
  projectId: z.coerce.number().int().positive(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const referenceTypeSchema = z.enum([
  'journal_article',
  'book',
  'book_chapter',
  'conference_paper',
  'thesis',
  'dissertation',
  'report',
  'website',
  'preprint',
  'other',
]);

export const createManagedReferenceSchema = z.object({
  source: z.enum(['crossref', 'openalex', 'doi', 'manual']).default('manual'),
  referenceType: referenceTypeSchema.default('journal_article'),
  title: z.string().trim().min(2, 'Reference title is required').max(500),
  authors: z.string().trim().max(2000).nullable().optional(),
  year: z.coerce.number().int().min(1500).max(2100).nullable().optional(),
  publicationDate: z.string().trim().max(40).nullable().optional(),
  journal: z.string().trim().max(300).nullable().optional(),
  publisher: z.string().trim().max(300).nullable().optional(),
  volume: z.string().trim().max(60).nullable().optional(),
  issue: z.string().trim().max(60).nullable().optional(),
  pages: z.string().trim().max(80).nullable().optional(),
  edition: z.string().trim().max(80).nullable().optional(),
  isbn: z.string().trim().max(40).nullable().optional(),
  accessDate: optionalDateSchema,
  doi: z.string().trim().max(200).nullable().optional(),
  url: optionalHttpUrlSchema,
  abstract: z.string().trim().max(12000).nullable().optional(),
  discipline: z.string().trim().max(200).nullable().optional(),
  isOpenAccess: z.boolean().nullable().optional(),
  openAccessStatus: z.string().trim().max(60).nullable().optional(),
  openAccessUrl: optionalHttpUrlSchema,
  inReadingList: z.boolean().default(false),
  isRead: z.boolean().default(false),
  isImportant: z.boolean().default(false),
  notes: z.string().trim().max(5000).nullable().optional(),
  projectId: z.coerce.number().int().positive().nullable().optional(),
  collectionIds: z.array(z.coerce.number().int().positive()).max(50).optional(),
  tagIds: z.array(z.coerce.number().int().positive()).max(50).optional(),
});

export const updateManagedReferenceSchema = createManagedReferenceSchema.partial();

export const importDoiReferenceSchema = z.object({
  doi: z.string().trim().min(5, 'Please enter a valid DOI').max(200),
  projectId: z.coerce.number().int().positive().nullable().optional(),
  collectionIds: z.array(z.coerce.number().int().positive()).max(50).optional(),
});

export const createCollectionSchema = z.object({
  name: z.string().trim().min(1, 'Collection name is required').max(120),
  description: z.string().trim().max(400).nullable().optional(),
});

export const updateCollectionSchema = createCollectionSchema.partial();

export const createTagSchema = z.object({
  name: z.string().trim().min(1, 'Tag name is required').max(60),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type CompleteRegistrationInput = z.infer<typeof completeRegistrationSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type CreateReferenceInput = z.infer<typeof createReferenceSchema>;
export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
export type CreateInquiryInput = z.infer<typeof createInquirySchema>;
export type MentorQuestionInput = z.infer<typeof mentorQuestionSchema>;
export type SemanticScholarSearchInput = z.infer<typeof semanticScholarSearchSchema>;
export type CreateContactMessageInput = z.infer<typeof createContactMessageSchema>;
export type LiteratureSearchInput = z.infer<typeof literatureSearchSchema>;
export type SaveLiteratureInput = z.infer<typeof saveLiteratureSchema>;
export type UpdateLiteratureInput = z.infer<typeof updateLiteratureSchema>;
export type AddLibraryToProjectInput = z.infer<typeof addLibraryToProjectSchema>;
export type CreateManagedReferenceInput = z.infer<typeof createManagedReferenceSchema>;
export type UpdateManagedReferenceInput = z.infer<typeof updateManagedReferenceSchema>;
export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
export type CreateTagInput = z.infer<typeof createTagSchema>;

/* ==================== Research Gap Finder Schemas ==================== */

export const gapCategorySchema = z.enum([
  'underexplored',
  'contradictory',
  'methodological',
  'geographic',
  'population',
  'theoretical',
  'emerging',
]);

export const evidenceStrengthSchema = z.enum(['limited', 'emerging', 'moderate', 'strong']);

export const analyzeResearchGapsSchema = z.object({
  projectId: z.coerce.number().int().positive().nullable().optional(),
  discipline: z.string().trim().min(2, 'Discipline is required').max(140),
  topic: z.string().trim().min(3, 'Research topic is required').max(300),
  problemStatement: z.string().trim().max(3000).nullable().optional(),
  objectives: z.string().trim().max(3000).nullable().optional(),
  researchQuestions: z.string().trim().max(3000).nullable().optional(),
  keywords: z.string().trim().max(500).nullable().optional(),
  geographicContext: z.string().trim().max(240).nullable().optional(),
  targetPopulation: z.string().trim().max(240).nullable().optional(),
  timePeriod: z.string().trim().max(120).nullable().optional(),
  existingNotes: z.string().trim().max(6000).nullable().optional(),
  referenceIds: z.array(z.coerce.number().int().positive()).max(30).default([]),
  locale: supportedLocaleSchema.default('en'),
});

export const createGapItemSchema = z.object({
  analysisId: z.coerce.number().int().positive().nullable().optional(),
  projectId: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3, 'Gap title is required').max(260),
  category: gapCategorySchema.default('underexplored'),
  explanation: z.string().trim().min(5, 'Explanation is required').max(4000),
  supportingEvidence: z.string().trim().max(3000).nullable().optional(),
  relevantReferences: z.string().trim().max(2000).nullable().optional(),
  researchOpportunity: z.string().trim().max(2500).nullable().optional(),
  possibleResearchQuestion: z.string().trim().max(1200).nullable().optional(),
  suggestedDirection: z.string().trim().max(2500).nullable().optional(),
  evidenceStrength: evidenceStrengthSchema.default('limited'),
  evidenceBasis: z.string().trim().max(1000).nullable().optional(),
  isAiGenerated: z.boolean().default(false),
  generatedQuestions: z.array(z.string().trim().max(600)).max(20).optional(),
});

export const updateGapItemSchema = createGapItemSchema.partial();

export const generateGapQuestionsSchema = z.object({
  locale: supportedLocaleSchema.default('en'),
});

export const attachToProjectSchema = z.object({
  projectId: z.coerce.number().int().positive(),
});

/* ==================== Research Methodology Schemas ==================== */

export const researchDesignSchema = z.enum([
  'quantitative',
  'qualitative',
  'mixed_methods',
  'experimental',
  'descriptive',
  'correlational',
  'case_study',
]);

export const researchPhilosophySchema = z.enum(['positivism', 'interpretivism', 'pragmatism']);

export const researchApproachSchema = z.enum(['deductive', 'inductive', 'abductive']);

export const dataCollectionMethodSchema = z.enum([
  'questionnaire',
  'interview',
  'observation',
  'experiment',
  'document_analysis',
]);

export const dataAnalysisMethodSchema = z.enum([
  'statistical',
  'thematic',
  'content',
  'comparative',
  'mixed',
]);

const methodologyAiSuggestionsSchema = z
  .object({
    designRecommendation: z.string().max(2000).optional(),
    philosophyExplanation: z.string().max(2000).optional(),
    approachExplanation: z.string().max(2000).optional(),
    samplingGuidance: z.string().max(2000).optional(),
    collectionAndAnalysisAlignment: z.string().max(2000).optional(),
    rigorAndEthicsNotes: z.string().max(2500).optional(),
    verificationCaveats: z.array(z.string().max(600)).max(12).optional(),
    suggestedAlternatives: z
      .array(
        z.object({
          option: z.string().max(200),
          rationale: z.string().max(1000),
        }),
      )
      .max(8)
      .optional(),
  })
  .nullable()
  .optional();

export const createMethodologyPlanSchema = z.object({
  projectId: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3, 'Methodology plan title is required').max(220),
  discipline: z.string().trim().max(140).nullable().optional(),
  researchQuestions: z.string().trim().max(4000).nullable().optional(),
  researchDesign: researchDesignSchema.default('quantitative'),
  researchPhilosophy: researchPhilosophySchema.default('pragmatism'),
  researchApproach: researchApproachSchema.default('deductive'),
  targetPopulation: z.string().trim().max(1200).nullable().optional(),
  sampleSize: z.string().trim().max(200).nullable().optional(),
  samplingMethod: z.string().trim().max(400).nullable().optional(),
  inclusionCriteria: z.string().trim().max(2500).nullable().optional(),
  exclusionCriteria: z.string().trim().max(2500).nullable().optional(),
  dataCollectionMethods: z.array(dataCollectionMethodSchema).max(5).default([]),
  dataAnalysisMethods: z.array(dataAnalysisMethodSchema).max(5).default([]),
  variables: z.string().trim().max(3000).nullable().optional(),
  instruments: z.string().trim().max(3000).nullable().optional(),
  validity: z.string().trim().max(3000).nullable().optional(),
  reliability: z.string().trim().max(3000).nullable().optional(),
  ethics: z.string().trim().max(3000).nullable().optional(),
  limitations: z.string().trim().max(3000).nullable().optional(),
  referenceIds: z.array(z.coerce.number().int().positive()).max(30).default([]),
  aiRationale: z.string().trim().max(4000).nullable().optional(),
  aiSuggestions: methodologyAiSuggestionsSchema,
  modelUsed: z.string().trim().max(80).nullable().optional(),
});

export const updateMethodologyPlanSchema = createMethodologyPlanSchema.partial();

export const methodologyAssistSchema = z.object({
  discipline: z.string().trim().max(140).nullable().optional(),
  researchQuestions: z
    .string()
    .trim()
    .min(5, 'Enter at least one research question so guidance can be tailored.')
    .max(4000),
  researchDesign: researchDesignSchema.default('quantitative'),
  researchPhilosophy: researchPhilosophySchema.default('pragmatism'),
  researchApproach: researchApproachSchema.default('deductive'),
  targetPopulation: z.string().trim().max(1200).nullable().optional(),
  sampleSize: z.string().trim().max(200).nullable().optional(),
  samplingMethod: z.string().trim().max(400).nullable().optional(),
  dataCollectionMethods: z.array(dataCollectionMethodSchema).max(5).default([]),
  dataAnalysisMethods: z.array(dataAnalysisMethodSchema).max(5).default([]),
  variables: z.string().trim().max(2000).nullable().optional(),
  instruments: z.string().trim().max(2000).nullable().optional(),
  referenceIds: z.array(z.coerce.number().int().positive()).max(20).default([]),
  locale: supportedLocaleSchema.default('en'),
});

export type AnalyzeResearchGapsInput = z.infer<typeof analyzeResearchGapsSchema>;
export type CreateGapItemInput = z.infer<typeof createGapItemSchema>;
export type UpdateGapItemInput = z.infer<typeof updateGapItemSchema>;
export type CreateMethodologyPlanInput = z.infer<typeof createMethodologyPlanSchema>;
export type UpdateMethodologyPlanInput = z.infer<typeof updateMethodologyPlanSchema>;
export type MethodologyAssistInput = z.infer<typeof methodologyAssistSchema>;

/* ==================== Literature Review Workspace Schemas ==================== */

export const literatureReviewTypeSchema = z.enum(['narrative', 'systematic', 'scoping']);

export const reviewStatusSchema = z.enum([
  'planning',
  'searching',
  'screening',
  'extracting',
  'synthesizing',
  'completed',
]);

export const screeningStageSchema = z.enum([
  'retrieved',
  'duplicate',
  'title',
  'abstract',
  'full_text',
  'included',
  'excluded',
]);

export const screeningDecisionSchema = z.enum(['pending', 'include', 'exclude', 'maybe']);

export const synthesisCategorySchema = z.enum([
  'theme',
  'subtheme',
  'similarity',
  'difference',
  'contradiction',
  'limitation',
  'trend',
]);

export const customExtractionFieldSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-zA-Z0-9_]+$/, 'Field key must be alphanumeric or underscore'),
  label: z.string().trim().min(1).max(100),
  type: z.enum(['text', 'textarea']).optional().default('text'),
});

export const searchQueryClauseSchema = z.object({
  operator: z.enum(['AND', 'OR', 'NOT']).default('AND'),
  field: z
    .enum(['ALL', 'TITLE', 'ABSTRACT', 'AUTHOR', 'KEYWORD', 'JOURNAL', 'DOI', 'YEAR'])
    .default('ALL'),
  term: z.string().trim().max(240),
  exactPhrase: z.boolean().default(false),
  openParen: z.boolean().default(false),
  closeParen: z.boolean().default(false),
});

export const createLiteratureReviewSchema = z.object({
  projectId: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3, 'Review title is required').max(240),
  researchQuestion: z.string().trim().min(5, 'Research question is required').max(2500),
  reviewType: literatureReviewTypeSchema.default('systematic'),
  status: reviewStatusSchema.default('planning'),
  discipline: z.string().trim().min(2, 'Discipline is required').max(140),
  scope: z.string().trim().max(2500).nullable().optional(),
  dateRangeStart: z.string().trim().max(30).nullable().optional(),
  dateRangeEnd: z.string().trim().max(30).nullable().optional(),
  databases: z.array(z.string().trim().min(1).max(80)).max(25).default([]),
  keywords: z.string().trim().max(1000).nullable().optional(),
  searchStrategy: z.string().trim().max(5000).nullable().optional(),
  inclusionCriteria: z.string().trim().max(4000).nullable().optional(),
  exclusionCriteria: z.string().trim().max(4000).nullable().optional(),
  customExtractionFields: z.array(customExtractionFieldSchema).max(25).default([]),
});

export const updateLiteratureReviewSchema = createLiteratureReviewSchema.partial();

export const createReviewSearchLogSchema = z.object({
  databaseName: z.string().trim().min(1, 'Database name is required').max(120),
  queryString: z.string().trim().min(1, 'Search query string is required').max(4000),
  clauses: z.array(searchQueryClauseSchema).max(30).default([]),
  searchDate: z.string().trim().min(4).max(30),
  recordsFound: z.coerce.number().int().min(0).max(10000000).default(0),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const createReviewRecordSchema = z.object({
  referenceId: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(2, 'Record title is required').max(500),
  authors: z.string().trim().max(2000).nullable().optional(),
  year: z.coerce.number().int().min(1500).max(2100).nullable().optional(),
  journal: z.string().trim().max(300).nullable().optional(),
  doi: z.string().trim().max(200).nullable().optional(),
  abstract: z.string().trim().max(12000).nullable().optional(),
  url: optionalHttpUrlSchema,
  sourceDatabase: z.string().trim().min(1).max(100).default('manual'),
});

export const importReferencesIntoReviewSchema = z.object({
  referenceIds: z.array(z.coerce.number().int().positive()).min(1).max(100),
});

export const updateReviewScreeningSchema = z.object({
  isDuplicate: z.boolean().optional(),
  duplicateOfId: z.coerce.number().int().positive().nullable().optional(),
  titleDecision: screeningDecisionSchema.optional(),
  titleReason: z.string().trim().max(1000).nullable().optional(),
  abstractDecision: screeningDecisionSchema.optional(),
  abstractReason: z.string().trim().max(1000).nullable().optional(),
  fullTextDecision: screeningDecisionSchema.optional(),
  fullTextReason: z.string().trim().max(1000).nullable().optional(),
});

export const upsertReviewExtractionSchema = z.object({
  author: z.string().trim().max(1000).nullable().optional(),
  year: z.string().trim().max(40).nullable().optional(),
  country: z.string().trim().max(200).nullable().optional(),
  studyDesign: z.string().trim().max(400).nullable().optional(),
  objectives: z.string().trim().max(4000).nullable().optional(),
  sample: z.string().trim().max(1000).nullable().optional(),
  population: z.string().trim().max(1000).nullable().optional(),
  methods: z.string().trim().max(4000).nullable().optional(),
  variables: z.string().trim().max(3000).nullable().optional(),
  findings: z.string().trim().max(6000).nullable().optional(),
  limitations: z.string().trim().max(4000).nullable().optional(),
  conclusions: z.string().trim().max(4000).nullable().optional(),
  customFields: z.record(z.string(), z.string().max(4000)).default({}),
});

export const createSynthesisItemSchema = z.object({
  category: synthesisCategorySchema.default('theme'),
  parentId: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(2, 'Title is required').max(260),
  description: z.string().trim().max(5000).nullable().optional(),
  linkedRecordIds: z.array(z.coerce.number().int().positive()).max(100).default([]),
});

export const updateSynthesisItemSchema = createSynthesisItemSchema.partial();

export const sendReviewSummaryToDocSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  markdown: z.string().trim().min(10).max(30000),
});

export type CreateLiteratureReviewInput = z.infer<typeof createLiteratureReviewSchema>;
export type UpdateLiteratureReviewInput = z.infer<typeof updateLiteratureReviewSchema>;
export type CreateReviewSearchLogInput = z.infer<typeof createReviewSearchLogSchema>;
export type CreateReviewRecordInput = z.infer<typeof createReviewRecordSchema>;
export type UpdateReviewScreeningInput = z.infer<typeof updateReviewScreeningSchema>;
export type UpsertReviewExtractionInput = z.infer<typeof upsertReviewExtractionSchema>;
export type CreateSynthesisItemInput = z.infer<typeof createSynthesisItemSchema>;
export type UpdateSynthesisItemInput = z.infer<typeof updateSynthesisItemSchema>;

/* ==================== Academic Writing Studio Schemas ==================== */

export const academicDocumentTypeSchema = z.enum([
  'research_proposal',
  'thesis',
  'dissertation',
  'research_article',
  'literature_review',
  'systematic_review',
  'scoping_review',
  'research_report',
  'conference_paper',
  'abstract',
  'introduction',
  'methodology',
  'results',
  'discussion',
  'conclusion',
]);

export const writingDocumentStatusSchema = z.enum(['draft', 'in_review', 'final', 'archived']);

export const writingAiActionSchema = z.enum([
  'improve_style',
  'rewrite',
  'simplify',
  'expand',
  'shorten',
  'improve_coherence',
  'improve_cohesion',
  'correct_grammar',
  'suggest_headings',
  'generate_outline',
  'summarize',
  'identify_repetition',
  'improve_clarity',
  'translate',
]);

export const createWritingDocumentSchema = z.object({
  title: z.string().trim().min(1, 'Document title is required').max(240),
  docType: academicDocumentTypeSchema.default('research_article'),
  status: writingDocumentStatusSchema.default('draft'),
  projectId: z.coerce.number().int().positive().nullable().optional(),
  reviewId: z.coerce.number().int().positive().nullable().optional(),
  contentHtml: z.string().max(400000).default(''),
  citationStyle: citationStyleSchema.default('apa'),
  language: supportedLocaleSchema.default('en'),
});

export const updateWritingDocumentSchema = z.object({
  title: z.string().trim().min(1, 'Document title is required').max(240).optional(),
  docType: academicDocumentTypeSchema.optional(),
  status: writingDocumentStatusSchema.optional(),
  projectId: z.coerce.number().int().positive().nullable().optional(),
  reviewId: z.coerce.number().int().positive().nullable().optional(),
  contentHtml: z.string().max(400000).optional(),
  citationStyle: citationStyleSchema.optional(),
  language: supportedLocaleSchema.optional(),
  isArchived: z.boolean().optional(),
  isAutosave: z.boolean().optional(),
  saveVersion: z.boolean().optional(),
  versionLabel: z.string().trim().max(120).optional(),
});

export const createVersionSnapshotSchema = z.object({
  label: z.string().trim().min(1).max(120).default('Manual snapshot'),
});

export const writingAiAssistSchema = z.object({
  action: writingAiActionSchema,
  text: z.string().trim().min(3, 'Select or enter at least a few words of text.').max(20000),
  docType: academicDocumentTypeSchema.optional(),
  documentTitle: z.string().trim().max(240).optional(),
  sourceLanguage: supportedLocaleSchema.default('en'),
  targetLanguage: supportedLocaleSchema.default('en'),
  additionalInstructions: z.string().trim().max(600).optional(),
});

export type CreateWritingDocumentInput = z.infer<typeof createWritingDocumentSchema>;
export type UpdateWritingDocumentInput = z.infer<typeof updateWritingDocumentSchema>;
export type WritingAiAssistInput = z.infer<typeof writingAiAssistSchema>;

/* ==================== Scientific Writing Assistant Schemas ==================== */

export const scientificWritingActionSchema = z.enum([
  'vocabulary',
  'formal_tone',
  'sentence_structure',
  'grammar',
  'paraphrase',
  'conciseness',
  'clarity',
  'coherence',
  'cohesion',
  'critical_argumentation',
  'hedging',
  'report_findings',
  'discuss_results',
  'compare_studies',
  'express_limitations',
  'write_implications',
  'write_abstract',
  'write_title',
  'write_keywords',
]);

export const phraseCategorySchema = z.enum([
  'introducing_topic',
  'establishing_context',
  'identifying_problem',
  'identifying_gap',
  'stating_objectives',
  'describing_methodology',
  'reporting_results',
  'comparing_findings',
  'discussing_findings',
  'expressing_limitations',
  'drawing_conclusions',
  'suggesting_future_research',
]);

export const scientificWritingReviseSchema = z.object({
  action: scientificWritingActionSchema,
  text: z.string().trim().min(5, 'Enter at least 5 characters of text.').max(15000),
  language: supportedLocaleSchema.default('en'),
  discipline: z.string().trim().max(140).optional(),
  contextNote: z.string().trim().max(500).optional(),
});

export const phraseAlternativesSchema = z.object({
  phraseKey: z.string().trim().min(2).max(60),
  phraseText: z.string().trim().min(5).max(500),
  category: phraseCategorySchema,
  language: supportedLocaleSchema.default('en'),
  discipline: z.string().trim().max(140).optional(),
});

export const saveFavoritePhraseSchema = z.object({
  phraseKey: z.string().trim().min(2).max(60),
  category: phraseCategorySchema,
  customNote: z.string().trim().max(400).nullable().optional(),
});

export const createWritingRevisionSchema = z.object({
  documentId: z.coerce.number().int().positive().nullable().optional(),
  projectId: z.coerce.number().int().positive().nullable().optional(),
  action: scientificWritingActionSchema,
  language: supportedLocaleSchema.default('en'),
  originalText: z.string().trim().min(1).max(15000),
  revisedText: z.string().trim().min(1).max(20000),
  explanation: z.string().trim().min(1).max(6000),
  alternatives: z.array(z.string().trim().max(2000)).max(10).default([]),
  contextNote: z.string().trim().max(1000).nullable().optional(),
  modelUsed: z.string().trim().max(80).nullable().optional(),
});

export const updateWritingRevisionSchema = z.object({
  revisedText: z.string().trim().min(1).max(20000).optional(),
  explanation: z.string().trim().min(1).max(6000).optional(),
  contextNote: z.string().trim().max(1000).nullable().optional(),
  documentId: z.coerce.number().int().positive().nullable().optional(),
  projectId: z.coerce.number().int().positive().nullable().optional(),
});

export const sendRevisionToStudioSchema = z.object({
  targetDocumentId: z.coerce.number().int().positive().nullable().optional(),
  newDocumentTitle: z.string().trim().min(2).max(200).optional(),
  mode: z.enum(['append', 'create']).default('append'),
});

export type ScientificWritingReviseInput = z.infer<typeof scientificWritingReviseSchema>;
export type PhraseAlternativesInput = z.infer<typeof phraseAlternativesSchema>;
export type CreateWritingRevisionInput = z.infer<typeof createWritingRevisionSchema>;
export type UpdateWritingRevisionInput = z.infer<typeof updateWritingRevisionSchema>;

/* ==================== Journal Finder & Manuscript Checker Schemas ==================== */

export const journalVerificationStatusSchema = z.enum([
  'verified_openalex',
  'user_verified',
  'needs_review',
]);

export const publicationModelSchema = z.enum([
  'gold_oa',
  'diamond_oa',
  'hybrid',
  'subscription',
  'unknown',
]);

export const journalSearchSchema = z.object({
  query: z.string().trim().max(240).optional(),
  title: z.string().trim().max(200).optional(),
  discipline: z.string().trim().max(140).optional(),
  subjectArea: z.string().trim().max(140).optional(),
  keywords: z.string().trim().max(240).optional(),
  publisher: z.string().trim().max(160).optional(),
  openAccess: z.enum(['all', 'oa', 'non_oa']).default('all'),
  publicationModel: z
    .enum(['all', 'gold_oa', 'diamond_oa', 'hybrid', 'subscription'])
    .default('all'),
  indexing: z.enum(['all', 'doaj']).default('all'),
  country: z.string().trim().max(4).optional(),
  authorRequirements: z.string().trim().max(200).optional(),
  perPage: z.coerce.number().int().min(1).max(25).default(15),
});

export const journalMatchSchema = z.object({
  manuscriptTitle: z.string().trim().min(5, 'Enter your manuscript title.').max(320),
  abstract: z.string().trim().min(20, 'Enter at least a short abstract or summary.').max(6000),
  keywords: z.string().trim().max(500).optional(),
  discipline: z.string().trim().min(2, 'Enter a discipline.').max(140),
  articleType: z.string().trim().min(2).max(120).default('Research Article'),
  openAccessPreference: z.enum(['all', 'oa', 'non_oa']).default('all'),
  locale: supportedLocaleSchema.default('en'),
});

export const createSavedJournalSchema = z.object({
  projectId: z.coerce.number().int().positive().nullable().optional(),
  documentId: z.coerce.number().int().positive().nullable().optional(),
  openalexSourceId: z.string().trim().max(160).nullable().optional(),
  title: z.string().trim().min(2, 'Journal title is required.').max(300),
  publisher: z.string().trim().max(240).nullable().optional(),
  issn: z.string().trim().max(60).nullable().optional(),
  countryCode: z.string().trim().max(8).nullable().optional(),
  websiteUrl: optionalHttpUrlSchema,
  authorGuidelinesUrl: optionalHttpUrlSchema,
  submissionUrl: optionalHttpUrlSchema,
  subjectAreas: z.array(z.string().trim().max(120)).max(20).default([]),
  openAccessPolicy: z.string().trim().max(160).nullable().optional(),
  isOpenAccess: z.boolean().nullable().optional(),
  isInDoaj: z.boolean().nullable().optional(),
  publicationModel: publicationModelSchema.default('unknown'),
  indexingInfo: z.string().trim().max(1000).nullable().optional(),
  apcUsd: z.coerce.number().int().min(0).max(50000).nullable().optional(),
  apcSource: z.enum(['openalex', 'official_website']).nullable().optional(),
  authorRequirements: z.string().trim().max(2000).nullable().optional(),
  matchRationale: z.string().trim().max(2000).nullable().optional(),
  verificationStatus: journalVerificationStatusSchema.default('needs_review'),
  lastVerifiedAt: z.string().trim().max(40).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const updateSavedJournalSchema = createSavedJournalSchema.partial();

export const manuscriptCheckFormatSchema = z.enum([
  'docx',
  'pdf',
  'latex',
  'markdown',
  'plain_text',
]);

export const runManuscriptCheckSchema = z.object({
  sourceKind: z.enum(['writing_studio', 'my_documents', 'manual']).default('writing_studio'),
  writingDocumentId: z.coerce.number().int().positive().nullable().optional(),
  projectDocumentId: z.coerce.number().int().positive().nullable().optional(),
  projectId: z.coerce.number().int().positive().nullable().optional(),
  savedJournalId: z.coerce.number().int().positive().nullable().optional(),
  publisher: z.string().trim().max(200).nullable().optional(),
  journalName: z.string().trim().max(240).nullable().optional(),
  manuscriptType: z.string().trim().min(2).max(120).default('research_article'),
  citationStyle: citationStyleSchema.default('apa'),
  documentFormat: manuscriptCheckFormatSchema.default('docx'),
  manualTitle: z.string().trim().max(400).optional(),
  manualAbstract: z.string().trim().max(8000).optional(),
  manualKeywords: z.string().trim().max(800).optional(),
  manualContent: z.string().max(400000).optional(),
  officialGuidelinesChecked: z.boolean().default(false),
  rules: z
    .object({
      minWords: z.coerce.number().int().min(100).max(200000).nullable().optional(),
      maxWords: z.coerce.number().int().min(200).max(250000).nullable().optional(),
      minAbstractWords: z.coerce.number().int().min(20).max(2000).nullable().optional(),
      maxAbstractWords: z.coerce.number().int().min(50).max(3000).nullable().optional(),
      minKeywords: z.coerce.number().int().min(1).max(20).nullable().optional(),
      maxKeywords: z.coerce.number().int().min(1).max(30).nullable().optional(),
      titleMaxWords: z.coerce.number().int().min(5).max(80).nullable().optional(),
    })
    .optional(),
});

export type JournalSearchInput = z.infer<typeof journalSearchSchema>;
export type JournalMatchInput = z.infer<typeof journalMatchSchema>;
export type CreateSavedJournalInput = z.infer<typeof createSavedJournalSchema>;
export type UpdateSavedJournalInput = z.infer<typeof updateSavedJournalSchema>;
export type RunManuscriptCheckInput = z.infer<typeof runManuscriptCheckSchema>;

/* ==================== Prompt 12: AI Assistant, Notifications & Admin Schemas ==================== */

export const createAiConversationSchema = z.object({
  title: z.string().trim().min(1).max(200).default('New Research Conversation'),
  projectId: z.coerce.number().int().positive().nullable().optional(),
  discipline: z.string().trim().max(140).nullable().optional(),
  language: supportedLocaleSchema.default('en'),
});

export const updateAiConversationSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  projectId: z.coerce.number().int().positive().nullable().optional(),
  discipline: z.string().trim().max(140).nullable().optional(),
  language: supportedLocaleSchema.optional(),
});

export const sendAiMessageSchema = z.object({
  content: z.string().trim().min(2, 'Enter a question or prompt.').max(12000),
  discipline: z.string().trim().max(140).nullable().optional(),
  language: supportedLocaleSchema.optional(),
});

export const sendAiMessageToDocSchema = z.object({
  mode: z.enum(['append', 'create']).default('create'),
  targetDocumentId: z.coerce.number().int().positive().nullable().optional(),
  newDocumentTitle: z.string().trim().min(2).max(200).optional(),
});

export const updateNotificationReadSchema = z.object({
  isRead: z.boolean(),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(['student', 'researcher', 'supervisor', 'administrator']).optional(),
  accountStatus: z.enum(['active', 'suspended']).optional(),
});

export const createTemplateSchema = z.object({
  title: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().min(2).max(1000),
  contentTemplate: z.string().trim().min(10).max(20000),
  language: supportedLocaleSchema.default('en'),
  isActive: z.boolean().default(true),
});

export const updateTemplateSchema = createTemplateSchema.partial();

export const createFaqSchema = z.object({
  question: z.string().trim().min(3).max(400),
  answer: z.string().trim().min(5).max(4000),
  language: supportedLocaleSchema.default('en'),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  isPublished: z.boolean().default(true),
});

export const updateFaqSchema = createFaqSchema.partial();

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(2).max(200),
  body: z.string().trim().min(5).max(3000),
  severity: z.enum(['info', 'warning', 'release']).default('info'),
  isActive: z.boolean().default(true),
});

export const updateAnnouncementSchema = createAnnouncementSchema.partial();





