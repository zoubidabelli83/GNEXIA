import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from 'docx';
import PDFDocument from 'pdfkit';
import {
  parseHtmlToDocumentAst,
  runsToPlainString,
  type TextRunNode,
} from '../../utils/documentAst.ts';

export interface ExportDocumentPayload {
  title: string;
  docTypeLabel: string;
  contentHtml: string;
  projectTitle?: string | null;
  authorName?: string | null;
  updatedAt?: string;
}

export function sanitizeDownloadFilename(title: string, ext: 'docx' | 'pdf' | 'md'): string {
  const safe = title
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase()
    .slice(0, 64);
  return `${safe || 'gnexia-document'}.${ext}`;
}

function escapeHtmlEntities(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Safely converts plain-text or lightweight Markdown (headings, bullet/numbered lists,
 * blockquotes, and paragraphs/line breaks) into escaped HTML suitable for buildDocxBuffer
 * and buildPdfBuffer without allowing arbitrary raw HTML injection.
 */
export function plainTextToSafeHtml(raw: string): string {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!normalized.trim()) return '';

  const lines = normalized.split('\n');
  const htmlBlocks: string[] = [];
  let paragraphLines: string[] = [];
  let bulletItems: string[] = [];
  let orderedItems: string[] = [];
  let blockquoteLines: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    htmlBlocks.push(`<p>${paragraphLines.join('<br />')}</p>`);
    paragraphLines = [];
  };

  const flushBullets = () => {
    if (bulletItems.length === 0) return;
    htmlBlocks.push(`<ul>${bulletItems.map((item) => `<li>${item}</li>`).join('')}</ul>`);
    bulletItems = [];
  };

  const flushOrdered = () => {
    if (orderedItems.length === 0) return;
    htmlBlocks.push(`<ol>${orderedItems.map((item) => `<li>${item}</li>`).join('')}</ol>`);
    orderedItems = [];
  };

  const flushBlockquote = () => {
    if (blockquoteLines.length === 0) return;
    htmlBlocks.push(`<blockquote>${blockquoteLines.join('<br />')}</blockquote>`);
    blockquoteLines = [];
  };

  const flushAll = () => {
    flushParagraph();
    flushBullets();
    flushOrdered();
    flushBlockquote();
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushAll();
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushAll();
      const level = headingMatch[1]!.length;
      htmlBlocks.push(`<h${level}>${escapeHtmlEntities(headingMatch[2]!.trim())}</h${level}>`);
      continue;
    }

    const bulletMatch = /^[-*•]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      flushParagraph();
      flushOrdered();
      flushBlockquote();
      bulletItems.push(escapeHtmlEntities(bulletMatch[1]!.trim()));
      continue;
    }

    const orderedMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (orderedMatch) {
      flushParagraph();
      flushBullets();
      flushBlockquote();
      orderedItems.push(escapeHtmlEntities(orderedMatch[1]!.trim()));
      continue;
    }

    const quoteMatch = /^>\s?(.*)$/.exec(trimmed);
    if (quoteMatch) {
      flushParagraph();
      flushBullets();
      flushOrdered();
      blockquoteLines.push(escapeHtmlEntities(quoteMatch[1]!.trim()));
      continue;
    }

    flushBullets();
    flushOrdered();
    flushBlockquote();
    paragraphLines.push(escapeHtmlEntities(line));
  }

  flushAll();
  return htmlBlocks.join('');
}

function toDocxRuns(runs: TextRunNode[], override?: { size?: number; bold?: boolean; color?: string }): TextRun[] {
  return runs.map(
    (run) =>
      new TextRun({
        text: run.text,
        bold: override?.bold ?? run.bold,
        italics: run.italic,
        underline: run.underline ? { type: UnderlineType.SINGLE } : undefined,
        size: override?.size ?? 22, // 11pt default
        color: override?.color ?? '1E293B',
        font: 'Calibri',
      }),
  );
}

/**
 * Generates a real binary .docx OOXML document preserving headings, paragraphs,
 * blockquotes, bullet/numbered lists, bordered tables, and bold/italic/underline runs.
 */
export async function buildDocxBuffer(payload: ExportDocumentPayload): Promise<Buffer> {
  const blocks = parseHtmlToDocumentAst(payload.contentHtml);
  const children: Array<Paragraph | Table> = [];

  // Title header block
  children.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: payload.title,
          bold: true,
          size: 36,
          color: '10253F',
          font: 'Calibri',
        }),
      ],
    }),
  );

  const metaParts = [
    payload.docTypeLabel,
    payload.projectTitle ? `Project: ${payload.projectTitle}` : null,
    payload.authorName ? `Author: ${payload.authorName}` : null,
    payload.updatedAt ? `Updated: ${payload.updatedAt.slice(0, 10)}` : null,
  ].filter(Boolean);

  if (metaParts.length > 0) {
    children.push(
      new Paragraph({
        spacing: { after: 280 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: 'DCE3EC' },
        },
        children: [
          new TextRun({
            text: metaParts.join('  ·  '),
            size: 18,
            color: '64748B',
            font: 'Calibri',
          }),
        ],
      }),
    );
  }

  for (const block of blocks) {
    switch (block.type) {
      case 'heading': {
        const headingLevel =
          block.level === 1
            ? HeadingLevel.HEADING_1
            : block.level === 2
              ? HeadingLevel.HEADING_2
              : HeadingLevel.HEADING_3;
        const size = block.level === 1 ? 30 : block.level === 2 ? 26 : 23;
        children.push(
          new Paragraph({
            heading: headingLevel,
            spacing: { before: 240, after: 100 },
            children: toDocxRuns(block.runs, { size, bold: true, color: '10253F' }),
          }),
        );
        break;
      }
      case 'paragraph': {
        children.push(
          new Paragraph({
            spacing: { after: 140, line: 276 },
            children: toDocxRuns(block.runs),
          }),
        );
        break;
      }
      case 'blockquote': {
        children.push(
          new Paragraph({
            indent: { left: 480 },
            spacing: { before: 100, after: 140, line: 276 },
            children: toDocxRuns(block.runs, { color: '475569' }),
          }),
        );
        break;
      }
      case 'bullet_list': {
        for (const itemRuns of block.items) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 80, line: 264 },
              children: toDocxRuns(itemRuns),
            }),
          );
        }
        break;
      }
      case 'ordered_list': {
        block.items.forEach((itemRuns, idx) => {
          children.push(
            new Paragraph({
              indent: { left: 360, hanging: 220 },
              spacing: { after: 80, line: 264 },
              children: [
                new TextRun({ text: `${idx + 1}. `, bold: true, size: 22, color: '10253F', font: 'Calibri' }),
                ...toDocxRuns(itemRuns),
              ],
            }),
          );
        });
        break;
      }
      case 'table': {
        const colCount = Math.max(...block.rows.map((r) => r.length), 1);
        const cellWidthPct = Math.floor(100 / colCount);
        const tableRows = block.rows.map((row) =>
          new TableRow({
            children: row.map((cell) =>
              new TableCell({
                width: { size: cellWidthPct, type: WidthType.PERCENTAGE },
                shading: cell.header
                  ? { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' }
                  : undefined,
                margins: { top: 80, bottom: 80, left: 100, right: 100 },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                  left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                  right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                },
                children: [
                  new Paragraph({
                    spacing: { after: 0 },
                    children: toDocxRuns(cell.runs, {
                      size: 20,
                      bold: cell.header ? true : undefined,
                      color: cell.header ? '10253F' : '1E293B',
                    }),
                  }),
                ],
              }),
            ),
          }),
        );
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: tableRows,
          }),
        );
        children.push(new Paragraph({ spacing: { after: 140 }, children: [] }));
        break;
      }
    }
  }

  const doc = new Document({
    creator: 'GNEXIA Academic Writing Studio',
    title: payload.title,
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}

function pdfFontName(run: TextRunNode): string {
  if (run.bold && run.italic) return 'Helvetica-BoldOblique';
  if (run.bold) return 'Helvetica-Bold';
  if (run.italic) return 'Helvetica-Oblique';
  return 'Helvetica';
}

function renderPdfRuns(
  doc: PDFKit.PDFDocument,
  runs: TextRunNode[],
  options: { fontSize: number; color: string; lineGap?: number; forceBold?: boolean; width?: number },
): void {
  const effectiveRuns = runs.length > 0 ? runs : [{ text: '', bold: false, italic: false, underline: false }];
  doc.fontSize(options.fontSize).fillColor(options.color);

  effectiveRuns.forEach((run, index) => {
    const isLast = index === effectiveRuns.length - 1;
    const font = options.forceBold
      ? run.italic
        ? 'Helvetica-BoldOblique'
        : 'Helvetica-Bold'
      : pdfFontName(run);
    doc.font(font).text(run.text, {
      continued: !isLast,
      underline: run.underline,
      lineGap: options.lineGap ?? 3,
      width: options.width,
    });
  });
}

/**
 * Generates a real binary PDF preserving headings, paragraphs, blockquotes,
 * bullet/numbered lists, bordered tables, and bold/italic/underline formatting.
 */
export async function buildPdfBuffer(payload: ExportDocumentPayload): Promise<Buffer> {
  const blocks = parseHtmlToDocumentAst(payload.contentHtml);

  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 56, bottom: 56, left: 56, right: 56 },
      info: {
        Title: payload.title,
        Author: payload.authorName || 'GNEXIA Academic Writing Studio',
        Creator: 'GNEXIA',
      },
    });

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    // Document title
    doc.font('Helvetica-Bold').fontSize(20).fillColor('#10253F').text(payload.title, {
      width: contentWidth,
    });

    const metaParts = [
      payload.docTypeLabel,
      payload.projectTitle ? `Project: ${payload.projectTitle}` : null,
      payload.authorName ? `Author: ${payload.authorName}` : null,
      payload.updatedAt ? `Updated: ${payload.updatedAt.slice(0, 10)}` : null,
    ].filter(Boolean);

    if (metaParts.length > 0) {
      doc.moveDown(0.35);
      doc.font('Helvetica').fontSize(9.5).fillColor('#64748B').text(metaParts.join('  ·  '), {
        width: contentWidth,
      });
    }

    doc.moveDown(0.5);
    doc
      .strokeColor('#DCE3EC')
      .lineWidth(1)
      .moveTo(doc.page.margins.left, doc.y)
      .lineTo(doc.page.width - doc.page.margins.right, doc.y)
      .stroke();
    doc.moveDown(0.8);

    const ensureSpace = (needed: number) => {
      if (doc.y + needed > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
      }
    };

    for (const block of blocks) {
      switch (block.type) {
        case 'heading': {
          ensureSpace(40);
          doc.moveDown(0.45);
          const fontSize = block.level === 1 ? 15 : block.level === 2 ? 12.5 : 11;
          renderPdfRuns(doc, block.runs, {
            fontSize,
            color: '#10253F',
            forceBold: true,
            lineGap: 2,
          });
          doc.moveDown(0.35);
          break;
        }
        case 'paragraph': {
          ensureSpace(24);
          renderPdfRuns(doc, block.runs, { fontSize: 10.5, color: '#1E293B', lineGap: 3.5 });
          doc.moveDown(0.55);
          break;
        }
        case 'blockquote': {
          ensureSpace(26);
          const startX = doc.page.margins.left;
          doc.x = startX + 16;
          renderPdfRuns(doc, block.runs, {
            fontSize: 10,
            color: '#475569',
            lineGap: 3,
            width: contentWidth - 16,
          });
          doc.x = startX;
          doc.moveDown(0.55);
          break;
        }
        case 'bullet_list': {
          const startX = doc.page.margins.left;
          for (const itemRuns of block.items) {
            ensureSpace(20);
            doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#10253F').text('• ', startX + 6, doc.y, {
              continued: true,
              width: contentWidth - 14,
            });
            renderPdfRuns(doc, itemRuns, {
              fontSize: 10.5,
              color: '#1E293B',
              lineGap: 2.5,
            });
            doc.moveDown(0.25);
          }
          doc.x = startX;
          doc.moveDown(0.35);
          break;
        }
        case 'ordered_list': {
          const startX = doc.page.margins.left;
          block.items.forEach((itemRuns, idx) => {
            ensureSpace(20);
            doc
              .font('Helvetica-Bold')
              .fontSize(10.5)
              .fillColor('#10253F')
              .text(`${idx + 1}. `, startX + 4, doc.y, {
                continued: true,
                width: contentWidth - 14,
              });
            renderPdfRuns(doc, itemRuns, {
              fontSize: 10.5,
              color: '#1E293B',
              lineGap: 2.5,
            });
            doc.moveDown(0.25);
          });
          doc.x = startX;
          doc.moveDown(0.35);
          break;
        }
        case 'table': {
          const colCount = Math.max(...block.rows.map((r) => r.length), 1);
          const colWidth = contentWidth / colCount;
          const startX = doc.page.margins.left;
          const pad = 6;

          for (const row of block.rows) {
            const cellHeights = row.map((cell) => {
              const txt = runsToPlainString(cell.runs) || ' ';
              doc.font(cell.header ? 'Helvetica-Bold' : 'Helvetica').fontSize(9.5);
              return doc.heightOfString(txt, { width: colWidth - pad * 2 }) + pad * 2;
            });
            const rowHeight = Math.max(...cellHeights, 22);
            ensureSpace(rowHeight + 6);
            const rowY = doc.y;

            row.forEach((cell, colIdx) => {
              const cellX = startX + colIdx * colWidth;
              if (cell.header) {
                doc.rect(cellX, rowY, colWidth, rowHeight).fill('#F1F5F9');
              }
              doc.rect(cellX, rowY, colWidth, rowHeight).strokeColor('#CBD5E1').lineWidth(0.6).stroke();
              const txt = runsToPlainString(cell.runs);
              doc
                .font(cell.header ? 'Helvetica-Bold' : 'Helvetica')
                .fontSize(9.5)
                .fillColor(cell.header ? '#10253F' : '#1E293B')
                .text(txt, cellX + pad, rowY + pad, {
                  width: colWidth - pad * 2,
                  height: rowHeight - pad,
                });
            });

            doc.y = rowY + rowHeight;
            doc.x = startX;
          }
          doc.moveDown(0.7);
          break;
        }
      }
    }

    if (blocks.length === 0) {
      doc.font('Helvetica-Oblique').fontSize(10.5).fillColor('#64748B').text('(Empty document)');
    }

    doc.end();
  });
}
