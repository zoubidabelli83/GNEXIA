import type {
  CitationStyle,
  ManagedReference,
  ReferenceType,
  SavedLiteratureItem,
  ScholarlyArticle,
} from '../types/index.ts';

export type CitableRecord = {
  title: string;
  authors: string[];
  year: number | null;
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
  publicationType: string | null;
  referenceType?: ReferenceType;
};

export function toCitableRecord(
  input: ScholarlyArticle | SavedLiteratureItem | ManagedReference,
): CitableRecord {
  const authors = Array.isArray(input.authors)
    ? input.authors
    : typeof input.authors === 'string' && input.authors.trim()
      ? input.authors
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean)
      : [];

  return {
    title: input.title,
    authors,
    year: input.year,
    journal: input.journal,
    publisher: input.publisher,
    volume: input.volume,
    issue: input.issue,
    pages: input.pages,
    edition: 'edition' in input ? input.edition ?? null : null,
    isbn: 'isbn' in input ? input.isbn ?? null : null,
    accessDate: 'accessDate' in input ? input.accessDate ?? null : null,
    doi: input.doi,
    url: input.url,
    publicationType: input.publicationType,
    referenceType: 'referenceType' in input ? input.referenceType : undefined,
  };
}

function doiLink(doi: string | null): string | null {
  return doi ? `https://doi.org/${doi}` : null;
}

function extractLastName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return '';
  if (trimmed.includes(',')) {
    return trimmed.split(',')[0]!.trim();
  }
  const parts = trimmed.split(/\s+/);
  return parts[parts.length - 1] ?? trimmed;
}

/**
 * Generates an in-text citation using only real present metadata.
 */
export function formatInTextCitation(
  record: CitableRecord,
  style: CitationStyle,
  numericIndex = 1,
): string {
  if (style === 'ieee') return `[${numericIndex}]`;
  if (style === 'vancouver') return `(${numericIndex})`;

  const yearStr = record.year ? String(record.year) : 'n.d.';
  const count = record.authors.length;
  const firstLast = count > 0 ? extractLastName(record.authors[0]!) : '';
  const secondLast = count > 1 ? extractLastName(record.authors[1]!) : '';

  if (count === 0) {
    const shortTitle = record.title.split(/\s+/).slice(0, 3).join(' ');
    return style === 'mla' ? `("${shortTitle}")` : `("${shortTitle}", ${yearStr})`;
  }

  switch (style) {
    case 'mla':
      if (count === 1) return `(${firstLast})`;
      if (count === 2) return `(${firstLast} and ${secondLast})`;
      return `(${firstLast} et al.)`;
    case 'chicago':
      if (count === 1) return `(${firstLast} ${yearStr})`;
      if (count === 2) return `(${firstLast} and ${secondLast} ${yearStr})`;
      return `(${firstLast} et al. ${yearStr})`;
    case 'harvard':
      if (count === 1) return `(${firstLast}, ${yearStr})`;
      if (count === 2) return `(${firstLast} and ${secondLast}, ${yearStr})`;
      return `(${firstLast} et al., ${yearStr})`;
    case 'apa':
    default:
      if (count === 1) return `(${firstLast}, ${yearStr})`;
      if (count === 2) return `(${firstLast} & ${secondLast}, ${yearStr})`;
      return `(${firstLast} et al., ${yearStr})`;
  }
}

/**
 * Formats a scholarly bibliography entry strictly using available metadata.
 * Missing authors, years, journals, or DOIs are never invented.
 */
export function formatCitation(record: CitableRecord, style: CitationStyle): string {
  const authorStr = record.authors.length > 0 ? record.authors.join(', ') : '';
  const yearStr = record.year ? String(record.year) : 'n.d.';
  const titleClean = record.title.replace(/\.$/, '');
  const venue = record.journal ?? record.publisher ?? '';
  const volIssue = record.volume
    ? record.issue
      ? `${record.volume}(${record.issue})`
      : record.volume
    : '';
  const pages = record.pages ?? '';
  const link = doiLink(record.doi) ?? record.url ?? '';
  const editionStr = record.edition ? `${record.edition} ed.` : '';

  switch (style) {
    case 'ieee': {
      const parts = [
        authorStr ? `${authorStr},` : '',
        `"${titleClean},"`,
        venue ? `${venue},` : '',
        editionStr ? `${editionStr},` : '',
        record.volume ? `vol. ${record.volume},` : '',
        record.issue ? `no. ${record.issue},` : '',
        pages ? `pp. ${pages},` : '',
        record.year ? `${yearStr}.` : '',
        record.doi ? `doi: ${record.doi}.` : link ? `Available: ${link}.` : '',
      ].filter(Boolean);
      return parts.join(' ').replace(/,\s*$/, '.');
    }
    case 'chicago': {
      const parts = [
        authorStr ? `${authorStr}.` : '',
        `"${titleClean}."`,
        venue ? `${venue}` : '',
        editionStr ? `${editionStr}.` : '',
        record.volume ? `${record.volume}` : '',
        record.issue ? `no. ${record.issue}` : '',
        `(${yearStr})${pages ? `: ${pages}.` : '.'}`,
        link ? `${link}.` : '',
      ].filter(Boolean);
      return parts.join(' ');
    }
    case 'mla': {
      const parts = [
        authorStr ? `${authorStr}.` : '',
        `"${titleClean}."`,
        venue ? `${venue},` : '',
        editionStr ? `${editionStr},` : '',
        record.volume ? `vol. ${record.volume},` : '',
        record.issue ? `no. ${record.issue},` : '',
        record.year ? `${yearStr},` : '',
        pages ? `pp. ${pages}.` : '',
        link ? `${link}.` : '',
        record.accessDate ? `Accessed ${record.accessDate}.` : '',
      ].filter(Boolean);
      return parts.join(' ').replace(/,\s*$/, '.');
    }
    case 'harvard': {
      const parts = [
        authorStr || titleClean,
        `(${yearStr})`,
        authorStr ? `'${titleClean}',` : '',
        venue ? `${venue},` : '',
        editionStr ? `${editionStr},` : '',
        volIssue ? `${volIssue},` : '',
        pages ? `pp. ${pages}.` : '',
        record.doi
          ? `Available at: https://doi.org/${record.doi}`
          : link
            ? `Available at: ${link}`
            : '',
        record.accessDate ? `(Accessed: ${record.accessDate}).` : '',
      ].filter(Boolean);
      return parts.join(' ').replace(/,\s*$/, '.');
    }
    case 'vancouver': {
      const parts = [
        authorStr ? `${authorStr}.` : '',
        `${titleClean}.`,
        venue ? `${venue}.` : '',
        editionStr ? `${editionStr}.` : '',
        record.year ? `${yearStr}` : '',
        volIssue ? `;${volIssue}` : '',
        pages ? `:${pages}.` : '.',
        record.doi ? `doi:${record.doi}` : '',
      ].filter(Boolean);
      return parts.join(' ').replace(/\s+([;:])/g, '$1');
    }
    case 'apa':
    default: {
      const parts = [
        authorStr ? `${authorStr}.` : '',
        `(${yearStr}).`,
        `${titleClean}.`,
        editionStr ? `(${editionStr}).` : '',
        venue ? `${venue}` : '',
        volIssue ? `, ${volIssue}` : '',
        pages ? `, ${pages}.` : venue ? '.' : '',
        link ? ` ${link}` : '',
      ].filter(Boolean);
      return parts
        .join(' ')
        .replace(/\s+,/g, ',')
        .replace(/\s+\./g, '.')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }
  }
}

export function buildBibtexKey(record: CitableRecord): string {
  const firstAuthor = record.authors[0] ? extractLastName(record.authors[0]) : 'ref';
  const cleanAuthor = firstAuthor.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'ref';
  const year = record.year ? String(record.year) : 'nd';
  const firstWord =
    record.title
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase() || 'work';
  return `${cleanAuthor}${year}${firstWord}`;
}

function resolveBibtexType(record: CitableRecord): string {
  switch (record.referenceType) {
    case 'book':
      return 'book';
    case 'book_chapter':
      return 'inbook';
    case 'conference_paper':
      return 'inproceedings';
    case 'thesis':
      return 'mastersthesis';
    case 'dissertation':
      return 'phdthesis';
    case 'report':
      return 'techreport';
    case 'website':
    case 'preprint':
    case 'other':
      return 'misc';
    case 'journal_article':
    default:
      if (record.publicationType?.includes('book')) return 'book';
      if (record.publicationType?.includes('proceeding')) return 'inproceedings';
      return 'article';
  }
}

function resolveRisType(record: CitableRecord): string {
  switch (record.referenceType) {
    case 'book':
      return 'BOOK';
    case 'book_chapter':
      return 'CHAP';
    case 'conference_paper':
      return 'CONF';
    case 'thesis':
    case 'dissertation':
      return 'THES';
    case 'report':
      return 'RPRT';
    case 'website':
      return 'ELEC';
    case 'preprint':
    case 'other':
      return 'GEN';
    case 'journal_article':
    default:
      if (record.publicationType?.includes('book')) return 'BOOK';
      if (record.publicationType?.includes('proceeding')) return 'CONF';
      return 'JOUR';
  }
}

export function formatBibtex(record: CitableRecord): string {
  const entryType = resolveBibtexType(record);
  const key = buildBibtexKey(record);

  const fields: Array<[string, string | null | undefined]> = [
    ['title', record.title],
    ['author', record.authors.length > 0 ? record.authors.join(' and ') : null],
    ['journal', entryType === 'article' ? record.journal : null],
    ['booktitle', entryType === 'inproceedings' || entryType === 'inbook' ? record.journal : null],
    ['publisher', record.publisher],
    ['year', record.year ? String(record.year) : null],
    ['volume', record.volume],
    ['number', record.issue],
    ['pages', record.pages],
    ['edition', record.edition],
    ['isbn', record.isbn],
    ['doi', record.doi],
    ['url', record.url ?? doiLink(record.doi)],
    ['urldate', record.accessDate],
  ];

  const lines = fields
    .filter(([, val]) => Boolean(val))
    .map(([k, val]) => `  ${k} = {${String(val).replace(/[{}]/g, '')}}`);

  return `@${entryType}{${key},\n${lines.join(',\n')}\n}\n`;
}

export function formatBatchBibtex(records: CitableRecord[]): string {
  return records.map((rec) => formatBibtex(rec)).join('\n');
}

export function formatRis(record: CitableRecord): string {
  const ty = resolveRisType(record);
  const lines: string[] = [`TY  - ${ty}`, `TI  - ${record.title}`];
  for (const author of record.authors) {
    lines.push(`AU  - ${author}`);
  }
  if (record.year) lines.push(`PY  - ${record.year}`);
  if (record.journal) lines.push(`JO  - ${record.journal}`);
  if (record.publisher) lines.push(`PB  - ${record.publisher}`);
  if (record.volume) lines.push(`VL  - ${record.volume}`);
  if (record.issue) lines.push(`IS  - ${record.issue}`);
  if (record.edition) lines.push(`ET  - ${record.edition}`);
  if (record.isbn) lines.push(`SN  - ${record.isbn}`);
  if (record.pages) {
    const [sp, ep] = record.pages.split('-').map((s) => s.trim());
    if (sp) lines.push(`SP  - ${sp}`);
    if (ep) lines.push(`EP  - ${ep}`);
  }
  if (record.doi) lines.push(`DO  - ${record.doi}`);
  if (record.url ?? doiLink(record.doi)) lines.push(`UR  - ${record.url ?? doiLink(record.doi)}`);
  if (record.accessDate) lines.push(`Y2  - ${record.accessDate}`);
  lines.push('ER  - ');
  return `${lines.join('\n')}\n`;
}

export function formatBatchRis(records: CitableRecord[]): string {
  return records.map((rec) => formatRis(rec)).join('\n');
}

/**
 * Escapes CSV cells and neutralizes spreadsheet formula injection (=, +, -, @, tab, CR).
 */
function csvEscape(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatBatchCsv(records: CitableRecord[]): string {
  const header = [
    'Title',
    'Authors',
    'Year',
    'Type',
    'Journal / Venue',
    'Publisher',
    'Volume',
    'Issue',
    'Pages',
    'Edition',
    'ISBN',
    'DOI',
    'URL',
    'Access Date',
  ];

  const rows = records.map((r) =>
    [
      csvEscape(r.title),
      csvEscape(r.authors.join('; ')),
      csvEscape(r.year),
      csvEscape(r.referenceType ?? r.publicationType ?? ''),
      csvEscape(r.journal),
      csvEscape(r.publisher),
      csvEscape(r.volume),
      csvEscape(r.issue),
      csvEscape(r.pages),
      csvEscape(r.edition),
      csvEscape(r.isbn),
      csvEscape(r.doi),
      csvEscape(r.url ?? doiLink(r.doi)),
      csvEscape(r.accessDate),
    ].join(','),
  );

  return [header.join(','), ...rows].join('\n') + '\n';
}

export function formatProjectBibliography(
  records: CitableRecord[],
  style: CitationStyle,
  projectTitle?: string,
): string {
  const heading = projectTitle
    ? `Bibliography — ${projectTitle} (${style.toUpperCase()})`
    : `Bibliography (${style.toUpperCase()})`;
  const entries = records.map((rec, idx) => {
    const entry = formatCitation(rec, style);
    return style === 'ieee' ? `[${idx + 1}] ${entry}` : style === 'vancouver' ? `${idx + 1}. ${entry}` : entry;
  });
  return `${heading}\n${'='.repeat(heading.length)}\n\n${entries.join('\n\n')}\n`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
