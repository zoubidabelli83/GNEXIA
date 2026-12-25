export type BooleanOperator = 'AND' | 'OR' | 'NOT';

export type SearchStrategyField =
  | 'ALL'
  | 'TITLE'
  | 'ABSTRACT'
  | 'AUTHOR'
  | 'KEYWORD'
  | 'JOURNAL'
  | 'DOI'
  | 'YEAR';

export interface SearchQueryClause {
  operator: BooleanOperator;
  field: SearchStrategyField;
  term: string;
  exactPhrase: boolean;
  openParen: boolean;
  closeParen: boolean;
}

export interface ScreeningRecordLike {
  id: number;
  sourceDatabase: string;
  isDuplicate: boolean;
  currentStage: 'retrieved' | 'duplicate' | 'title' | 'abstract' | 'full_text' | 'included' | 'excluded';
  titleDecision: 'pending' | 'include' | 'exclude' | 'maybe';
  titleReason: string | null;
  abstractDecision: 'pending' | 'include' | 'exclude' | 'maybe';
  abstractReason: string | null;
  fullTextDecision: 'pending' | 'include' | 'exclude' | 'maybe';
  fullTextReason: string | null;
  finalDecision: 'pending' | 'include' | 'exclude' | 'maybe';
}

export interface PrismaStats {
  identifiedTotal: number;
  byDatabase: Record<string, number>;
  duplicatesRemoved: number;
  recordsScreened: number;
  titleExcluded: number;
  titlePending: number;
  titleMaybe: number;
  abstractScreened: number;
  abstractExcluded: number;
  abstractPending: number;
  abstractMaybe: number;
  recordsExcludedAtScreening: number;
  fullTextAssessed: number;
  fullTextExcluded: number;
  fullTextPending: number;
  fullTextMaybe: number;
  fullTextExclusionReasons: Record<string, number>;
  studiesIncluded: number;
  studiesExcludedTotal: number;
  awaitingDecision: number;
  checks: {
    identificationBalances: boolean;
    screeningBalances: boolean;
    outcomeBalances: boolean;
  };
}

/**
 * Pure deterministic stage resolver from authoritative user screening decisions.
 * Never allows AI suggestions to affect stage or final inclusion/exclusion.
 */
export function deriveStageFromDecisions(input: {
  isDuplicate: boolean;
  titleDecision: 'pending' | 'include' | 'exclude' | 'maybe';
  abstractDecision: 'pending' | 'include' | 'exclude' | 'maybe';
  fullTextDecision: 'pending' | 'include' | 'exclude' | 'maybe';
  finalDecision: 'pending' | 'include' | 'exclude' | 'maybe';
}): {
  currentStage: ScreeningRecordLike['currentStage'];
  finalDecision: ScreeningRecordLike['finalDecision'];
} {
  if (input.isDuplicate) {
    return { currentStage: 'duplicate', finalDecision: 'exclude' };
  }

  if (input.fullTextDecision === 'include') {
    return { currentStage: 'included', finalDecision: 'include' };
  }
  if (input.fullTextDecision === 'exclude') {
    return { currentStage: 'excluded', finalDecision: 'exclude' };
  }
  if (input.fullTextDecision === 'maybe') {
    return { currentStage: 'full_text', finalDecision: 'maybe' };
  }

  if (input.abstractDecision === 'exclude') {
    return { currentStage: 'excluded', finalDecision: 'exclude' };
  }
  if (input.abstractDecision === 'include') {
    return { currentStage: 'full_text', finalDecision: 'pending' };
  }
  if (input.abstractDecision === 'maybe') {
    return { currentStage: 'abstract', finalDecision: 'maybe' };
  }

  if (input.titleDecision === 'exclude') {
    return { currentStage: 'excluded', finalDecision: 'exclude' };
  }
  if (input.titleDecision === 'include') {
    return { currentStage: 'abstract', finalDecision: 'pending' };
  }
  if (input.titleDecision === 'maybe') {
    return { currentStage: 'title', finalDecision: 'maybe' };
  }

  return { currentStage: 'retrieved', finalDecision: 'pending' };
}

/**
 * Computes exact PRISMA 2020 flow counts directly from real database records.
 * Zero invented or estimated numbers. Every stage reconciles strictly to record counts.
 */
export function computePrismaStats(records: ScreeningRecordLike[]): PrismaStats {
  const byDatabase: Record<string, number> = {};
  const fullTextExclusionReasons: Record<string, number> = {};

  let duplicatesRemoved = 0;
  let titleExcluded = 0;
  let titlePending = 0;
  let titleMaybe = 0;
  let abstractScreened = 0;
  let abstractExcluded = 0;
  let abstractPending = 0;
  let abstractMaybe = 0;
  let fullTextAssessed = 0;
  let fullTextExcluded = 0;
  let fullTextPending = 0;
  let fullTextMaybe = 0;
  let studiesIncluded = 0;

  for (const r of records) {
    const dbKey = (r.sourceDatabase || 'manual').trim() || 'manual';
    byDatabase[dbKey] = (byDatabase[dbKey] ?? 0) + 1;

    if (r.isDuplicate) {
      duplicatesRemoved += 1;
      continue;
    }

    // Mutually exclusive outcome partition for non-duplicate records:
    // 1. Excluded at full text
    if (r.fullTextDecision === 'exclude') {
      abstractScreened += 1;
      fullTextAssessed += 1;
      fullTextExcluded += 1;
      const reason = r.fullTextReason?.trim() || 'Reason not recorded';
      fullTextExclusionReasons[reason] = (fullTextExclusionReasons[reason] ?? 0) + 1;
      continue;
    }

    // 2. Included at full text
    if (r.fullTextDecision === 'include' || r.currentStage === 'included') {
      abstractScreened += 1;
      fullTextAssessed += 1;
      studiesIncluded += 1;
      continue;
    }

    // 3. Maybe / awaiting at full text
    if (r.abstractDecision === 'include' || r.fullTextDecision === 'maybe' || r.currentStage === 'full_text') {
      abstractScreened += 1;
      fullTextAssessed += 1;
      if (r.fullTextDecision === 'maybe') {
        fullTextMaybe += 1;
      } else {
        fullTextPending += 1;
      }
      continue;
    }

    // 4. Excluded at abstract
    if (r.abstractDecision === 'exclude') {
      abstractScreened += 1;
      abstractExcluded += 1;
      continue;
    }

    // 5. Pending or maybe at abstract (passed title)
    if (r.titleDecision === 'include' || r.abstractDecision === 'maybe' || r.currentStage === 'abstract') {
      abstractScreened += 1;
      if (r.abstractDecision === 'maybe') {
        abstractMaybe += 1;
      } else {
        abstractPending += 1;
      }
      continue;
    }

    // 6. Excluded at title
    if (r.titleDecision === 'exclude') {
      titleExcluded += 1;
      continue;
    }

    // 7. Maybe or pending at title / retrieved
    if (r.titleDecision === 'maybe') {
      titleMaybe += 1;
    } else {
      titlePending += 1;
    }
  }

  const identifiedTotal = records.length;
  const recordsScreened = identifiedTotal - duplicatesRemoved;
  const recordsExcludedAtScreening = titleExcluded + abstractExcluded;
  const studiesExcludedTotal = recordsExcludedAtScreening + fullTextExcluded;
  const awaitingDecision =
    titlePending + titleMaybe + abstractPending + abstractMaybe + fullTextPending + fullTextMaybe;

  return {
    identifiedTotal,
    byDatabase,
    duplicatesRemoved,
    recordsScreened,
    titleExcluded,
    titlePending,
    titleMaybe,
    abstractScreened,
    abstractExcluded,
    abstractPending,
    abstractMaybe,
    recordsExcludedAtScreening,
    fullTextAssessed,
    fullTextExcluded,
    fullTextPending,
    fullTextMaybe,
    fullTextExclusionReasons,
    studiesIncluded,
    studiesExcludedTotal,
    awaitingDecision,
    checks: {
      identificationBalances: identifiedTotal === duplicatesRemoved + recordsScreened,
      screeningBalances:
        recordsScreened === titleExcluded + titlePending + titleMaybe + abstractScreened,
      outcomeBalances:
        recordsScreened === studiesIncluded + studiesExcludedTotal + awaitingDecision,
    },
  };
}

/**
 * Builds a structured Boolean search query string with AND/OR/NOT, exact phrases,
 * parentheses grouping, and field scoping.
 */
export function buildBooleanSearchQuery(clauses: SearchQueryClause[]): {
  query: string;
  balancedParens: boolean;
  warnings: string[];
} {
  const active = clauses.filter((c) => c.term.trim().length > 0);
  if (active.length === 0) {
    return { query: '', balancedParens: true, warnings: [] };
  }

  let parenBalance = 0;
  const parts: string[] = [];

  active.forEach((clause, idx) => {
    const cleanTerm = clause.term.trim().replace(/"/g, '');
    const formattedTerm = clause.exactPhrase ? `"${cleanTerm}"` : cleanTerm;
    const scopedTerm =
      clause.field && clause.field !== 'ALL' ? `${clause.field}:(${formattedTerm})` : formattedTerm;

    let piece = scopedTerm;
    if (clause.openParen) {
      piece = `(${piece}`;
      parenBalance += 1;
    }
    if (clause.closeParen) {
      piece = `${piece})`;
      parenBalance -= 1;
    }

    if (idx === 0) {
      parts.push(clause.operator === 'NOT' ? `NOT ${piece}` : piece);
    } else {
      parts.push(`${clause.operator} ${piece}`);
    }
  });

  const warnings: string[] = [];
  if (parenBalance !== 0) {
    warnings.push(
      parenBalance > 0
        ? `Missing ${parenBalance} closing parenthesis ")".`
        : `Extra ${Math.abs(parenBalance)} closing parenthesis ")".`,
    );
  }

  return {
    query: parts.join(' '),
    balancedParens: parenBalance === 0,
    warnings,
  };
}

/**
 * Normalizes a title for duplicate candidate matching inside a review.
 */
export function normalizeTitleForDedupe(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
