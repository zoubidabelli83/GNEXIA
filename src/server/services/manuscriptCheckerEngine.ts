import {
  computeDocumentCounts,
  extractCitedReferenceIds,
  htmlToPlainText,
} from '../../utils/documentSanitizer.ts';
import type {
  CitationStyle,
  ManuscriptCheckFormat,
  ManuscriptCheckItem,
  ManuscriptCheckReport,
  ManuscriptCheckRulesSnapshot,
} from '../../types/index.ts';

export interface ReferenceCheckInput {
  id: number;
  title: string;
  authors: string | null;
  year: number | null;
  journal: string | null;
  doi: string | null;
}

export interface ManuscriptEvaluationInput {
  title: string;
  abstract?: string;
  keywords?: string;
  contentHtmlOrText: string;
  isHtml: boolean;
  manuscriptType: string;
  citationStyle: CitationStyle;
  documentFormat: ManuscriptCheckFormat;
  references: ReferenceCheckInput[];
  officialGuidelinesChecked: boolean;
  rules?: ManuscriptCheckRulesSnapshot;
}

export type ResolvedManuscriptRules = {
  minWords: number;
  maxWords: number;
  minAbstractWords: number;
  maxAbstractWords: number;
  minKeywords: number;
  maxKeywords: number;
  titleMaxWords: number;
};

export interface ManuscriptEvaluationResult {
  complianceScore: number;
  passedCount: number;
  warningCount: number;
  errorCount: number;
  wordCount: number;
  referenceCount: number;
  rulesSnapshot: ResolvedManuscriptRules;
  checks: ManuscriptCheckItem[];
}

function defaultLimitsForType(manuscriptType: string): ResolvedManuscriptRules {
  const normalized = manuscriptType.toLowerCase();
  if (normalized.includes('abstract')) {
    return {
      minWords: 120,
      maxWords: 500,
      minAbstractWords: 120,
      maxAbstractWords: 400,
      minKeywords: 3,
      maxKeywords: 8,
      titleMaxWords: 20,
    };
  }
  if (normalized.includes('conference')) {
    return {
      minWords: 1500,
      maxWords: 6000,
      minAbstractWords: 100,
      maxAbstractWords: 300,
      minKeywords: 3,
      maxKeywords: 7,
      titleMaxWords: 20,
    };
  }
  if (normalized.includes('thesis') || normalized.includes('dissertation')) {
    return {
      minWords: 5000,
      maxWords: 100000,
      minAbstractWords: 150,
      maxAbstractWords: 500,
      minKeywords: 3,
      maxKeywords: 10,
      titleMaxWords: 25,
    };
  }
  if (normalized.includes('review')) {
    return {
      minWords: 2500,
      maxWords: 12000,
      minAbstractWords: 150,
      maxAbstractWords: 350,
      minKeywords: 3,
      maxKeywords: 8,
      titleMaxWords: 22,
    };
  }
  return {
    minWords: 2000,
    maxWords: 8500,
    minAbstractWords: 150,
    maxAbstractWords: 300,
    minKeywords: 3,
    maxKeywords: 7,
    titleMaxWords: 20,
  };
}

function countWords(text: string): number {
  const compact = text.trim().replace(/\s+/g, ' ');
  return compact ? compact.split(/\s+/).filter(Boolean).length : 0;
}

function extractHeadings(source: string, isHtml: boolean): Array<{ level: number; text: string }> {
  const headings: Array<{ level: number; text: string }> = [];
  if (isHtml) {
    const re = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(source)) !== null) {
      headings.push({
        level: Number.parseInt(m[1]!, 10),
        text: htmlToPlainText(m[2]!).trim(),
      });
    }
    return headings;
  }

  for (const rawLine of source.split(/\r?\n/)) {
    const md = /^(#{1,6})\s+(.+)$/.exec(rawLine.trim());
    if (md) {
      headings.push({ level: md[1]!.length, text: md[2]!.trim() });
    }
  }
  return headings;
}

function extractInlineSection(plainText: string, sectionNames: string[]): string | null {
  const pattern = sectionNames.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const re = new RegExp(
    `(?:^|\\n)\\s*(?:#+\\s*)?(?:\\d+\\.?\\s*)?(?:${pattern})\\s*:?\\s*\\n([\\s\\S]{10,3000}?)(?=\\n\\s*(?:#+\\s*)?(?:\\d+\\.?\\s*)?(?:introduction|background|keywords?|methods?|methodology|results?|discussion|conclusion|references|bibliography|acknowledgements?|declarations?|ethics|funding|conflict)|$)`,
    'i',
  );
  const m = re.exec(plainText);
  return m?.[1]?.trim() ?? null;
}

function extractInlineKeywords(plainText: string): string[] {
  const m = /(?:^|\n)\s*(?:keywords?|key\s*words|mots[- ]cl[ée]s|الكلمات المفتاحية)\s*:\s*([^\n]{2,400})/i.exec(
    plainText,
  );
  if (!m?.[1]) return [];
  return m[1]
    .split(/[,;•|]/)
    .map((k) => k.trim())
    .filter(Boolean);
}

/**
 * Evaluates a manuscript deterministically across all 17 required categories.
 * Never claims official journal compliance unless officialGuidelinesChecked is true.
 */
export function evaluateManuscript(input: ManuscriptEvaluationInput): ManuscriptEvaluationResult {
  const defaults = defaultLimitsForType(input.manuscriptType);
  const rulesSnapshot: ResolvedManuscriptRules = {
    minWords: input.rules?.minWords ?? defaults.minWords,
    maxWords: input.rules?.maxWords ?? defaults.maxWords,
    minAbstractWords: input.rules?.minAbstractWords ?? defaults.minAbstractWords,
    maxAbstractWords: input.rules?.maxAbstractWords ?? defaults.maxAbstractWords,
    minKeywords: input.rules?.minKeywords ?? defaults.minKeywords,
    maxKeywords: input.rules?.maxKeywords ?? defaults.maxKeywords,
    titleMaxWords: input.rules?.titleMaxWords ?? defaults.titleMaxWords,
  };

  const plainText = input.isHtml
    ? computeDocumentCounts(input.contentHtmlOrText).plainText
    : input.contentHtmlOrText.trim();
  const lower = plainText.toLowerCase();
  const totalWords = countWords(plainText);
  const headings = extractHeadings(input.contentHtmlOrText, input.isHtml);
  const headingTextLower = headings.map((h) => h.text.toLowerCase()).join(' | ');
  const citedIds = input.isHtml ? extractCitedReferenceIds(input.contentHtmlOrText) : [];
  const guidelinePrefix = input.officialGuidelinesChecked
    ? 'User-supplied journal guidelines'
    : 'General academic rule (official journal instructions not verified)';

  const checks: ManuscriptCheckItem[] = [];

  // 1. Title requirements
  const titleWords = countWords(input.title);
  if (titleWords === 0) {
    checks.push({
      category: 'title',
      label: 'Title requirements',
      status: 'error',
      detail: 'No manuscript title was provided.',
      suggestion: 'Add a concise, informative title reflecting the study scope and design.',
      ruleBasis: `${guidelinePrefix}: non-empty title up to ${rulesSnapshot.titleMaxWords} words.`,
    });
  } else if (titleWords > rulesSnapshot.titleMaxWords) {
    checks.push({
      category: 'title',
      label: 'Title requirements',
      status: 'warning',
      detail: `Title contains ${titleWords} words (recommended max: ${rulesSnapshot.titleMaxWords}).`,
      suggestion: 'Trim redundant phrasing so the title stays focused and searchable.',
      ruleBasis: `${guidelinePrefix}: <= ${rulesSnapshot.titleMaxWords} words.`,
    });
  } else if (titleWords < 3) {
    checks.push({
      category: 'title',
      label: 'Title requirements',
      status: 'warning',
      detail: `Title is very short (${titleWords} words).`,
      suggestion: 'Consider specifying the population, method, or core variable studied.',
      ruleBasis: `${guidelinePrefix}: 3–${rulesSnapshot.titleMaxWords} words.`,
    });
  } else {
    checks.push({
      category: 'title',
      label: 'Title requirements',
      status: 'pass',
      detail: `Title length is ${titleWords} words (within 3–${rulesSnapshot.titleMaxWords}).`,
      suggestion: 'Confirm no unapproved abbreviations or brand names appear in the title.',
      ruleBasis: `${guidelinePrefix}: 3–${rulesSnapshot.titleMaxWords} words.`,
    });
  }

  // 2. Abstract length
  const abstractText =
    input.abstract?.trim() || extractInlineSection(plainText, ['abstract', 'résumé', 'الملخص']) || '';
  const abstractWords = countWords(abstractText);
  if (abstractWords === 0) {
    checks.push({
      category: 'abstract',
      label: 'Abstract length',
      status: 'error',
      detail: 'No abstract section or abstract text was detected.',
      suggestion: 'Include an Abstract covering background, objective, methods, main findings, and conclusion.',
      ruleBasis: `${guidelinePrefix}: ${rulesSnapshot.minAbstractWords}–${rulesSnapshot.maxAbstractWords} words.`,
    });
  } else if (abstractWords < rulesSnapshot.minAbstractWords) {
    checks.push({
      category: 'abstract',
      label: 'Abstract length',
      status: 'warning',
      detail: `Abstract is ${abstractWords} words (below target minimum ${rulesSnapshot.minAbstractWords}).`,
      suggestion: 'Briefly add key method details, sample context, or principal takeaways.',
      ruleBasis: `${guidelinePrefix}: ${rulesSnapshot.minAbstractWords}–${rulesSnapshot.maxAbstractWords} words.`,
    });
  } else if (abstractWords > rulesSnapshot.maxAbstractWords) {
    checks.push({
      category: 'abstract',
      label: 'Abstract length',
      status: 'warning',
      detail: `Abstract is ${abstractWords} words (exceeds target maximum ${rulesSnapshot.maxAbstractWords}).`,
      suggestion: 'Condense background context so the abstract fits typical journal limits.',
      ruleBasis: `${guidelinePrefix}: ${rulesSnapshot.minAbstractWords}–${rulesSnapshot.maxAbstractWords} words.`,
    });
  } else {
    checks.push({
      category: 'abstract',
      label: 'Abstract length',
      status: 'pass',
      detail: `Abstract length is ${abstractWords} words (within ${rulesSnapshot.minAbstractWords}–${rulesSnapshot.maxAbstractWords}).`,
      suggestion: 'Verify whether the target journal requires a structured abstract.',
      ruleBasis: `${guidelinePrefix}: ${rulesSnapshot.minAbstractWords}–${rulesSnapshot.maxAbstractWords} words.`,
    });
  }

  // 3. Keywords
  const kwList = input.keywords?.trim()
    ? input.keywords
        .split(/[,;•|]/)
        .map((k) => k.trim())
        .filter(Boolean)
    : extractInlineKeywords(plainText);
  if (kwList.length === 0) {
    checks.push({
      category: 'keywords',
      label: 'Keywords',
      status: 'error',
      detail: 'No keywords line or list was detected.',
      suggestion: `Add ${rulesSnapshot.minKeywords}–${rulesSnapshot.maxKeywords} specific indexing keywords separated by commas or semicolons.`,
      ruleBasis: `${guidelinePrefix}: ${rulesSnapshot.minKeywords}–${rulesSnapshot.maxKeywords} keywords.`,
    });
  } else if (kwList.length < rulesSnapshot.minKeywords || kwList.length > rulesSnapshot.maxKeywords) {
    checks.push({
      category: 'keywords',
      label: 'Keywords',
      status: 'warning',
      detail: `Detected ${kwList.length} keywords (target: ${rulesSnapshot.minKeywords}–${rulesSnapshot.maxKeywords}).`,
      suggestion: 'Adjust the keyword count and prefer standard field terminology (e.g., MeSH where relevant).',
      ruleBasis: `${guidelinePrefix}: ${rulesSnapshot.minKeywords}–${rulesSnapshot.maxKeywords} keywords.`,
    });
  } else {
    checks.push({
      category: 'keywords',
      label: 'Keywords',
      status: 'pass',
      detail: `Detected ${kwList.length} keywords (within ${rulesSnapshot.minKeywords}–${rulesSnapshot.maxKeywords}).`,
      suggestion: 'Avoid duplicating words already prominent in the title when journal guidelines discourage it.',
      ruleBasis: `${guidelinePrefix}: ${rulesSnapshot.minKeywords}–${rulesSnapshot.maxKeywords} keywords.`,
    });
  }

  // 4. Section structure (IMRaD / review essentials)
  const isReview = input.manuscriptType.toLowerCase().includes('review');
  const expectedSections = isReview
    ? ['introduction', 'method', 'result', 'discussion', 'conclusion']
    : ['introduction', 'method', 'result', 'discussion', 'conclusion'];
  const combinedHaystack = `${headingTextLower}\n${lower}`;
  const foundSections = expectedSections.filter((s) => combinedHaystack.includes(s));
  const missingSections = expectedSections.filter((s) => !combinedHaystack.includes(s));
  if (missingSections.length === 0) {
    checks.push({
      category: 'section_structure',
      label: 'Section structure',
      status: 'pass',
      detail: 'All core academic sections detected (Introduction, Methods, Results, Discussion, Conclusion).',
      suggestion: 'Confirm section naming and ordering match the target journal template.',
      ruleBasis: `${guidelinePrefix}: core IMRaD section coverage.`,
    });
  } else if (foundSections.length >= 3) {
    checks.push({
      category: 'section_structure',
      label: 'Section structure',
      status: 'warning',
      detail: `Found ${foundSections.length}/5 standard sections; missing keyword cue(s): ${missingSections.join(', ')}.`,
      suggestion: `Add or clearly label the missing section(s): ${missingSections.join(', ')}.`,
      ruleBasis: `${guidelinePrefix}: core IMRaD section coverage.`,
    });
  } else {
    checks.push({
      category: 'section_structure',
      label: 'Section structure',
      status: 'error',
      detail: `Only ${foundSections.length}/5 standard sections detected.`,
      suggestion: 'Organize the manuscript with explicit headings (Introduction, Methods, Results, Discussion, Conclusion).',
      ruleBasis: `${guidelinePrefix}: core IMRaD section coverage.`,
    });
  }

  // 5. Heading hierarchy
  let skippedJump = false;
  for (let i = 1; i < headings.length; i += 1) {
    if (headings[i]!.level - headings[i - 1]!.level > 1) {
      skippedJump = true;
      break;
    }
  }
  if (headings.length === 0) {
    checks.push({
      category: 'heading_hierarchy',
      label: 'Heading hierarchy',
      status: 'warning',
      detail: 'No structured headings (H1–H4 or Markdown #) were detected.',
      suggestion: 'Apply proper heading styles rather than bold-only lines for accessibility and journal import.',
      ruleBasis: 'Explicit rule: use sequential heading levels without skipping tiers.',
    });
  } else if (skippedJump) {
    checks.push({
      category: 'heading_hierarchy',
      label: 'Heading hierarchy',
      status: 'warning',
      detail: `Found ${headings.length} headings, but at least one level jumps more than one tier (e.g., H1 to H3).`,
      suggestion: 'Adjust heading levels sequentially (H1 -> H2 -> H3).',
      ruleBasis: 'Explicit rule: consecutive heading levels must not skip tiers.',
    });
  } else {
    checks.push({
      category: 'heading_hierarchy',
      label: 'Heading hierarchy',
      status: 'pass',
      detail: `${headings.length} structured heading(s) follow sequential nesting order.`,
      suggestion: 'Keep section numbering consistent if required by your target journal.',
      ruleBasis: 'Explicit rule: consecutive heading levels must not skip tiers.',
    });
  }

  // 6. Reference formatting
  const refs = input.references;
  const incompleteRefs = refs.filter(
    (r) => !r.authors?.trim() || !r.year || !r.title?.trim() || (!r.journal?.trim() && !r.doi?.trim()),
  );
  if (refs.length === 0) {
    checks.push({
      category: 'reference_formatting',
      label: 'Reference formatting',
      status: 'warning',
      detail: 'No saved references are linked from the Reference Manager for this check.',
      suggestion: `Attach or import references in Reference Manager and verify ${input.citationStyle.toUpperCase()} formatting.`,
      ruleBasis: `Citation style check (${input.citationStyle.toUpperCase()}): metadata completeness.`,
    });
  } else if (incompleteRefs.length > 0) {
    checks.push({
      category: 'reference_formatting',
      label: 'Reference formatting',
      status: 'warning',
      detail: `${incompleteRefs.length} of ${refs.length} linked reference(s) are missing author, year, journal, or DOI metadata.`,
      suggestion: `Complete missing fields in Reference Manager before finalizing your ${input.citationStyle.toUpperCase()} bibliography.`,
      ruleBasis: `Citation style check (${input.citationStyle.toUpperCase()}): required metadata fields.`,
    });
  } else {
    checks.push({
      category: 'reference_formatting',
      label: 'Reference formatting',
      status: 'pass',
      detail: `All ${refs.length} linked reference(s) contain core ${input.citationStyle.toUpperCase()} metadata (author, year, title, venue/DOI).`,
      suggestion: 'Spot-check italics, punctuation, and DOI links in the exported bibliography.',
      ruleBasis: `Citation style check (${input.citationStyle.toUpperCase()}): required metadata fields.`,
    });
  }

  // 7. Citation consistency
  const hasBibSection = /\b(references|bibliography|works cited|références|المراجع)\b/i.test(plainText);
  const inlineNumericCites = (plainText.match(/\[\d+(?:\s*[-–,]\s*\d+)*\]/g) ?? []).length;
  const inlineAuthorYearCites = (plainText.match(/\([A-Z][A-Za-zÀ-ÿ'-]+(?:\s+et\s+al\.)?,?\s*\d{4}[a-z]?\)/g) ?? []).length;
  const totalInlineCites = Math.max(citedIds.length, inlineNumericCites + inlineAuthorYearCites);
  const missingFromLibrary =
    citedIds.length > 0
      ? citedIds.filter((id) => !refs.some((r) => r.id === id))
      : [];

  if (missingFromLibrary.length > 0) {
    checks.push({
      category: 'citation_consistency',
      label: 'Citation consistency',
      status: 'error',
      detail: `${missingFromLibrary.length} embedded citation marker(s) do not match a reference in your library.`,
      suggestion: 'Re-link or restore the missing references in Reference Manager and regenerate the bibliography.',
      ruleBasis: 'Explicit rule: every embedded citation must resolve to a saved reference record.',
    });
  } else if (totalInlineCites > 0 && !hasBibSection) {
    checks.push({
      category: 'citation_consistency',
      label: 'Citation consistency',
      status: 'warning',
      detail: `Detected ${totalInlineCites} in-text citation(s), but no References/Bibliography section heading was found.`,
      suggestion: 'Insert the bibliography at the end of the manuscript (Writing Studio can insert it automatically).',
      ruleBasis: 'Explicit rule: in-text citations require a matching bibliography section.',
    });
  } else if (totalInlineCites === 0 && refs.length > 0) {
    checks.push({
      category: 'citation_consistency',
      label: 'Citation consistency',
      status: 'warning',
      detail: `${refs.length} reference(s) are linked, but no in-text citation patterns were detected in the manuscript text.`,
      suggestion: 'Cite each listed source in the body text so references reconcile cleanly.',
      ruleBasis: 'Explicit rule: listed references should correspond to in-text citations.',
    });
  } else if (totalInlineCites > 0) {
    checks.push({
      category: 'citation_consistency',
      label: 'Citation consistency',
      status: 'pass',
      detail: `Detected ${totalInlineCites} in-text citation(s) alongside a reference section with no unresolved IDs.`,
      suggestion: `Verify ordering (${input.citationStyle === 'ieee' || input.citationStyle === 'vancouver' ? 'numeric appearance order' : 'alphabetical by author'}).`,
      ruleBasis: 'Explicit rule: bidirectional citation–bibliography alignment.',
    });
  } else {
    checks.push({
      category: 'citation_consistency',
      label: 'Citation consistency',
      status: 'warning',
      detail: 'No in-text citations or bibliography section were detected.',
      suggestion: 'Add scholarly citations from Reference Manager to support claims.',
      ruleBasis: 'Explicit rule: bidirectional citation–bibliography alignment.',
    });
  }

  // 8. Tables
  const tableTagCount = input.isHtml
    ? (input.contentHtmlOrText.match(/<table\b/gi) ?? []).length
    : (plainText.match(/^\|.+\|\s*$/gm) ?? []).length > 0
      ? 1
      : 0;
  const tableMentions = (plainText.match(/\btable\s+\d+\b|\btableau\s+\d+\b|الجدول\s+\d+/gi) ?? []).length;
  if (tableTagCount > 0 && tableMentions === 0) {
    checks.push({
      category: 'tables',
      label: 'Tables',
      status: 'warning',
      detail: `Found ${tableTagCount} embedded table(s), but no numbered "Table N" reference in the text.`,
      suggestion: 'Number every table sequentially and cite it inside the body text.',
      ruleBasis: 'Explicit rule: embedded tables must be referenced in prose.',
    });
  } else if (tableMentions > 0 && tableTagCount === 0) {
    checks.push({
      category: 'tables',
      label: 'Tables',
      status: 'warning',
      detail: `Text mentions table(s) (${tableMentions} mention(s)), but no embedded table was found in this draft.`,
      suggestion: 'Verify whether tables are attached as separate files or insert them into the manuscript.',
      ruleBasis: 'Explicit rule: text table callouts must match included tables.',
    });
  } else {
    checks.push({
      category: 'tables',
      label: 'Tables',
      status: 'pass',
      detail:
        tableTagCount > 0
          ? `Found ${tableTagCount} embedded table(s) with ${tableMentions} in-text callout(s).`
          : 'No table mismatches detected.',
      suggestion: 'Confirm editable table format and footnote clarity before submission.',
      ruleBasis: 'Explicit rule: embedded tables and text callouts must align.',
    });
  }

  // 9. Figures
  const figureMentions = (plainText.match(/\b(?:fig(?:ure)?\.?\s*\d+)\b|الشكل\s+\d+/gi) ?? []).length;
  const imgTagCount = input.isHtml ? (input.contentHtmlOrText.match(/<img\b/gi) ?? []).length : 0;
  if (figureMentions > 0 && imgTagCount === 0) {
    checks.push({
      category: 'figures',
      label: 'Figures',
      status: 'warning',
      detail: `Found ${figureMentions} figure callout(s) in prose, with no inline image embedded in this text.`,
      suggestion: 'Ensure high-resolution figure files (300+ DPI where required) are uploaded separately in the submission system.',
      ruleBasis: 'Explicit rule: figure callouts should correspond to supplied figure files.',
    });
  } else {
    checks.push({
      category: 'figures',
      label: 'Figures',
      status: 'pass',
      detail:
        imgTagCount > 0
          ? `Detected ${imgTagCount} embedded image(s) and ${figureMentions} figure callout(s).`
          : 'No unresolved figure callouts detected.',
      suggestion: 'Check journal DPI, color-blind accessibility, and vector/TIFF format rules.',
      ruleBasis: 'Explicit rule: figure callouts should correspond to supplied figure files.',
    });
  }

  // 10. Captions
  const captionPatternMatches = (
    plainText.match(/(?:^|\n)\s*(?:table|tableau|figure|fig\.|الجدول|الشكل)\s+\d+\s*[:.\-–]/gi) ?? []
  ).length;
  if ((tableTagCount > 0 || imgTagCount > 0 || figureMentions > 0) && captionPatternMatches === 0) {
    checks.push({
      category: 'captions',
      label: 'Captions',
      status: 'warning',
      detail: 'Tables or figures are referenced, but no standalone captions (e.g., "Figure 1:" or "Table 1:") were detected.',
      suggestion: 'Add descriptive, self-contained captions above tables and below figures (or per journal style).',
      ruleBasis: 'Explicit rule: tables and figures require numbered captions.',
    });
  } else {
    checks.push({
      category: 'captions',
      label: 'Captions',
      status: 'pass',
      detail:
        captionPatternMatches > 0
          ? `Detected ${captionPatternMatches} numbered table/figure caption(s).`
          : 'No missing table/figure captions detected.',
      suggestion: 'Define all abbreviations used inside each caption.',
      ruleBasis: 'Explicit rule: tables and figures require numbered captions.',
    });
  }

  // 11. Word count
  if (totalWords < rulesSnapshot.minWords) {
    checks.push({
      category: 'word_count',
      label: 'Word count',
      status: 'warning',
      detail: `Document word count is ${totalWords.toLocaleString()} (below target minimum ${rulesSnapshot.minWords.toLocaleString()}).`,
      suggestion: 'Expand analysis, context, or discussion if a full-length submission is intended.',
      ruleBasis: `${guidelinePrefix}: ${rulesSnapshot.minWords.toLocaleString()}–${rulesSnapshot.maxWords.toLocaleString()} words.`,
    });
  } else if (totalWords > rulesSnapshot.maxWords) {
    checks.push({
      category: 'word_count',
      label: 'Word count',
      status: 'warning',
      detail: `Document word count is ${totalWords.toLocaleString()} (above target maximum ${rulesSnapshot.maxWords.toLocaleString()}).`,
      suggestion: 'Trim repetitive prose or move secondary material into Supplementary Material.',
      ruleBasis: `${guidelinePrefix}: ${rulesSnapshot.minWords.toLocaleString()}–${rulesSnapshot.maxWords.toLocaleString()} words.`,
    });
  } else {
    checks.push({
      category: 'word_count',
      label: 'Word count',
      status: 'pass',
      detail: `Document word count is ${totalWords.toLocaleString()} (within ${rulesSnapshot.minWords.toLocaleString()}–${rulesSnapshot.maxWords.toLocaleString()}).`,
      suggestion: 'Confirm whether the journal counts references, tables, and abstract in the word limit.',
      ruleBasis: `${guidelinePrefix}: ${rulesSnapshot.minWords.toLocaleString()}–${rulesSnapshot.maxWords.toLocaleString()} words.`,
    });
  }

  // 12–17. Declarations & Governance Statements
  const checkStatement = (
    category: ManuscriptCheckItem['category'],
    label: string,
    regex: RegExp,
    missingStatus: 'warning' | 'error',
    presentDetail: string,
    missingDetail: string,
    suggestion: string,
  ) => {
    if (regex.test(plainText)) {
      checks.push({
        category,
        label,
        status: 'pass',
        detail: presentDetail,
        suggestion: 'Verify exact wording matches the target journal’s required disclosure template.',
        ruleBasis: `${guidelinePrefix}: presence check for ${label.toLowerCase()}.`,
      });
    } else {
      checks.push({
        category,
        label,
        status: missingStatus,
        detail: missingDetail,
        suggestion,
        ruleBasis: `${guidelinePrefix}: presence check for ${label.toLowerCase()}.`,
      });
    }
  };

  const ethicsHit = /\b(ethic(?:s|al)\s+(?:approval|statement|committee|review|clearance)|irb|institutional review board|informed consent|helsinki|éthique|أخلاقيات)\b/i.test(plainText);
  const coiHit = /\b(conflict(?:s)? of interest|competing interest(?:s)?|no competing|conflit d['’]int[ée]r[êe]t|تضارب المصالح)\b/i.test(plainText);
  const fundingHit = /\b(funding|funded by|grant\s+(?:no|number|#)|financial support|no external funding|financement|التمويل)\b/i.test(plainText);
  const contribHit = /\b(author contribution(?:s)?|credit|conceptualization|writing\s*[–-]\s*original draft|contribution(?:s)? des auteurs|مساهمات المؤلفين)\b/i.test(plainText);
  const suppHit = /\b(supplementary\s+(?:material|information|file|data|table|figure)|online resource|appendix|annexe|ملحق|مواد تكميلية)\b/i.test(plainText);

  const declarationsPresent = [ethicsHit, coiHit, fundingHit, contribHit].filter(Boolean).length;
  checks.push({
    category: 'required_declarations',
    label: 'Required declarations',
    status: declarationsPresent === 4 ? 'pass' : declarationsPresent >= 2 ? 'warning' : 'error',
    detail: `Found ${declarationsPresent}/4 core declaration statements (ethics, conflict of interest, funding, author contributions).`,
    suggestion: 'Add a dedicated "Declarations" section before References covering all statements required by your journal.',
    ruleBasis: `${guidelinePrefix}: 4 core scholarly disclosure statements.`,
  });

  checkStatement(
    'ethics_statement',
    'Ethics statement',
    /(ethic(?:s|al)\s+(?:approval|statement|committee|review|clearance)|irb|institutional review board|informed consent|helsinki|éthique|أخلاقيات)/i,
    'warning',
    'Ethics / IRB / consent wording detected in the manuscript.',
    'No ethics approval or informed-consent statement detected.',
    'State IRB approval number/body and consent process, or explicitly note why ethical review was not applicable.',
  );

  checkStatement(
    'conflict_of_interest',
    'Conflict of interest',
    /(conflict(?:s)? of interest|competing interest(?:s)?|no competing|conflit d['’]int[ée]r[êe]t|تضارب المصالح)/i,
    'warning',
    'Conflict / competing interest disclosure detected.',
    'No conflict-of-interest statement detected.',
    'Include a competing-interests disclosure (e.g., "The authors declare no competing interests.").',
  );

  checkStatement(
    'funding_statement',
    'Funding statement',
    /(funding|funded by|grant\s+(?:no|number|#)|financial support|no external funding|financement|التمويل)/i,
    'warning',
    'Funding / grant acknowledgement detected.',
    'No funding statement detected.',
    'List funding agencies and grant numbers, or state that the research received no external funding.',
  );

  checkStatement(
    'author_contributions',
    'Author contributions',
    /(author contribution(?:s)?|credit|conceptualization|writing\s*[–-]\s*original draft|contribution(?:s)? des auteurs|مساهمات المؤلفين)/i,
    'warning',
    'Author contribution wording detected.',
    'No author contributions statement detected.',
    'Add a CRediT-style author contribution statement describing each author’s role.',
  );

  // 17. Supplementary material
  checks.push({
    category: 'supplementary_material',
    label: 'Supplementary material',
    status: 'pass',
    detail: suppHit
      ? 'References to supplementary material or appendices were detected.'
      : 'No supplementary material references detected (optional unless required by the journal).',
    suggestion: suppHit
      ? 'Confirm each cited supplementary file is labeled consistently and uploaded with the submission.'
      : 'If you have extended tables, instruments, or code, cite them clearly as Supplementary Material.',
    ruleBasis: 'Explicit rule: optional item; check consistency if supplementary files are referenced.',
  });

  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const warningCount = checks.filter((c) => c.status === 'warning').length;
  const errorCount = checks.filter((c) => c.status === 'error').length;
  const rawScore = ((passedCount * 1.0 + warningCount * 0.5) / checks.length) * 100;
  const complianceScore = Math.round(rawScore);

  return {
    complianceScore,
    passedCount,
    warningCount,
    errorCount,
    wordCount: totalWords,
    referenceCount: refs.length,
    rulesSnapshot,
    checks,
  };
}

export function buildManuscriptCheckMarkdownReport(report: ManuscriptCheckReport): string {
  const complianceNote = report.officialGuidelinesChecked
    ? 'Checked against user-entered journal guideline limits.'
    : 'General academic readiness check ONLY — official journal instructions have NOT been fetched or verified.';

  const lines = [
    `# Manuscript Readiness Report: ${report.title}`,
    '',
    `- **Generated**: ${new Date(report.createdAt).toISOString().slice(0, 10)}`,
    `- **Publisher**: ${report.publisher ?? 'Not specified'}`,
    `- **Journal**: ${report.journalName ?? 'General academic profile'}`,
    `- **Manuscript Type**: ${report.manuscriptType}`,
    `- **Citation Style**: ${report.citationStyle.toUpperCase()}`,
    `- **Document Format**: ${report.documentFormat.toUpperCase()}`,
    `- **Word Count**: ${report.wordCount.toLocaleString()}`,
    `- **Linked References**: ${report.referenceCount}`,
    `- **Rule-Based Score**: ${report.complianceScore}/100 (${report.passedCount} passed · ${report.warningCount} warnings · ${report.errorCount} errors)`,
    '',
    `> **Compliance Notice**: ${complianceNote}`,
    '',
    '## Detailed Checks',
    '',
  ];

  for (const item of report.checks) {
    const icon = item.status === 'pass' ? 'PASS' : item.status === 'warning' ? 'WARNING' : 'ERROR';
    lines.push(`### [${icon}] ${item.label}`);
    lines.push(`- **Finding**: ${item.detail}`);
    lines.push(`- **Suggested action**: ${item.suggestion}`);
    lines.push(`- **Rule basis**: ${item.ruleBasis}`);
    lines.push('');
  }

  return lines.join('\n');
}
