/**
 * Pure HTML-to-AST parser converting sanitized Writing Studio HTML into structured blocks
 * (headings, paragraphs, blockquotes, bullet/ordered lists, and tables with inline formatting runs).
 * Shared by both DOCX and PDF exporters to preserve formatting consistently.
 */
import { decodeHtmlEntities, sanitizeDocumentHtml } from './documentSanitizer.ts';

export interface TextRunNode {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export interface TableCellNode {
  header: boolean;
  runs: TextRunNode[];
}

export type DocumentBlockNode =
  | { type: 'heading'; level: 1 | 2 | 3; runs: TextRunNode[] }
  | { type: 'paragraph'; runs: TextRunNode[] }
  | { type: 'blockquote'; runs: TextRunNode[] }
  | { type: 'bullet_list'; items: TextRunNode[][] }
  | { type: 'ordered_list'; items: TextRunNode[][] }
  | { type: 'table'; rows: TableCellNode[][] };

/**
 * Parses inline HTML fragment into styled text runs.
 */
export function parseInlineRuns(fragment: string): TextRunNode[] {
  const runs: TextRunNode[] = [];
  let bold = 0;
  let italic = 0;
  let underline = 0;

  const tokenRe = /(<\/?[a-zA-Z0-9:-]+[^>]*>)|([^<]+)/g;
  let match: RegExpExecArray | null;

  const pushText = (raw: string) => {
    const text = decodeHtmlEntities(raw).replace(/\s+/g, ' ');
    if (!text) return;
    const last = runs[runs.length - 1];
    if (
      last &&
      last.bold === bold > 0 &&
      last.italic === italic > 0 &&
      last.underline === underline > 0
    ) {
      last.text += text;
    } else {
      runs.push({
        text,
        bold: bold > 0,
        italic: italic > 0,
        underline: underline > 0,
      });
    }
  };

  while ((match = tokenRe.exec(fragment)) !== null) {
    const tagToken = match[1];
    const textToken = match[2];

    if (textToken !== undefined) {
      pushText(textToken);
      continue;
    }

    if (!tagToken) continue;
    const tagMatch = /^<(\/?)([a-zA-Z0-9:-]+)/.exec(tagToken);
    if (!tagMatch) continue;
    const closing = tagMatch[1] === '/';
    const name = tagMatch[2]!.toLowerCase();

    if (name === 'br') {
      runs.push({ text: '\n', bold: bold > 0, italic: italic > 0, underline: underline > 0 });
    } else if (name === 'strong' || name === 'b') {
      bold = closing ? Math.max(0, bold - 1) : bold + 1;
    } else if (name === 'em' || name === 'i') {
      italic = closing ? Math.max(0, italic - 1) : italic + 1;
    } else if (name === 'u') {
      underline = closing ? Math.max(0, underline - 1) : underline + 1;
    }
  }

  // Trim outer whitespace while preserving inner spacing
  if (runs.length > 0) {
    runs[0]!.text = runs[0]!.text.replace(/^\s+/, '');
    runs[runs.length - 1]!.text = runs[runs.length - 1]!.text.replace(/\s+$/, '');
  }
  return runs.filter((r) => r.text.length > 0);
}

function parseTableRows(tableInnerHtml: string): TableCellNode[][] {
  const rows: TableCellNode[][] = [];
  const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let trMatch: RegExpExecArray | null;

  while ((trMatch = trRe.exec(tableInnerHtml)) !== null) {
    const rowHtml = trMatch[1]!;
    const cells: TableCellNode[] = [];
    const cellRe = /<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi;
    let cellMatch: RegExpExecArray | null;

    while ((cellMatch = cellRe.exec(rowHtml)) !== null) {
      const header = cellMatch[1]!.toLowerCase() === 'th';
      const inner = cellMatch[2]!;
      const runs = parseInlineRuns(inner);
      cells.push({
        header,
        runs: runs.length > 0 ? runs : [{ text: '', bold: header, italic: false, underline: false }],
      });
    }

    if (cells.length > 0) {
      rows.push(cells);
    }
  }
  return rows;
}

function parseListItems(listInnerHtml: string): TextRunNode[][] {
  const items: TextRunNode[][] = [];
  const liRe = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
  let liMatch: RegExpExecArray | null;

  while ((liMatch = liRe.exec(listInnerHtml)) !== null) {
    const runs = parseInlineRuns(liMatch[1]!);
    if (runs.length > 0) {
      items.push(runs);
    }
  }
  return items;
}

/**
 * Parses sanitized document HTML into an ordered list of top-level blocks.
 */
export function parseHtmlToDocumentAst(rawHtml: string): DocumentBlockNode[] {
  const html = sanitizeDocumentHtml(rawHtml);
  if (!html) return [];

  const blocks: DocumentBlockNode[] = [];
  const blockRe =
    /<(h1|h2|h3|h4|p|blockquote|ul|ol|table)\b[^>]*>([\s\S]*?)<\/\1>/gi;

  let match: RegExpExecArray | null;
  let lastIndex = 0;

  while ((match = blockRe.exec(html)) !== null) {
    // Capture any loose text between top-level tags as a paragraph
    if (match.index > lastIndex) {
      const between = html.slice(lastIndex, match.index);
      const runs = parseInlineRuns(between);
      if (runs.length > 0) {
        blocks.push({ type: 'paragraph', runs });
      }
    }

    const tag = match[1]!.toLowerCase();
    const inner = match[2]!;

    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
      const runs = parseInlineRuns(inner);
      if (runs.length > 0) {
        const level = tag === 'h1' ? 1 : tag === 'h2' ? 2 : 3;
        blocks.push({ type: 'heading', level, runs });
      }
    } else if (tag === 'p') {
      const runs = parseInlineRuns(inner);
      if (runs.length > 0) {
        blocks.push({ type: 'paragraph', runs });
      }
    } else if (tag === 'blockquote') {
      const runs = parseInlineRuns(inner);
      if (runs.length > 0) {
        blocks.push({ type: 'blockquote', runs });
      }
    } else if (tag === 'ul') {
      const items = parseListItems(inner);
      if (items.length > 0) {
        blocks.push({ type: 'bullet_list', items });
      }
    } else if (tag === 'ol') {
      const items = parseListItems(inner);
      if (items.length > 0) {
        blocks.push({ type: 'ordered_list', items });
      }
    } else if (tag === 'table') {
      const rows = parseTableRows(inner);
      if (rows.length > 0) {
        blocks.push({ type: 'table', rows });
      }
    }

    lastIndex = blockRe.lastIndex;
  }

  if (lastIndex < html.length) {
    const trailing = parseInlineRuns(html.slice(lastIndex));
    if (trailing.length > 0) {
      blocks.push({ type: 'paragraph', runs: trailing });
    }
  }

  return blocks;
}

export function runsToPlainString(runs: TextRunNode[]): string {
  return runs.map((r) => r.text).join('');
}
