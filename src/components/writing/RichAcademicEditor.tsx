import { forwardRef, useEffect, useImperativeHandle } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { TableKit } from '@tiptap/extension-table';
import {
  Bold,
  BookMarked,
  Columns2,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Rows2,
  Table2,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
} from 'lucide-react';
import type { SupportedLocale } from '../../types/index.ts';

export interface RichAcademicEditorHandle {
  getHtml: () => string;
  getSelectedText: () => string;
  getPlainText: () => string;
  insertHtmlAtCursor: (html: string) => void;
  replaceSelectionWithHtml: (html: string) => void;
  replaceAllWithHtml: (html: string) => void;
  focus: () => void;
}

interface RichAcademicEditorProps {
  documentKey: number;
  initialHtml: string;
  language: SupportedLocale;
  onHtmlChange: (html: string) => void;
  onOpenCitations: () => void;
  onInsertBibliography: () => void;
}

export const RichAcademicEditor = forwardRef<RichAcademicEditorHandle, RichAcademicEditorProps>(
  function RichAcademicEditor(
    { documentKey, initialHtml, language, onHtmlChange, onOpenCitations, onInsertBibliography },
    ref,
  ) {
    const editor = useEditor(
      {
        extensions: [
          StarterKit.configure({
            heading: { levels: [1, 2, 3] },
          }),
          TableKit.configure({
            table: { resizable: false },
          }),
          Placeholder.configure({
            placeholder: 'Begin writing your manuscript, insert citations from your library, or use the AI writing assistant...',
          }),
        ],
        content: initialHtml || '<p></p>',
        editorProps: {
          attributes: {
            dir: language === 'ar' ? 'rtl' : 'ltr',
            class:
              'gnx-editor-content min-h-[540px] px-8 py-7 text-[15.5px] leading-[1.78] text-[#1E293B] focus:outline-none',
          },
        },
        onUpdate: ({ editor: activeEditor }) => {
          onHtmlChange(activeEditor.getHTML());
        },
      },
      [documentKey],
    );

    // Sync dir attribute when user switches document language without recreating editor
    useEffect(() => {
      if (!editor) return;
      editor.setOptions({
        editorProps: {
          attributes: {
            dir: language === 'ar' ? 'rtl' : 'ltr',
            class:
              'gnx-editor-content min-h-[540px] px-8 py-7 text-[15.5px] leading-[1.78] text-[#1E293B] focus:outline-none',
          },
        },
      });
    }, [editor, language]);

    useImperativeHandle(
      ref,
      () => ({
        getHtml: () => editor?.getHTML() ?? initialHtml,
        getSelectedText: () => {
          if (!editor) return '';
          const { from, to } = editor.state.selection;
          if (from === to) return '';
          return editor.state.doc.textBetween(from, to, '\n');
        },
        getPlainText: () => editor?.getText({ blockSeparator: '\n\n' }) ?? '',
        insertHtmlAtCursor: (html: string) => {
          if (!editor) return;
          editor.chain().focus().insertContent(html).run();
        },
        replaceSelectionWithHtml: (html: string) => {
          if (!editor) return;
          const { from, to } = editor.state.selection;
          if (from !== to) {
            editor.chain().focus().deleteSelection().insertContent(html).run();
          } else {
            editor.chain().focus().insertContent(html).run();
          }
        },
        replaceAllWithHtml: (html: string) => {
          if (!editor) return;
          editor.commands.setContent(html, { emitUpdate: true });
          onHtmlChange(editor.getHTML());
        },
        focus: () => editor?.commands.focus(),
      }),
      [editor, initialHtml, onHtmlChange],
    );

    if (!editor) {
      return (
        <div className="min-h-[540px] rounded-md border border-[#DCE3EC] bg-white p-8 text-sm text-[#64748B]">
          Loading editor...
        </div>
      );
    }

    const currentHeading = editor.isActive('heading', { level: 1 })
      ? 'h1'
      : editor.isActive('heading', { level: 2 })
        ? 'h2'
        : editor.isActive('heading', { level: 3 })
          ? 'h3'
          : editor.isActive('blockquote')
            ? 'blockquote'
            : 'p';

    const handleHeadingSelect = (val: string) => {
      const chain = editor.chain().focus();
      if (val === 'h1') chain.toggleHeading({ level: 1 }).run();
      else if (val === 'h2') chain.toggleHeading({ level: 2 }).run();
      else if (val === 'h3') chain.toggleHeading({ level: 3 }).run();
      else if (val === 'blockquote') chain.toggleBlockquote().run();
      else chain.setParagraph().run();
    };

    const inTable = editor.isActive('table');

    const btnClass = (active: boolean) =>
      `inline-flex h-8 min-w-[32px] items-center justify-center rounded px-1.5 text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
        active
          ? 'bg-[#10253F] text-white'
          : 'text-[#334155] hover:bg-[#EDF1F6] hover:text-[#10253F]'
      }`;

    return (
      <div className="rounded-lg border border-[#DCE3EC] bg-white overflow-hidden">
        {/* Formatting Toolbar */}
        <div
          role="toolbar"
          aria-label="Document formatting toolbar"
          className="flex flex-wrap items-center gap-1 border-b border-[#DCE3EC] bg-[#F8FAFC] px-3 py-2"
        >
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className={btnClass(false)}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className={btnClass(false)}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <span className="mx-1 h-5 w-px bg-[#DCE3EC]" aria-hidden="true" />

          <select
            aria-label="Paragraph style"
            value={currentHeading}
            onChange={(e) => handleHeadingSelect(e.target.value)}
            className="h-8 rounded border border-[#DCE3EC] bg-white px-2 text-xs font-medium text-[#10253F] focus:outline-none focus:border-[#18A6A6]"
          >
            <option value="p">Paragraph</option>
            <option value="h1">Heading 1</option>
            <option value="h2">Heading 2</option>
            <option value="h3">Heading 3</option>
            <option value="blockquote">Blockquote</option>
          </select>

          <span className="mx-1 h-5 w-px bg-[#DCE3EC]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={btnClass(editor.isActive('bold'))}
            title="Bold"
            aria-label="Bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={btnClass(editor.isActive('italic'))}
            title="Italic"
            aria-label="Italic"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={btnClass(editor.isActive('underline'))}
            title="Underline"
            aria-label="Underline"
          >
            <UnderlineIcon className="w-4 h-4" />
          </button>

          <span className="mx-1 h-5 w-px bg-[#DCE3EC]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={btnClass(editor.isActive('bulletList'))}
            title="Bulleted list"
            aria-label="Bulleted list"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={btnClass(editor.isActive('orderedList'))}
            title="Numbered list"
            aria-label="Numbered list"
          >
            <ListOrdered className="w-4 h-4" />
          </button>

          <span className="mx-1 h-5 w-px bg-[#DCE3EC]" aria-hidden="true" />

          <button
            type="button"
            onClick={() =>
              editor
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run()
            }
            className={btnClass(false)}
            title="Insert table"
            aria-label="Insert table"
          >
            <Table2 className="w-4 h-4" />
          </button>

          {inTable ? (
            <>
              <button
                type="button"
                onClick={() => editor.chain().focus().addRowAfter().run()}
                className={btnClass(false)}
                title="Add row below"
                aria-label="Add table row"
              >
                <Rows2 className="w-3.5 h-3.5 me-1" />
                <span>+Row</span>
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
                className={btnClass(false)}
                title="Add column after"
                aria-label="Add table column"
              >
                <Columns2 className="w-3.5 h-3.5 me-1" />
                <span>+Col</span>
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().deleteTable().run()}
                className="inline-flex h-8 items-center justify-center rounded px-1.5 text-xs text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                title="Delete table"
                aria-label="Delete table"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          ) : null}

          <span className="mx-1 h-5 w-px bg-[#DCE3EC]" aria-hidden="true" />

          <button
            type="button"
            onClick={onOpenCitations}
            className="inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium text-[#10253F] hover:bg-[#EDF1F6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Quote className="w-3.5 h-3.5 text-[#18A6A6]" />
            <span>Insert citation</span>
          </button>
          <button
            type="button"
            onClick={onInsertBibliography}
            className="inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium text-[#10253F] hover:bg-[#EDF1F6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookMarked className="w-3.5 h-3.5 text-[#244C75]" />
            <span>Insert bibliography</span>
          </button>
        </div>

        {/* Editable paper canvas */}
        <div className="bg-white">
          <div className="mx-auto max-w-[76ch]">
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>
    );
  },
);
