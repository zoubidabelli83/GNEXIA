import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  integer,
  index,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const academicRoleEnum = pgEnum('academic_role', [
  'undergraduate',
  'masters',
  'phd',
  'researcher',
  'supervisor',
  'institution',
]);

export const userRoleEnum = pgEnum('user_role', [
  'student',
  'researcher',
  'supervisor',
  'administrator',
]);

export const citationStyleEnum = pgEnum('citation_style', [
  'apa',
  'ieee',
  'chicago',
  'vancouver',
  'mla',
  'harvard',
]);

export const profileVisibilityEnum = pgEnum('profile_visibility', [
  'private',
  'institution',
  'public',
]);

export const researchStageEnum = pgEnum('research_stage', [
  'discover',
  'analyse',
  'write',
  'publish',
]);

export const projectStatusEnum = pgEnum('project_status', [
  'active',
  'draft',
  'under_review',
  'archived',
]);

export const researchTypeEnum = pgEnum('research_type', [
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

export const taskPriorityEnum = pgEnum('task_priority', ['low', 'medium', 'high']);

export const taskStatusEnum = pgEnum('task_status', ['todo', 'in_progress', 'completed']);

export const documentTypeEnum = pgEnum('document_type', [
  'outline',
  'draft',
  'review',
  'submission',
  'other',
]);

export const supportedLocaleEnum = pgEnum('supported_locale', ['en', 'fr', 'ar']);

export const scholarlySourceEnum = pgEnum('scholarly_source', [
  'crossref',
  'openalex',
  'doi',
  'manual',
]);

export const referenceTypeEnum = pgEnum('reference_type', [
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

export const gapCategoryEnum = pgEnum('gap_category', [
  'underexplored',
  'contradictory',
  'methodological',
  'geographic',
  'population',
  'theoretical',
  'emerging',
]);

export const evidenceStrengthEnum = pgEnum('evidence_strength', [
  'limited',
  'emerging',
  'moderate',
  'strong',
]);

export const researchDesignEnum = pgEnum('research_design', [
  'quantitative',
  'qualitative',
  'mixed_methods',
  'experimental',
  'descriptive',
  'correlational',
  'case_study',
]);

export const researchPhilosophyEnum = pgEnum('research_philosophy', [
  'positivism',
  'interpretivism',
  'pragmatism',
]);

export const researchApproachEnum = pgEnum('research_approach', [
  'deductive',
  'inductive',
  'abductive',
]);

export const dataCollectionMethodEnum = pgEnum('data_collection_method', [
  'questionnaire',
  'interview',
  'observation',
  'experiment',
  'document_analysis',
]);

export const dataAnalysisMethodEnum = pgEnum('data_analysis_method', [
  'statistical',
  'thematic',
  'content',
  'comparative',
  'mixed',
]);

export const literatureReviewTypeEnum = pgEnum('literature_review_type', [
  'narrative',
  'systematic',
  'scoping',
]);

export const reviewStatusEnum = pgEnum('review_status', [
  'planning',
  'searching',
  'screening',
  'extracting',
  'synthesizing',
  'completed',
]);

export const screeningStageEnum = pgEnum('screening_stage', [
  'retrieved',
  'duplicate',
  'title',
  'abstract',
  'full_text',
  'included',
  'excluded',
]);

export const screeningDecisionEnum = pgEnum('screening_decision', [
  'pending',
  'include',
  'exclude',
  'maybe',
]);

export const synthesisCategoryEnum = pgEnum('synthesis_category', [
  'theme',
  'subtheme',
  'similarity',
  'difference',
  'contradiction',
  'limitation',
  'trend',
]);

export const academicDocumentTypeEnum = pgEnum('academic_document_type', [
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

export const writingDocumentStatusEnum = pgEnum('writing_document_status', [
  'draft',
  'in_review',
  'final',
  'archived',
]);

export const scientificWritingActionEnum = pgEnum('scientific_writing_action', [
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

export const phraseCategoryEnum = pgEnum('phrase_category', [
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

export const journalVerificationStatusEnum = pgEnum('journal_verification_status', [
  'verified_openalex',
  'user_verified',
  'needs_review',
]);

export const manuscriptCheckFormatEnum = pgEnum('manuscript_check_format', [
  'docx',
  'pdf',
  'latex',
  'markdown',
  'plain_text',
]);

export const accountStatusEnum = pgEnum('account_status', ['active', 'suspended']);

export const aiMessageRoleEnum = pgEnum('ai_message_role', ['user', 'assistant']);

export const notificationTypeEnum = pgEnum('notification_type', [
  'system',
  'project',
  'task',
  'document',
  'template',
  'account',
]);

export const announcementSeverityEnum = pgEnum('announcement_severity', [
  'info',
  'warning',
  'release',
]);

export const subscriptionPlanEnum = pgEnum('subscription_plan', [
  'free',
  'student',
  'researcher',
  'institution',
]);

export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'active',
  'trial',
  'cancelled',
  'past_due',
]);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Researcher'),
  photoUrl: text('photo_url'),
  role: userRoleEnum('role').notNull().default('researcher'),
  accountStatus: accountStatusEnum('account_status').notNull().default('active'),
  academicRole: academicRoleEnum('academic_role').notNull().default('researcher'),
  institutionName: text('institution_name'),
  department: text('department'),
  researchDiscipline: text('research_discipline'),
  researchInterests: text('research_interests'),
  biography: text('biography'),
  preferredLocale: supportedLocaleEnum('preferred_locale').notNull().default('en'),
  preferredAcademicLanguage: supportedLocaleEnum('preferred_academic_language')
    .notNull()
    .default('en'),
  timeZone: text('time_zone').notNull().default('UTC'),
  defaultCitationStyle: citationStyleEnum('default_citation_style').notNull().default('apa'),
  profileVisibility: profileVisibilityEnum('profile_visibility').notNull().default('private'),
  notifyProjectUpdates: boolean('notify_project_updates').notNull().default(true),
  notifyReviewComments: boolean('notify_review_comments').notNull().default(true),
  notifyWeeklyDigest: boolean('notify_weekly_digest').notNull().default(false),
  allowAiDataProcessing: boolean('allow_ai_data_processing').notNull().default(true),
  shareAnalytics: boolean('share_analytics').notNull().default(false),
  emailVerified: boolean('email_verified').notNull().default(false),
  termsAcceptedAt: timestamp('terms_accepted_at'),
  lastActiveAt: timestamp('last_active_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const researchProjects = pgTable('research_projects', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  discipline: text('discipline').notNull(),
  specialization: text('specialization'),
  academicLevel: academicRoleEnum('academic_level').notNull().default('researcher'),
  researchType: researchTypeEnum('research_type').notNull().default('other'),
  topic: text('topic'),
  problemStatement: text('problem_statement'),
  objectives: text('objectives'),
  researchQuestion: text('research_question'),
  hypotheses: text('hypotheses'),
  researchGaps: text('research_gaps'),
  methodology: text('methodology'),
  keywords: text('keywords'),
  description: text('description'),
  supervisor: text('supervisor'),
  institution: text('institution'),
  startDate: text('start_date'),
  targetCompletionDate: text('target_completion_date'),
  stage: researchStageEnum('stage').notNull().default('discover'),
  status: projectStatusEnum('status').notNull().default('active'),
  progressPercent: integer('progress_percent').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectTasks = pgTable('project_tasks', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => researchProjects.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  description: text('description'),
  priority: taskPriorityEnum('priority').notNull().default('medium'),
  status: taskStatusEnum('status').notNull().default('todo'),
  dueDate: text('due_date'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectReferences = pgTable('project_references', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => researchProjects.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  authors: text('authors'),
  year: integer('year'),
  venue: text('venue'),
  doi: text('doi'),
  url: text('url'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const projectNotes = pgTable('project_notes', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => researchProjects.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectDocuments = pgTable('project_documents', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => researchProjects.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  docType: documentTypeEnum('doc_type').notNull().default('draft'),
  content: text('content').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityTitle: text('entity_title').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const literatureLibrary = pgTable(
  'literature_library',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    projectId: integer('project_id').references(() => researchProjects.id, {
      onDelete: 'set null',
    }),
    source: scholarlySourceEnum('source').notNull().default('crossref'),
    referenceType: referenceTypeEnum('reference_type').notNull().default('journal_article'),
    title: text('title').notNull(),
    authors: text('authors'),
    year: integer('year'),
    publicationDate: text('publication_date'),
    journal: text('journal'),
    publisher: text('publisher'),
    volume: text('volume'),
    issue: text('issue'),
    pages: text('pages'),
    edition: text('edition'),
    isbn: text('isbn'),
    accessDate: text('access_date'),
    doi: text('doi'),
    url: text('url'),
    abstract: text('abstract'),
    publicationType: text('publication_type'),
    discipline: text('discipline'),
    isOpenAccess: boolean('is_open_access'),
    openAccessStatus: text('open_access_status'),
    openAccessUrl: text('open_access_url'),
    citationCount: integer('citation_count'),
    inReadingList: boolean('in_reading_list').notNull().default(false),
    isRead: boolean('is_read').notNull().default(false),
    isImportant: boolean('is_important').notNull().default(false),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('literature_user_doi_uniq')
      .on(table.userId, table.doi)
      .where(sql`${table.doi} IS NOT NULL`),
  ],
);

export const referenceCollections = pgTable('reference_collections', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const referenceCollectionItems = pgTable(
  'reference_collection_items',
  {
    collectionId: integer('collection_id')
      .references(() => referenceCollections.id, { onDelete: 'cascade' })
      .notNull(),
    referenceId: integer('reference_id')
      .references(() => literatureLibrary.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (table) => [primaryKey({ columns: [table.collectionId, table.referenceId] })],
);

export const referenceTags = pgTable(
  'reference_tags',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('reference_tags_user_name_uniq').on(table.userId, table.name)],
);

export const referenceTagLinks = pgTable(
  'reference_tag_links',
  {
    tagId: integer('tag_id')
      .references(() => referenceTags.id, { onDelete: 'cascade' })
      .notNull(),
    referenceId: integer('reference_id')
      .references(() => literatureLibrary.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (table) => [primaryKey({ columns: [table.tagId, table.referenceId] })],
);

export const institutionalInquiries = pgTable('institutional_inquiries', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  institution: text('institution').notNull(),
  role: academicRoleEnum('role').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const researchGapAnalyses = pgTable('research_gap_analyses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  discipline: text('discipline').notNull(),
  topic: text('topic').notNull(),
  problemStatement: text('problem_statement'),
  objectives: text('objectives'),
  researchQuestions: text('research_questions'),
  keywords: text('keywords'),
  geographicContext: text('geographic_context'),
  targetPopulation: text('target_population'),
  timePeriod: text('time_period'),
  existingNotes: text('existing_notes'),
  referenceIds: jsonb('reference_ids').$type<number[]>().notNull().default([]),
  epistemicNote: text('epistemic_note'),
  modelUsed: text('model_used'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const researchGapItems = pgTable('research_gap_items', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  analysisId: integer('analysis_id').references(() => researchGapAnalyses.id, {
    onDelete: 'set null',
  }),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  category: gapCategoryEnum('category').notNull().default('underexplored'),
  explanation: text('explanation').notNull(),
  supportingEvidence: text('supporting_evidence'),
  relevantReferences: text('relevant_references'),
  researchOpportunity: text('research_opportunity'),
  possibleResearchQuestion: text('possible_research_question'),
  suggestedDirection: text('suggested_direction'),
  evidenceStrength: evidenceStrengthEnum('evidence_strength').notNull().default('limited'),
  evidenceBasis: text('evidence_basis'),
  isAiGenerated: boolean('is_ai_generated').notNull().default(false),
  generatedQuestions: jsonb('generated_questions').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const methodologyPlans = pgTable('methodology_plans', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  discipline: text('discipline'),
  researchQuestions: text('research_questions'),
  researchDesign: researchDesignEnum('research_design').notNull().default('quantitative'),
  researchPhilosophy: researchPhilosophyEnum('research_philosophy')
    .notNull()
    .default('pragmatism'),
  researchApproach: researchApproachEnum('research_approach').notNull().default('deductive'),
  targetPopulation: text('target_population'),
  sampleSize: text('sample_size'),
  samplingMethod: text('sampling_method'),
  inclusionCriteria: text('inclusion_criteria'),
  exclusionCriteria: text('exclusion_criteria'),
  dataCollectionMethods: jsonb('data_collection_methods')
    .$type<string[]>()
    .notNull()
    .default([]),
  dataAnalysisMethods: jsonb('data_analysis_methods').$type<string[]>().notNull().default([]),
  variables: text('variables'),
  instruments: text('instruments'),
  validity: text('validity'),
  reliability: text('reliability'),
  ethics: text('ethics'),
  limitations: text('limitations'),
  referenceIds: jsonb('reference_ids').$type<number[]>().notNull().default([]),
  aiRationale: text('ai_rationale'),
  aiSuggestions: jsonb('ai_suggestions')
    .$type<{
      designRecommendation?: string;
      philosophyExplanation?: string;
      approachExplanation?: string;
      samplingGuidance?: string;
      collectionAndAnalysisAlignment?: string;
      rigorAndEthicsNotes?: string;
      verificationCaveats?: string[];
      suggestedAlternatives?: Array<{ option: string; rationale: string }>;
    } | null>()
    .default(null),
  modelUsed: text('model_used'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const literatureReviews = pgTable('literature_reviews', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  researchQuestion: text('research_question').notNull(),
  reviewType: literatureReviewTypeEnum('review_type').notNull().default('systematic'),
  status: reviewStatusEnum('status').notNull().default('planning'),
  discipline: text('discipline').notNull(),
  scope: text('scope'),
  dateRangeStart: text('date_range_start'),
  dateRangeEnd: text('date_range_end'),
  databases: jsonb('databases').$type<string[]>().notNull().default([]),
  keywords: text('keywords'),
  searchStrategy: text('search_strategy'),
  inclusionCriteria: text('inclusion_criteria'),
  exclusionCriteria: text('exclusion_criteria'),
  customExtractionFields: jsonb('custom_extraction_fields')
    .$type<Array<{ key: string; label: string; type?: 'text' | 'textarea' }>>()
    .notNull()
    .default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const reviewSearchLogs = pgTable('review_search_logs', {
  id: serial('id').primaryKey(),
  reviewId: integer('review_id')
    .references(() => literatureReviews.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  databaseName: text('database_name').notNull(),
  queryString: text('query_string').notNull(),
  clauses: jsonb('clauses')
    .$type<
      Array<{
        operator: 'AND' | 'OR' | 'NOT';
        field: string;
        term: string;
        exactPhrase: boolean;
        openParen: boolean;
        closeParen: boolean;
      }>
    >()
    .notNull()
    .default([]),
  searchDate: text('search_date').notNull(),
  recordsFound: integer('records_found').notNull().default(0),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const reviewRecords = pgTable('review_records', {
  id: serial('id').primaryKey(),
  reviewId: integer('review_id')
    .references(() => literatureReviews.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  referenceId: integer('reference_id').references(() => literatureLibrary.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  authors: text('authors'),
  year: integer('year'),
  journal: text('journal'),
  doi: text('doi'),
  abstract: text('abstract'),
  url: text('url'),
  sourceDatabase: text('source_database').notNull().default('manual'),
  isDuplicate: boolean('is_duplicate').notNull().default(false),
  duplicateOfId: integer('duplicate_of_id'),
  currentStage: screeningStageEnum('current_stage').notNull().default('retrieved'),
  titleDecision: screeningDecisionEnum('title_decision').notNull().default('pending'),
  titleReason: text('title_reason'),
  abstractDecision: screeningDecisionEnum('abstract_decision').notNull().default('pending'),
  abstractReason: text('abstract_reason'),
  fullTextDecision: screeningDecisionEnum('full_text_decision').notNull().default('pending'),
  fullTextReason: text('full_text_reason'),
  finalDecision: screeningDecisionEnum('final_decision').notNull().default('pending'),
  aiSuggestedDecision: screeningDecisionEnum('ai_suggested_decision'),
  aiSuggestedRationale: text('ai_suggested_rationale'),
  aiSuggestedAt: timestamp('ai_suggested_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const reviewExtractions = pgTable(
  'review_extractions',
  {
    id: serial('id').primaryKey(),
    reviewId: integer('review_id')
      .references(() => literatureReviews.id, { onDelete: 'cascade' })
      .notNull(),
    recordId: integer('record_id')
      .references(() => reviewRecords.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    author: text('author'),
    year: text('year'),
    country: text('country'),
    studyDesign: text('study_design'),
    objectives: text('objectives'),
    sample: text('sample'),
    population: text('population'),
    methods: text('methods'),
    variables: text('variables'),
    findings: text('findings'),
    limitations: text('limitations'),
    conclusions: text('conclusions'),
    customFields: jsonb('custom_fields').$type<Record<string, string>>().notNull().default({}),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('review_extractions_record_uniq').on(table.recordId)],
);

export const reviewSynthesisItems = pgTable('review_synthesis_items', {
  id: serial('id').primaryKey(),
  reviewId: integer('review_id')
    .references(() => literatureReviews.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  category: synthesisCategoryEnum('category').notNull().default('theme'),
  parentId: integer('parent_id'),
  title: text('title').notNull(),
  description: text('description'),
  linkedRecordIds: jsonb('linked_record_ids').$type<number[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const writingDocuments = pgTable('writing_documents', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  reviewId: integer('review_id').references(() => literatureReviews.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  docType: academicDocumentTypeEnum('doc_type').notNull().default('research_article'),
  status: writingDocumentStatusEnum('status').notNull().default('draft'),
  contentHtml: text('content_html').notNull().default(''),
  contentText: text('content_text').notNull().default(''),
  wordCount: integer('word_count').notNull().default(0),
  charCount: integer('char_count').notNull().default(0),
  citationStyle: citationStyleEnum('citation_style').notNull().default('apa'),
  citedReferenceIds: jsonb('cited_reference_ids').$type<number[]>().notNull().default([]),
  language: supportedLocaleEnum('language').notNull().default('en'),
  isArchived: boolean('is_archived').notNull().default(false),
  lastAutosavedAt: timestamp('last_autosaved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const writingDocumentVersions = pgTable(
  'writing_document_versions',
  {
    id: serial('id').primaryKey(),
    documentId: integer('document_id')
      .references(() => writingDocuments.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    versionNumber: integer('version_number').notNull(),
    label: text('label').notNull().default('Manual save'),
    title: text('title').notNull(),
    contentHtml: text('content_html').notNull(),
    wordCount: integer('word_count').notNull().default(0),
    charCount: integer('char_count').notNull().default(0),
    isAutosave: boolean('is_autosave').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('writing_doc_version_uniq').on(table.documentId, table.versionNumber),
  ],
);

export const favoriteAcademicPhrases = pgTable(
  'favorite_academic_phrases',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    phraseKey: text('phrase_key').notNull(),
    category: phraseCategoryEnum('category').notNull(),
    customNote: text('custom_note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('favorite_phrases_user_key_uniq').on(table.userId, table.phraseKey),
  ],
);

export const scientificWritingRevisions = pgTable('scientific_writing_revisions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  documentId: integer('document_id').references(() => writingDocuments.id, {
    onDelete: 'set null',
  }),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  action: scientificWritingActionEnum('action').notNull(),
  language: supportedLocaleEnum('language').notNull().default('en'),
  originalText: text('original_text').notNull(),
  revisedText: text('revised_text').notNull(),
  explanation: text('explanation').notNull(),
  alternatives: jsonb('alternatives').$type<string[]>().notNull().default([]),
  contextNote: text('context_note'),
  modelUsed: text('model_used'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const savedJournals = pgTable('saved_journals', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  documentId: integer('document_id').references(() => writingDocuments.id, {
    onDelete: 'set null',
  }),
  openalexSourceId: text('openalex_source_id'),
  title: text('title').notNull(),
  publisher: text('publisher'),
  issn: text('issn'),
  countryCode: text('country_code'),
  websiteUrl: text('website_url'),
  authorGuidelinesUrl: text('author_guidelines_url'),
  submissionUrl: text('submission_url'),
  subjectAreas: jsonb('subject_areas').$type<string[]>().notNull().default([]),
  openAccessPolicy: text('open_access_policy'),
  isOpenAccess: boolean('is_open_access'),
  isInDoaj: boolean('is_in_doaj'),
  publicationModel: text('publication_model').notNull().default('unknown'),
  indexingInfo: text('indexing_info'),
  apcUsd: integer('apc_usd'),
  apcSource: text('apc_source'),
  authorRequirements: text('author_requirements'),
  matchRationale: text('match_rationale'),
  verificationStatus: journalVerificationStatusEnum('verification_status')
    .notNull()
    .default('needs_review'),
  lastVerifiedAt: text('last_verified_at'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const manuscriptChecks = pgTable('manuscript_checks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => researchProjects.id, {
    onDelete: 'set null',
  }),
  writingDocumentId: integer('writing_document_id').references(() => writingDocuments.id, {
    onDelete: 'set null',
  }),
  projectDocumentId: integer('project_document_id').references(() => projectDocuments.id, {
    onDelete: 'set null',
  }),
  savedJournalId: integer('saved_journal_id').references(() => savedJournals.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  publisher: text('publisher'),
  journalName: text('journal_name'),
  manuscriptType: text('manuscript_type').notNull(),
  citationStyle: citationStyleEnum('citation_style').notNull().default('apa'),
  documentFormat: manuscriptCheckFormatEnum('document_format').notNull().default('docx'),
  sourceKind: text('source_kind').notNull().default('writing_studio'),
  officialGuidelinesChecked: boolean('official_guidelines_checked').notNull().default(false),
  complianceScore: integer('compliance_score').notNull().default(0),
  passedCount: integer('passed_count').notNull().default(0),
  warningCount: integer('warning_count').notNull().default(0),
  errorCount: integer('error_count').notNull().default(0),
  wordCount: integer('word_count').notNull().default(0),
  referenceCount: integer('reference_count').notNull().default(0),
  rulesSnapshot: jsonb('rules_snapshot')
    .$type<{
      maxWords?: number | null;
      minWords?: number | null;
      maxAbstractWords?: number | null;
      minAbstractWords?: number | null;
      minKeywords?: number | null;
      maxKeywords?: number | null;
      titleMaxWords?: number | null;
    }>()
    .notNull()
    .default({}),
  checks: jsonb('checks')
    .$type<
      Array<{
        category: string;
        label: string;
        status: 'pass' | 'warning' | 'error';
        detail: string;
        suggestion: string;
        ruleBasis: string;
      }>
    >()
    .notNull()
    .default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/* ==================== Prompt 12: AI Assistant, Notifications & Admin ==================== */

export const aiConversations = pgTable(
  'ai_conversations',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    projectId: integer('project_id').references(() => researchProjects.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull().default('New Research Conversation'),
    discipline: text('discipline'),
    language: supportedLocaleEnum('language').notNull().default('en'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_ai_conversations_user').on(table.userId, table.updatedAt)],
);

export const aiMessages = pgTable(
  'ai_messages',
  {
    id: serial('id').primaryKey(),
    conversationId: integer('conversation_id')
      .references(() => aiConversations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    role: aiMessageRoleEnum('role').notNull(),
    content: text('content').notNull(),
    isSaved: boolean('is_saved').notNull().default(false),
    savedDocumentId: integer('saved_document_id').references(() => writingDocuments.id, {
      onDelete: 'set null',
    }),
    modelUsed: text('model_used'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_ai_messages_conv').on(table.conversationId, table.createdAt)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    type: notificationTypeEnum('type').notNull().default('system'),
    title: text('title').notNull(),
    body: text('body').notNull(),
    linkPath: text('link_path'),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_notifications_user_read').on(table.userId, table.isRead, table.createdAt)],
);

export const academicTemplates = pgTable('academic_templates', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  contentTemplate: text('content_template').notNull(),
  language: supportedLocaleEnum('language').notNull().default('en'),
  isActive: boolean('is_active').notNull().default(true),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const faqItems = pgTable('faq_items', {
  id: serial('id').primaryKey(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  language: supportedLocaleEnum('language').notNull().default('en'),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  severity: announcementSeverityEnum('severity').notNull().default('info'),
  isActive: boolean('is_active').notNull().default(true),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    plan: subscriptionPlanEnum('plan').notNull().default('free'),
    status: subscriptionStatusEnum('status').notNull().default('active'),
    startedAt: timestamp('started_at').defaultNow().notNull(),
    renewsAt: timestamp('renews_at'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('subscriptions_user_uniq').on(table.userId)],
);

export const aiUsageLogs = pgTable(
  'ai_usage_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    module: text('module').notNull(),
    modelUsed: text('model_used').notNull(),
    promptChars: integer('prompt_chars').notNull().default(0),
    responseChars: integer('response_chars').notNull().default(0),
    status: text('status').notNull().default('ok'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_ai_usage_created').on(table.createdAt)],
);

export const errorLogs = pgTable(
  'error_logs',
  {
    id: serial('id').primaryKey(),
    route: text('route').notNull(),
    method: text('method').notNull(),
    statusCode: integer('status_code').notNull(),
    code: text('code'),
    message: text('message').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_error_logs_created').on(table.createdAt)],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id'),
    details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_audit_logs_created').on(table.createdAt)],
);

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(researchProjects),
  tasks: many(projectTasks),
  references: many(projectReferences),
  notes: many(projectNotes),
  documents: many(projectDocuments),
  literature: many(literatureLibrary),
  gapAnalyses: many(researchGapAnalyses),
  gapItems: many(researchGapItems),
  methodologyPlans: many(methodologyPlans),
  literatureReviews: many(literatureReviews),
  writingDocuments: many(writingDocuments),
  savedJournals: many(savedJournals),
  manuscriptChecks: many(manuscriptChecks),
  conversations: many(aiConversations),
  notifications: many(notifications),
  activity: many(activityLogs),
}));

export const researchProjectsRelations = relations(researchProjects, ({ one, many }) => ({
  owner: one(users, {
    fields: [researchProjects.userId],
    references: [users.id],
  }),
  tasks: many(projectTasks),
  references: many(projectReferences),
  notes: many(projectNotes),
  documents: many(projectDocuments),
  literature: many(literatureLibrary),
  gapAnalyses: many(researchGapAnalyses),
  gapItems: many(researchGapItems),
  methodologyPlans: many(methodologyPlans),
  literatureReviews: many(literatureReviews),
  writingDocuments: many(writingDocuments),
  savedJournals: many(savedJournals),
  manuscriptChecks: many(manuscriptChecks),
  conversations: many(aiConversations),
}));
