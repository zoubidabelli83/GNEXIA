/**
 * Strict allowlist HTML sanitizer and deterministic text/count helpers.
 * Safe to run on both server (Node.js) and client (browser) without DOM dependencies.
 */

const ALLOWED_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'a',
  'span',
  'div',
]);

const VOID_TAGS = new Set(['br', 'hr']);

const DROP_WITH_CONTENT_TAGS = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'applet',
  'svg',
  'math',
  'form',
  'noscript',
  'template',
];

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

function sanitizeAttributes(tag: string, rawAttrs: string): string {
  if (!rawAttrs.trim()) return '';
  const attrs: string[] = [];
  const attrRegex = /([a-zA-Z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;

  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const name = match[1]!.toLowerCase();
    const rawVal = match[2] ?? match[3] ?? match[4] ?? '';

    if (name.startsWith('on') || name === 'style' || name === 'srcdoc') {
      continue;
    }

    if (tag === 'a' && name === 'href') {
      const decoded = decodeHtmlEntities(rawVal);
      if (isSafeHref(decoded)) {
        attrs.push(`href="${escapeHtml(decoded.trim())}"`);
        attrs.push('rel="noopener noreferrer"');
        attrs.push('target="_blank"');
      }
      continue;
    }

    if ((tag === 'th' || tag === 'td') && (name === 'colspan' || name === 'rowspan')) {
      const num = Number.parseInt(rawVal, 10);
      if (Number.isFinite(num) && num >= 1 && num <= 20) {
        attrs.push(`${name}="${num}"`);
      }
      continue;
    }

    if (tag === 'span' && name === 'data-ref-id') {
      const num = Number.parseInt(rawVal, 10);
      if (Number.isFinite(num) && num > 0) {
        attrs.push(`data-ref-id="${num}"`);
      }
      continue;
    }

    if (tag === 'span' && name === 'data-citation-style') {
      if (/^(apa|ieee|chicago|vancouver|mla|harvard)$/.test(rawVal)) {
        attrs.push(`data-citation-style="${rawVal}"`);
      }
      continue;
    }

    if (tag === 'div' && name === 'data-bibliography') {
      attrs.push('data-bibliography="true"');
      continue;
    }

    if (tag === 'p' && name === 'data-ai-draft') {
      attrs.push('data-ai-draft="true"');
      continue;
    }

    if (name === 'class') {
      const safeClasses = rawVal
        .split(/\s+/)
        .filter((c) => /^(gnx-citation|gnx-bibliography|gnx-ai-draft)$/.test(c));
      if (safeClasses.length > 0) {
        attrs.push(`class="${safeClasses.join(' ')}"`);
      }
    }
  }

  return attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
}

/**
 * Strips disallowed elements, inline scripts, event handlers, and unsafe URLs.
 */
export function sanitizeDocumentHtml(input: string): string {
  if (!input) return '';
  let html = String(input);

  // Remove HTML comments
  html = html.replace(/<!--[\s\S]*?-->/g, '');

  // Drop dangerous tags along with their contents
  for (const tag of DROP_WITH_CONTENT_TAGS) {
    const pairRe = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`, 'gi');
    html = html.replace(pairRe, '');
    const selfRe = new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi');
    html = html.replace(selfRe, '');
  }

  // Filter every remaining HTML tag against our strict allowlist
  html = html.replace(/<(\/?)([a-zA-Z0-9:-]+)([^>]*)>/g, (_full, slash: string, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) {
      return '';
    }
    if (slash) {
      return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
    }
    if (VOID_TAGS.has(tag)) {
      return `<${tag}>`;
    }
    const safeAttrs = sanitizeAttributes(tag, rawAttrs);
    return `<${tag}${safeAttrs}>`;
  });

  return html.trim();
}

/**
 * Converts HTML into readable plain text with paragraph/line boundaries preserved.
 */
export function htmlToPlainText(html: string): string {
  if (!html) return '';
  const sanitized = sanitizeDocumentHtml(html);
  const withBreaks = sanitized
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h1|h2|h3|h4|li|tr|blockquote|div|pre)>/gi, '\n')
    .replace(/<\/(td|th)>/gi, '\t')
    .replace(/<[^>]+>/g, '');

  return decodeHtmlEntities(withBreaks)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Deterministically computes word count and character count from document HTML.
 */
export function computeDocumentCounts(html: string): {
  plainText: string;
  wordCount: number;
  charCount: number;
} {
  const plainText = htmlToPlainText(html);
  const compact = plainText.replace(/\s+/g, ' ').trim();
  const wordCount = compact ? compact.split(/\s+/).filter(Boolean).length : 0;
  const charCount = plainText.length;
  return { plainText, wordCount, charCount };
}

/**
 * Converts plain text (optionally containing simple Markdown headings or bullet/numbered lists)
 * into clean, escaped, sanitized HTML suitable for inserting into the TipTap editor.
 */
export function textToSafeHtml(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '<p></p>';

  const lines = trimmed.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      htmlParts.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      htmlParts.push('</ol>');
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }

    if (line.startsWith('### ')) {
      closeLists();
      htmlParts.push(`<h3>${escapeHtml(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeLists();
      htmlParts.push(`<h2>${escapeHtml(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      closeLists();
      htmlParts.push(`<h1>${escapeHtml(line.slice(2))}</h1>`);
    } else if (/^[-*•]\s+/.test(line)) {
      if (inOl) {
        htmlParts.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        htmlParts.push('<ul>');
        inUl = true;
      }
      htmlParts.push(`<li><p>${escapeHtml(line.replace(/^[-*•]\s+/, ''))}</p></li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (inUl) {
        htmlParts.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        htmlParts.push('<ol>');
        inOl = true;
      }
      htmlParts.push(`<li><p>${escapeHtml(line.replace(/^\d+\.\s+/, ''))}</p></li>`);
    } else {
      closeLists();
      // Preserve simple **bold** and *italic* safely after escaping
      let escaped = escapeHtml(line);
      escaped = escaped.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
      escaped = escaped.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
      htmlParts.push(`<p>${escaped}</p>`);
    }
  }

  closeLists();
  return htmlParts.join('');
}

/**
 * Extracts unique cited reference IDs embedded via `<span data-ref-id="123">`.
 */
export function extractCitedReferenceIds(html: string): number[] {
  const ids = new Set<number>();
  const re = /data-ref-id=["'](\d+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const id = Number.parseInt(match[1]!, 10);
    if (Number.isFinite(id) && id > 0) ids.add(id);
  }
  return Array.from(ids);
}
