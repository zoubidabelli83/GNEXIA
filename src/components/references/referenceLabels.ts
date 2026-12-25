import type { CitationStyle, ReferenceType } from '../../types/index.ts';

export const REFERENCE_TYPE_VALUES: ReferenceType[] = [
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
];

export const REFERENCE_TYPE_LABELS: Record<ReferenceType, string> = {
  journal_article: 'Journal article',
  book: 'Book',
  book_chapter: 'Book chapter',
  conference_paper: 'Conference paper',
  thesis: 'Thesis',
  dissertation: 'Dissertation',
  report: 'Report',
  website: 'Website',
  preprint: 'Preprint',
  other: 'Other',
};

export const CITATION_STYLE_OPTIONS: Array<{ value: CitationStyle; label: string }> = [
  { value: 'apa', label: 'APA 7th edition' },
  { value: 'mla', label: 'MLA' },
  { value: 'chicago', label: 'Chicago' },
  { value: 'harvard', label: 'Harvard' },
  { value: 'ieee', label: 'IEEE' },
  { value: 'vancouver', label: 'Vancouver' },
];
