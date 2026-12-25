/**
 * Shared domain types for GNEXIA (used across frontend and backend).
 */

export type SupportedLocale = 'en' | 'fr' | 'ar';

export type AcademicRole =
  | 'undergraduate'
  | 'masters'
  | 'phd'
  | 'researcher'
  | 'supervisor'
  | 'institution';

export type UserRole = 'student' | 'researcher' | 'supervisor' | 'administrator';

export type CitationStyle = 'apa' | 'ieee' | 'chicago' | 'vancouver' | 'mla' | 'harvard';

export type ProfileVisibility = 'private' | 'institution' | 'public';

export type ResearchLifecycleStage =
  | 'discover'
  | 'analyse'
  | 'write'
  | 'publish';

export type ProjectStatus =
  | 'active'
  | 'draft'
  | 'under_review'
  | 'archived';

export type ResearchType =
  | 'quantitative'
  | 'qualitative'
  | 'mixed_methods'
  | 'experimental'
  | 'systematic_review'
  | 'scoping_review'
  | 'narrative_review'
  | 'meta_analysis'
  | 'other';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type DocumentType = 'outline' | 'draft' | 'review' | 'submission' | 'other';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string | null;
  role: UserRole;
  academicRole: AcademicRole;
  institutionName: string | null;
  department: string | null;
  researchDiscipline: string | null;
  researchInterests: string | null;
  biography: string | null;
  preferredLocale: SupportedLocale;
  preferredAcademicLanguage: SupportedLocale;
  timeZone: string;
  defaultCitationStyle: CitationStyle;
  profileVisibility: ProfileVisibility;
  notifyProjectUpdates: boolean;
  notifyReviewComments: boolean;
  notifyWeeklyDigest: boolean;
  allowAiDataProcessing: boolean;
  shareAnalytics: boolean;
  emailVerified: boolean;
  termsAcceptedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchProject {
  id: number;
  userId: number;
  title: string;
  discipline: string;
  specialization: string | null;
  academicLevel: AcademicRole;
  researchType: ResearchType;
  topic: string | null;
  problemStatement: string | null;
  objectives: string | null;
  researchQuestion: string | null;
  hypotheses: string | null;
  researchGaps: string | null;
  methodology: string | null;
  keywords: string | null;
  description: string | null;
  supervisor: string | null;
  institution: string | null;
  startDate: string | null;
  targetCompletionDate: string | null;
  stage: ResearchLifecycleStage;
  status: ProjectStatus;
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTask {
  id: number;
  projectId: number;
  userId: number;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  projectTitle?: string;
}

export interface ProjectReference {
  id: number;
  projectId: number;
  userId: number;
  title: string;
  authors: string | null;
  year: number | null;
  venue: string | null;
  doi: string | null;
  url: string | null;
  notes: string | null;
  createdAt: string;
  projectTitle?: string;
}

export interface ProjectNote {
  id: number;
  projectId: number;
  userId: number;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDocument {
  id: number;
  projectId: number;
  userId: number;
  title: string;
  docType: DocumentType;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: number;
  userId: number;
  projectId: number | null;
  action: string;
  entityType: string;
  entityTitle: string;
  createdAt: string;
}

export interface ProjectWorkspaceDetail {
  project: ResearchProject;
  tasks: ProjectTask[];
  references: ProjectReference[];
  notes: ProjectNote[];
  documents: ProjectDocument[];
}

export interface DashboardSummary {
  stats: {
    totalProjects: number;
    activeProjects: number;
    referencesSaved: number;
    documentsCreated: number;
    activeLiteratureReviews: number;
  };
  recentProjects: ResearchProject[];
  recentReferences: ProjectReference[];
  upcomingTasks: ProjectTask[];
  recentActivity: ActivityLog[];
}

export interface InstitutionalInquiry {
  id: number;
  fullName: string;
  email: string;
  institution: string;
  role: AcademicRole;
  message: string;
  createdAt: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
  details?: Record<string, string[]>;
}

export interface ApiSuccessResponse<T> {
  data: T;
}

export type SemanticScholarMode = 'authenticated' | 'public';

export interface SemanticScholarIntegrationStatus {
  available: true;
  mode: SemanticScholarMode;
  apiKeyConfigured: boolean;
}

export interface OrcidIntegrationStatus {
  enabled: boolean;
  clientIdConfigured: boolean;
  message?: string;
}

export interface ExternalIntegrationsStatus {
  crossref: boolean;
  openalex: boolean;
  semanticScholar: SemanticScholarIntegrationStatus;
  orcid: OrcidIntegrationStatus;
}

export interface SemanticScholarAuthor {
  authorId: string | null;
  name: string;
}

export interface SemanticScholarPaper {
  paperId: string;
  title: string;
  year: number | null;
  authors: SemanticScholarAuthor[];
  venue: string | null;
  citationCount: number | null;
  abstract: string | null;
  url: string | null;
  openAccessPdfUrl: string | null;
  doi: string | null;
}

export interface SemanticScholarSearchResponse {
  mode: SemanticScholarMode;
  query: string;
  total: number;
  offset: number;
  papers: SemanticScholarPaper[];
}

export interface HealthResponse {
  service: string;
  status: 'ok';
  timestamp: string;
  environment: string;
  database: 'postgresql_configured' | 'postgresql_unconfigured';
  aiService: 'gemini_configured' | 'gemini_unconfigured';
  integrations: ExternalIntegrationsStatus;
}

export interface MentorSuggestionResponse {
  refinedQuestion: string;
  suggestedMethodology: string;
  keySearchTerms: string[];
  modelUsed: string;
}

export type ScholarlySource = 'crossref' | 'openalex' | 'doi' | 'manual';

export type ReferenceType =
  | 'journal_article'
  | 'book'
  | 'book_chapter'
  | 'conference_paper'
  | 'thesis'
  | 'dissertation'
  | 'report'
  | 'website'
  | 'preprint'
  | 'other';

export type LiteratureSearchField =
  | 'keywords'
  | 'title'
  | 'author'
  | 'doi'
  | 'journal'
  | 'year'
  | 'topic';

export type LiteratureSortOption = 'relevance' | 'newest' | 'oldest' | 'citations';

export type PublicationTypeFilter =
  | 'all'
  | 'journal-article'
  | 'proceedings-article'
  | 'book-chapter'
  | 'book'
  | 'preprint'
  | 'dissertation';

export interface ScholarlyArticle {
  externalId: string;
  source: ScholarlySource;
  title: string;
  authors: string[];
  year: number | null;
  publicationDate: string | null;
  journal: string | null;
  publisher: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  doi: string | null;
  url: string | null;
  abstract: string | null;
  publicationType: string | null;
  discipline: string | null;
  isOpenAccess: boolean | null;
  openAccessStatus: string | null;
  openAccessUrl: string | null;
  citationCount: number | null;
}

export interface LiteratureSearchResponse {
  source: 'crossref' | 'openalex';
  query: string;
  searchField: LiteratureSearchField;
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  items: ScholarlyArticle[];
  notes?: string;
}

export interface DoiResolveResponse {
  doi: string;
  resolverUrl: string;
  source: 'crossref' | 'openalex';
  enrichedFrom?: 'openalex';
  article: ScholarlyArticle;
}

export interface SavedLiteratureItem {
  id: number;
  userId: number;
  projectId: number | null;
  projectTitle?: string | null;
  source: ScholarlySource;
  referenceType?: ReferenceType;
  title: string;
  authors: string | null;
  year: number | null;
  publicationDate: string | null;
  journal: string | null;
  publisher: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  edition?: string | null;
  isbn?: string | null;
  accessDate?: string | null;
  doi: string | null;
  url: string | null;
  abstract: string | null;
  publicationType: string | null;
  discipline: string | null;
  isOpenAccess: boolean | null;
  openAccessStatus: string | null;
  openAccessUrl: string | null;
  citationCount: number | null;
  inReadingList: boolean;
  isRead?: boolean;
  isImportant?: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReferenceCollection {
  id: number;
  userId: number;
  name: string;
  description: string | null;
  itemCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReferenceTag {
  id: number;
  userId: number;
  name: string;
  itemCount?: number;
  createdAt: string;
}

export interface ManagedReference extends SavedLiteratureItem {
  referenceType: ReferenceType;
  edition: string | null;
  isbn: string | null;
  accessDate: string | null;
  isRead: boolean;
  isImportant: boolean;
  collectionIds: number[];
  tags: Array<{ id: number; name: string }>;
}

export interface DuplicateGroup {
  reason: 'doi' | 'title_year';
  matchKey: string;
  items: ManagedReference[];
}

/* ==================== Research Gap Finder ==================== */

export type GapCategory =
  | 'underexplored'
  | 'contradictory'
  | 'methodological'
  | 'geographic'
  | 'population'
  | 'theoretical'
  | 'emerging';

export type EvidenceStrength = 'limited' | 'emerging' | 'moderate' | 'strong';

export interface ResearchGapAnalysis {
  id: number;
  userId: number;
  projectId: number | null;
  projectTitle?: string | null;
  discipline: string;
  topic: string;
  problemStatement: string | null;
  objectives: string | null;
  researchQuestions: string | null;
  keywords: string | null;
  geographicContext: string | null;
  targetPopulation: string | null;
  timePeriod: string | null;
  existingNotes: string | null;
  referenceIds: number[];
  epistemicNote: string | null;
  modelUsed: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchGapItem {
  id: number;
  userId: number;
  analysisId: number | null;
  projectId: number | null;
  projectTitle?: string | null;
  title: string;
  category: GapCategory;
  explanation: string;
  supportingEvidence: string | null;
  relevantReferences: string | null;
  researchOpportunity: string | null;
  possibleResearchQuestion: string | null;
  suggestedDirection: string | null;
  evidenceStrength: EvidenceStrength;
  evidenceBasis: string | null;
  isAiGenerated: boolean;
  generatedQuestions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProposedGapDraft {
  title: string;
  category: GapCategory;
  explanation: string;
  supportingEvidence: string;
  relevantReferences: string;
  researchOpportunity: string;
  possibleResearchQuestion: string;
  suggestedDirection: string;
  evidenceStrength: EvidenceStrength;
  evidenceBasis: string;
}

export interface GapAnalysisResponse {
  analysis: ResearchGapAnalysis;
  proposedGaps: ProposedGapDraft[];
  epistemicNote: string;
  verifiedReferenceCount: number;
  modelUsed: string;
}

export interface GapQuestionsResponse {
  gap: ResearchGapItem;
  questions: string[];
  caveat: string;
  modelUsed: string;
}

/* ==================== Research Methodology Assistant ==================== */

export type ResearchDesign =
  | 'quantitative'
  | 'qualitative'
  | 'mixed_methods'
  | 'experimental'
  | 'descriptive'
  | 'correlational'
  | 'case_study';

export type ResearchPhilosophy = 'positivism' | 'interpretivism' | 'pragmatism';

export type ResearchApproach = 'deductive' | 'inductive' | 'abductive';

export type DataCollectionMethod =
  | 'questionnaire'
  | 'interview'
  | 'observation'
  | 'experiment'
  | 'document_analysis';

export type DataAnalysisMethod =
  | 'statistical'
  | 'thematic'
  | 'content'
  | 'comparative'
  | 'mixed';

export interface MethodologyAiSuggestions {
  designRecommendation?: string;
  philosophyExplanation?: string;
  approachExplanation?: string;
  samplingGuidance?: string;
  collectionAndAnalysisAlignment?: string;
  rigorAndEthicsNotes?: string;
  verificationCaveats?: string[];
  suggestedAlternatives?: Array<{ option: string; rationale: string }>;
}

export interface MethodologyPlan {
  id: number;
  userId: number;
  projectId: number | null;
  projectTitle?: string | null;
  title: string;
  discipline: string | null;
  researchQuestions: string | null;
  researchDesign: ResearchDesign;
  researchPhilosophy: ResearchPhilosophy;
  researchApproach: ResearchApproach;
  targetPopulation: string | null;
  sampleSize: string | null;
  samplingMethod: string | null;
  inclusionCriteria: string | null;
  exclusionCriteria: string | null;
  dataCollectionMethods: DataCollectionMethod[];
  dataAnalysisMethods: DataAnalysisMethod[];
  variables: string | null;
  instruments: string | null;
  validity: string | null;
  reliability: string | null;
  ethics: string | null;
  limitations: string | null;
  referenceIds: number[];
  aiRationale: string | null;
  aiSuggestions: MethodologyAiSuggestions | null;
  modelUsed: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MethodologyAssistResponse {
  summaryRationale: string;
  suggestions: MethodologyAiSuggestions;
  verifiedReferenceCount: number;
  modelUsed: string;
}

/* ==================== Literature Review Workspace ==================== */

export type LiteratureReviewType = 'narrative' | 'systematic' | 'scoping';

export type ReviewStatus =
  | 'planning'
  | 'searching'
  | 'screening'
  | 'extracting'
  | 'synthesizing'
  | 'completed';

export type ScreeningStage =
  | 'retrieved'
  | 'duplicate'
  | 'title'
  | 'abstract'
  | 'full_text'
  | 'included'
  | 'excluded';

export type ScreeningDecision = 'pending' | 'include' | 'exclude' | 'maybe';

export type SynthesisCategory =
  | 'theme'
  | 'subtheme'
  | 'similarity'
  | 'difference'
  | 'contradiction'
  | 'limitation'
  | 'trend';

export interface CustomExtractionField {
  key: string;
  label: string;
  type?: 'text' | 'textarea';
}

export interface ReviewSearchClause {
  operator: 'AND' | 'OR' | 'NOT';
  field: 'ALL' | 'TITLE' | 'ABSTRACT' | 'AUTHOR' | 'KEYWORD' | 'JOURNAL' | 'DOI' | 'YEAR';
  term: string;
  exactPhrase: boolean;
  openParen: boolean;
  closeParen: boolean;
}

export interface LiteratureReview {
  id: number;
  userId: number;
  projectId: number | null;
  projectTitle?: string | null;
  title: string;
  researchQuestion: string;
  reviewType: LiteratureReviewType;
  status: ReviewStatus;
  discipline: string;
  scope: string | null;
  dateRangeStart: string | null;
  dateRangeEnd: string | null;
  databases: string[];
  keywords: string | null;
  searchStrategy: string | null;
  inclusionCriteria: string | null;
  exclusionCriteria: string | null;
  customExtractionFields: CustomExtractionField[];
  recordCount?: number;
  includedCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewSearchLog {
  id: number;
  reviewId: number;
  userId: number;
  databaseName: string;
  queryString: string;
  clauses: ReviewSearchClause[];
  searchDate: string;
  recordsFound: number;
  notes: string | null;
  createdAt: string;
}

export interface ReviewRecord {
  id: number;
  reviewId: number;
  userId: number;
  referenceId: number | null;
  title: string;
  authors: string | null;
  year: number | null;
  journal: string | null;
  doi: string | null;
  abstract: string | null;
  url: string | null;
  sourceDatabase: string;
  isDuplicate: boolean;
  duplicateOfId: number | null;
  currentStage: ScreeningStage;
  titleDecision: ScreeningDecision;
  titleReason: string | null;
  abstractDecision: ScreeningDecision;
  abstractReason: string | null;
  fullTextDecision: ScreeningDecision;
  fullTextReason: string | null;
  finalDecision: ScreeningDecision;
  aiSuggestedDecision: ScreeningDecision | null;
  aiSuggestedRationale: string | null;
  aiSuggestedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewExtraction {
  id: number;
  reviewId: number;
  recordId: number;
  userId: number;
  author: string | null;
  year: string | null;
  country: string | null;
  studyDesign: string | null;
  objectives: string | null;
  sample: string | null;
  population: string | null;
  methods: string | null;
  variables: string | null;
  findings: string | null;
  limitations: string | null;
  conclusions: string | null;
  customFields: Record<string, string>;
  updatedAt: string;
}

export interface ReviewSynthesisItem {
  id: number;
  reviewId: number;
  userId: number;
  category: SynthesisCategory;
  parentId: number | null;
  title: string;
  description: string | null;
  linkedRecordIds: number[];
  createdAt: string;
  updatedAt: string;
}

export interface LiteratureReviewDetail {
  review: LiteratureReview;
  searchLogs: ReviewSearchLog[];
  records: ReviewRecord[];
  extractions: ReviewExtraction[];
  synthesis: ReviewSynthesisItem[];
}

/* ==================== Academic Writing Studio ==================== */

export type AcademicDocumentType =
  | 'research_proposal'
  | 'thesis'
  | 'dissertation'
  | 'research_article'
  | 'literature_review'
  | 'systematic_review'
  | 'scoping_review'
  | 'research_report'
  | 'conference_paper'
  | 'abstract'
  | 'introduction'
  | 'methodology'
  | 'results'
  | 'discussion'
  | 'conclusion';

export type WritingDocumentStatus = 'draft' | 'in_review' | 'final' | 'archived';

export type WritingAiAction =
  | 'improve_style'
  | 'rewrite'
  | 'simplify'
  | 'expand'
  | 'shorten'
  | 'improve_coherence'
  | 'improve_cohesion'
  | 'correct_grammar'
  | 'suggest_headings'
  | 'generate_outline'
  | 'summarize'
  | 'identify_repetition'
  | 'improve_clarity'
  | 'translate';

export interface WritingDocument {
  id: number;
  userId: number;
  projectId: number | null;
  projectTitle?: string | null;
  reviewId: number | null;
  reviewTitle?: string | null;
  title: string;
  docType: AcademicDocumentType;
  status: WritingDocumentStatus;
  contentHtml: string;
  contentText: string;
  wordCount: number;
  charCount: number;
  citationStyle: CitationStyle;
  citedReferenceIds: number[];
  language: SupportedLocale;
  isArchived: boolean;
  lastAutosavedAt: string | null;
  versionCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface WritingDocumentVersion {
  id: number;
  documentId: number;
  userId: number;
  versionNumber: number;
  label: string;
  title: string;
  contentHtml: string;
  wordCount: number;
  charCount: number;
  isAutosave: boolean;
  createdAt: string;
}

export interface WritingAiResponse {
  action: WritingAiAction;
  resultText: string;
  notes: string;
  epistemicNotice: string;
  modelUsed: string;
}

/* ==================== Scientific Writing Assistant ==================== */

export type ScientificWritingAction =
  | 'vocabulary'
  | 'formal_tone'
  | 'sentence_structure'
  | 'grammar'
  | 'paraphrase'
  | 'conciseness'
  | 'clarity'
  | 'coherence'
  | 'cohesion'
  | 'critical_argumentation'
  | 'hedging'
  | 'report_findings'
  | 'discuss_results'
  | 'compare_studies'
  | 'express_limitations'
  | 'write_implications'
  | 'write_abstract'
  | 'write_title'
  | 'write_keywords';

export interface FavoriteAcademicPhrase {
  id: number;
  userId: number;
  phraseKey: string;
  category: string;
  customNote: string | null;
  createdAt: string;
}

export interface ScientificWritingRevision {
  id: number;
  userId: number;
  documentId: number | null;
  documentTitle?: string | null;
  projectId: number | null;
  projectTitle?: string | null;
  action: ScientificWritingAction;
  language: SupportedLocale;
  originalText: string;
  revisedText: string;
  explanation: string;
  alternatives: string[];
  contextNote: string | null;
  modelUsed: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScientificWritingAssistResponse {
  action: ScientificWritingAction;
  language: SupportedLocale;
  originalText: string;
  revisedText: string;
  explanation: string;
  alternatives: string[];
  contextCaveat: string;
  modelUsed: string;
}

export interface PhraseAlternativesResponse {
  phraseKey: string;
  alternatives: string[];
  contextNote: string;
  modelUsed: string;
}

/* ==================== Journal Finder & Manuscript Checker ==================== */

export type JournalVerificationStatus = 'verified_openalex' | 'user_verified' | 'needs_review';
export type PublicationModel = 'gold_oa' | 'diamond_oa' | 'hybrid' | 'subscription' | 'unknown';

export interface JournalCandidate {
  openalexSourceId: string;
  title: string;
  publisher: string | null;
  issn: string | null;
  issns: string[];
  countryCode: string | null;
  websiteUrl: string | null;
  authorGuidelinesUrl: string | null;
  submissionUrl: string | null;
  subjectAreas: string[];
  openAccessPolicy: string;
  isOpenAccess: boolean | null;
  isInDoaj: boolean | null;
  publicationModel: PublicationModel;
  indexingInfo: string;
  apcUsd: number | null;
  apcSource: 'openalex' | null;
  worksCount: number | null;
  lastVerifiedAt: string;
  verificationStatus: JournalVerificationStatus;
}

export interface SavedJournal {
  id: number;
  userId: number;
  projectId: number | null;
  projectTitle?: string | null;
  documentId: number | null;
  documentTitle?: string | null;
  openalexSourceId: string | null;
  title: string;
  publisher: string | null;
  issn: string | null;
  countryCode: string | null;
  websiteUrl: string | null;
  authorGuidelinesUrl: string | null;
  submissionUrl: string | null;
  subjectAreas: string[];
  openAccessPolicy: string | null;
  isOpenAccess: boolean | null;
  isInDoaj: boolean | null;
  publicationModel: string;
  indexingInfo: string | null;
  apcUsd: number | null;
  apcSource: string | null;
  authorRequirements: string | null;
  matchRationale: string | null;
  verificationStatus: JournalVerificationStatus;
  lastVerifiedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JournalMatchSuggestion {
  journal: JournalCandidate;
  fitSummary: string;
  scopeAlignment: string;
  verifyBeforeSubmitting: string;
}

export interface JournalMatchResponse {
  suggestions: JournalMatchSuggestion[];
  disclaimer: string;
  sourceCheckedCount: number;
  modelUsed: string;
}

export type ManuscriptCheckFormat = 'docx' | 'pdf' | 'latex' | 'markdown' | 'plain_text';

export type ManuscriptCheckStatus = 'pass' | 'warning' | 'error';

export type ManuscriptCheckCategory =
  | 'title'
  | 'abstract'
  | 'keywords'
  | 'section_structure'
  | 'heading_hierarchy'
  | 'reference_formatting'
  | 'citation_consistency'
  | 'tables'
  | 'figures'
  | 'captions'
  | 'word_count'
  | 'required_declarations'
  | 'ethics_statement'
  | 'conflict_of_interest'
  | 'funding_statement'
  | 'author_contributions'
  | 'supplementary_material';

export interface ManuscriptCheckItem {
  category: ManuscriptCheckCategory;
  label: string;
  status: ManuscriptCheckStatus;
  detail: string;
  suggestion: string;
  ruleBasis: string;
}

export interface ManuscriptCheckRulesSnapshot {
  maxWords?: number | null;
  minWords?: number | null;
  maxAbstractWords?: number | null;
  minAbstractWords?: number | null;
  minKeywords?: number | null;
  maxKeywords?: number | null;
  titleMaxWords?: number | null;
}

export interface ManuscriptCheckReport {
  id: number;
  userId: number;
  projectId: number | null;
  projectTitle?: string | null;
  writingDocumentId: number | null;
  writingDocumentTitle?: string | null;
  projectDocumentId: number | null;
  projectDocumentTitle?: string | null;
  savedJournalId: number | null;
  title: string;
  publisher: string | null;
  journalName: string | null;
  manuscriptType: string;
  citationStyle: CitationStyle;
  documentFormat: ManuscriptCheckFormat;
  sourceKind: 'writing_studio' | 'my_documents' | 'manual';
  officialGuidelinesChecked: boolean;
  complianceScore: number;
  passedCount: number;
  warningCount: number;
  errorCount: number;
  wordCount: number;
  referenceCount: number;
  rulesSnapshot: ManuscriptCheckRulesSnapshot;
  checks: ManuscriptCheckItem[];
  createdAt: string;
}

export interface ProjectDocumentSummary {
  id: number;
  projectId: number;
  projectTitle: string;
  title: string;
  docType: string;
  content: string;
  updatedAt: string;
}

/* ==================== AI Research Assistant, Notifications & Admin ==================== */

export type AccountStatus = 'active' | 'suspended';

export interface AiConversation {
  id: number;
  userId: number;
  projectId: number | null;
  projectTitle?: string | null;
  title: string;
  discipline: string | null;
  language: SupportedLocale;
  messageCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AiMessage {
  id: number;
  conversationId: number;
  userId: number;
  role: 'user' | 'assistant';
  content: string;
  isSaved: boolean;
  savedDocumentId: number | null;
  modelUsed: string | null;
  createdAt: string;
}

export type NotificationType = 'system' | 'project' | 'task' | 'document' | 'template' | 'account';

export interface AppNotification {
  id: number;
  userId: number;
  type: NotificationType;
  title: string;
  body: string;
  linkPath: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AcademicTemplate {
  id: number;
  title: string;
  category: string;
  description: string;
  contentTemplate: string;
  language: SupportedLocale;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
  language: SupportedLocale;
  sortOrder: number;
  isPublished: boolean;
  updatedAt: string;
}

export interface Announcement {
  id: number;
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'release';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserRow {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  academicRole: AcademicRole;
  institutionName: string | null;
  researchDiscipline: string | null;
  preferredLocale: SupportedLocale;
  emailVerified: boolean;
  lastActiveAt: string | null;
  createdAt: string;
}

export interface AdminMetrics {
  totalUsers: number;
  activeUsers: number;
  totalProjects: number;
  totalReferences: number;
  totalDocuments: number;
  aiCallsTotal: number;
  aiCallsErrors: number;
  recentActivity: Array<{
    id: number;
    action: string;
    entityType: string;
    entityTitle: string;
    createdAt: string;
    userEmail: string | null;
  }>;
}





