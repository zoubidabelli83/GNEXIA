import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  FilePenLine,
  Loader2,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { Select } from '../components/ui/Select.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import type {
  AiConversation,
  AiMessage,
  ResearchProject,
  SupportedLocale,
  WritingDocument,
} from '../types/index.ts';

const STARTER_PROMPTS = [
  'Explain the difference between scoping reviews and systematic reviews.',
  'Help me formulate two testable research questions from my active project.',
  'Compare APA 7th, IEEE, and Vancouver citation styles concisely.',
  'Outline a clear publication checklist before submitting an article.',
];

function downloadMarkdown(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AiAssistantPage() {
  const { locale, dir } = useI18n();
  const navigate = useNavigate();
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; docId?: number } | null>(null);

  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [studioDocs, setStudioDocs] = useState<WritingDocument[]>([]);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const [prompt, setPrompt] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [responseLang, setResponseLang] = useState<SupportedLocale>(locale);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Rename state
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameText, setRenameText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AiConversation | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Send message to Writing Studio modal
  const [docModalMsg, setDocModalMsg] = useState<AiMessage | null>(null);
  const [docMode, setDocMode] = useState<'create' | 'append'>('create');
  const [targetDocId, setTargetDocId] = useState('');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [sendingToDoc, setSendingToDoc] = useState(false);

  useEffect(() => {
    setResponseLang(locale);
  }, [locale]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConvId) ?? null,
    [conversations, activeConvId],
  );

  const loadInitial = useCallback(async () => {
    setLoadingList(true);
    try {
      const [convRes, projRes, docRes] = await Promise.all([
        authenticatedRequest<{ data: AiConversation[] }>('/ai-assistant/conversations'),
        authenticatedRequest<{ data: ResearchProject[] }>('/projects'),
        authenticatedRequest<{ data: WritingDocument[] }>('/writing/documents'),
      ]);
      const list = convRes.data ?? [];
      setConversations(list);
      setProjects(projRes.data ?? []);
      setStudioDocs(docRes.data ?? []);
      if (docRes.data?.length) setTargetDocId(String(docRes.data[0]!.id));
      if (list.length > 0 && !activeConvId) {
        setActiveConvId(list[0]!.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load AI Research Assistant.');
    } finally {
      setLoadingList(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const loadMessages = useCallback(async (convId: number) => {
    setLoadingMessages(true);
    try {
      const res = await authenticatedRequest<{ data: AiMessage[] }>(
        `/ai-assistant/conversations/${convId}/messages`,
      );
      setMessages(res.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load conversation messages.');
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    const conv = conversations.find((c) => c.id === activeConvId);
    if (conv) {
      setSelectedProjectId(conv.projectId ? String(conv.projectId) : '');
      setDiscipline(conv.discipline ?? '');
      setResponseLang(conv.language);
    }
    void loadMessages(activeConvId);
  }, [activeConvId, conversations, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const handleCreateConversation = async (): Promise<number | null> => {
    setError(null);
    try {
      const res = await authenticatedRequest<{ data: AiConversation }>(
        '/ai-assistant/conversations',
        {
          method: 'POST',
          body: JSON.stringify({
            title: 'New Research Conversation',
            projectId: selectedProjectId ? Number.parseInt(selectedProjectId, 10) : null,
            discipline: discipline.trim() || null,
            language: responseLang,
          }),
        },
      );
      setConversations((prev) => [res.data, ...prev]);
      setActiveConvId(res.data.id);
      setMessages([]);
      return res.data.id;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start a new conversation.');
      return null;
    }
  };

  const handleContextChange = async (patch: {
    projectId?: string;
    discipline?: string;
    language?: SupportedLocale;
  }) => {
    const nextProj = patch.projectId !== undefined ? patch.projectId : selectedProjectId;
    const nextDisc = patch.discipline !== undefined ? patch.discipline : discipline;
    const nextLang = patch.language !== undefined ? patch.language : responseLang;

    if (patch.projectId !== undefined) setSelectedProjectId(nextProj);
    if (patch.discipline !== undefined) setDiscipline(nextDisc);
    if (patch.language !== undefined) setResponseLang(nextLang);

    if (!activeConvId) return;
    try {
      const res = await authenticatedRequest<{ data: AiConversation }>(
        `/ai-assistant/conversations/${activeConvId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            projectId: nextProj ? Number.parseInt(nextProj, 10) : null,
            discipline: nextDisc.trim() || null,
            language: nextLang,
          }),
        },
      );
      setConversations((prev) => prev.map((c) => (c.id === res.data.id ? res.data : c)));
    } catch {
      // Non-fatal metadata sync
    }
  };

  const handleSend = async (customText?: string) => {
    const text = (customText ?? prompt).trim();
    if (text.length < 2 || sending) return;

    setError(null);
    setNotice(null);
    setSending(true);
    try {
      let convId = activeConvId;
      if (!convId) {
        convId = await handleCreateConversation();
      }
      if (!convId) return;

      const res = await authenticatedRequest<{
        data: { userMessage: AiMessage; assistantMessage: AiMessage };
      }>(`/ai-assistant/conversations/${convId}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          content: text,
          discipline: discipline.trim() || null,
          language: responseLang,
        }),
      });

      setMessages((prev) => [...prev, res.data.userMessage, res.data.assistantMessage]);
      if (!customText) setPrompt('');

      const listRes = await authenticatedRequest<{ data: AiConversation[] }>(
        '/ai-assistant/conversations',
      );
      setConversations(listRes.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send prompt to AI assistant.');
    } finally {
      setSending(false);
    }
  };

  const handleRenameSubmit = async (id: number) => {
    if (!renameText.trim()) return;
    try {
      const res = await authenticatedRequest<{ data: AiConversation }>(
        `/ai-assistant/conversations/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ title: renameText.trim() }),
        },
      );
      setConversations((prev) => prev.map((c) => (c.id === id ? res.data : c)));
      setRenamingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rename conversation.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await authenticatedRequest(`/ai-assistant/conversations/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const remaining = conversations.filter((c) => c.id !== deleteTarget.id);
      setConversations(remaining);
      if (activeConvId === deleteTarget.id) {
        setActiveConvId(remaining[0]?.id ?? null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete conversation.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopy = async (msg: AiMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1800);
    } catch {
      setError('Clipboard access denied.');
    }
  };

  const handleToggleSave = async (msg: AiMessage) => {
    try {
      const res = await authenticatedRequest<{ data: AiMessage }>(
        `/ai-assistant/messages/${msg.id}/save`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isSaved: !msg.isSaved }),
        },
      );
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? res.data : m)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save response.');
    }
  };

  const handleConfirmSendToDoc = async () => {
    if (!docModalMsg) return;
    setSendingToDoc(true);
    try {
      const payload =
        docMode === 'append' && targetDocId
          ? { mode: 'append' as const, targetDocumentId: Number.parseInt(targetDocId, 10) }
          : { mode: 'create' as const, newDocumentTitle: newDocTitle.trim() || 'AI Research Notes' };

      const res = await authenticatedRequest<{
        data: { documentId: number; documentTitle: string };
      }>(`/ai-assistant/messages/${docModalMsg.id}/send-to-studio`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === docModalMsg.id
            ? { ...m, isSaved: true, savedDocumentId: res.data.documentId }
            : m,
        ),
      );
      setDocModalMsg(null);
      setNotice({
        text: `Added response to Writing Studio document "${res.data.documentTitle}".`,
        docId: res.data.documentId,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add response to document.');
    } finally {
      setSendingToDoc(false);
    }
  };

  const handleExportConversation = () => {
    if (!activeConv) return;
    const lines = [
      `# ${activeConv.title}`,
      '',
      `- **Discipline**: ${activeConv.discipline ?? 'General'}`,
      `- **Language**: ${activeConv.language.toUpperCase()}`,
      `- **Exported**: ${new Date().toISOString().slice(0, 10)}`,
      '',
    ];
    for (const m of messages) {
      lines.push(`## ${m.role === 'user' ? 'Researcher' : 'GNEXIA AI Assistant'}`);
      lines.push('');
      lines.push(m.content);
      lines.push('');
    }
    downloadMarkdown(`gnexia-conversation-${activeConv.id}.md`, lines.join('\n'));
  };

  return (
    <div dir={dir} className="space-y-5 pb-10">
      <div className="flex flex-col gap-3 border-b border-[#DCE3EC] pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#10253F]">
            AI Research Assistant
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Server-side academic mentoring connected to your projects and saved references. Never invents references or DOIs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {activeConv ? (
            <Button variant="secondary" size="sm" onClick={handleExportConversation}>
              <Download className="h-4 w-4" />
              <span>Export conversation</span>
            </Button>
          ) : null}
          <Button size="sm" onClick={() => void handleCreateConversation()}>
            <Plus className="h-4 w-4" />
            <span>New conversation</span>
          </Button>
        </div>
      </div>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
      {notice ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#18A6A6]/35 bg-[#E6F6F6] px-4 py-2.5 text-sm text-[#10253F]">
          <span>{notice.text}</span>
          <div className="flex items-center gap-3">
            {notice.docId ? (
              <button
                type="button"
                onClick={() => navigate(`/writing-studio?doc=${notice.docId}`)}
                className="font-semibold text-[#244C75] hover:underline"
              >
                Open document
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs text-[#475569]"
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Conversation history sidebar */}
        <aside className="rounded-lg border border-[#DCE3EC] bg-white p-4 space-y-3 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#10253F]">Conversations</h2>
            <span className="text-xs tabular-nums text-[#64748B]">{conversations.length}</span>
          </div>

          {loadingList ? (
            <div className="flex justify-center py-8 text-[#64748B]">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : conversations.length === 0 ? (
            <p className="text-xs leading-relaxed text-[#64748B]">
              Start a conversation to save your academic questions, summaries, and methodology explanations securely.
            </p>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {conversations.map((conv) => {
                const active = conv.id === activeConvId;
                const isRenaming = renamingId === conv.id;
                return (
                  <div
                    key={conv.id}
                    className={`rounded-md border p-2.5 text-xs ${
                      active
                        ? 'border-[#18A6A6] bg-[#E6F6F6]/60'
                        : 'border-[#EEF2F6] bg-[#FAFBFD] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {isRenaming ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          className="w-full rounded border border-[#18A6A6] px-2 py-1 text-xs"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            className="text-[#64748B]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRenameSubmit(conv.id)}
                            className="font-semibold text-[#244C75]"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveConvId(conv.id)}
                          className="flex-1 text-start"
                        >
                          <div className="font-semibold text-[#10253F] line-clamp-2">
                            {conv.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                            {conv.language.toUpperCase()} · {conv.messageCount ?? 0} msgs
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label="Rename conversation"
                            onClick={() => {
                              setRenamingId(conv.id);
                              setRenameText(conv.title);
                            }}
                            className="p-1 text-[#64748B] hover:text-[#10253F]"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete conversation"
                            onClick={() => setDeleteTarget(conv)}
                            className="p-1 text-[#64748B] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Main Chat Panel */}
        <section className="flex flex-col rounded-lg border border-[#DCE3EC] bg-white lg:col-span-9 min-h-[600px]">
          {/* Context controls */}
          <div className="grid grid-cols-1 gap-3 border-b border-[#EEF2F6] p-4 sm:grid-cols-3">
            <Select
              label="Project context"
              value={selectedProjectId}
              onChange={(e) => void handleContextChange({ projectId: e.target.value })}
              options={[
                { value: '', label: 'General (no project)' },
                ...projects.map((p) => ({ value: String(p.id), label: p.title })),
              ]}
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#10253F]">Discipline</label>
              <input
                type="text"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value)}
                onBlur={() => void handleContextChange({ discipline })}
                placeholder="e.g., Public Health, Economics"
                className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3 text-sm focus:border-[#18A6A6] focus:outline-none"
              />
            </div>
            <Select
              label="Response language"
              value={responseLang}
              onChange={(e) =>
                void handleContextChange({ language: e.target.value as SupportedLocale })
              }
              options={[
                { value: 'en', label: 'English (EN)' },
                { value: 'fr', label: 'Français (FR)' },
                { value: 'ar', label: 'العربية (AR)' },
              ]}
            />
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {loadingMessages ? (
              <div className="flex justify-center py-12 text-[#64748B]">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <div className="mx-auto max-w-2xl py-8 text-center space-y-4">
                <Sparkles className="mx-auto h-7 w-7 text-[#18A6A6]" />
                <h2 className="font-serif text-xl font-semibold text-[#10253F]">
                  How can I support your research today?
                </h2>
                <p className="text-xs leading-relaxed text-[#64748B]">
                  Ask about research concepts, study designs, summarizing text, comparing findings, citation styles, literature review planning, or publication requirements. Responses distinguish facts from suggestions and never invent DOIs or references.
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-start pt-2">
                  {STARTER_PROMPTS.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => void handleSend(sp)}
                      className="rounded-md border border-[#DCE3EC] bg-[#FAFBFD] px-3.5 py-2.5 text-xs leading-relaxed text-[#334155] transition-colors hover:border-[#18A6A6] hover:text-[#10253F]"
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-lg border px-4 py-3 text-sm leading-relaxed space-y-2 ${
                      msg.role === 'user'
                        ? 'border-[#244C75]/25 bg-[#EEF3F8] text-[#10253F]'
                        : 'border-[#DCE3EC] bg-white text-[#202B3C]'
                    }`}
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                      {msg.role === 'user' ? 'You' : 'GNEXIA AI Assistant'}
                    </div>
                    <div
                      dir={responseLang === 'ar' ? 'rtl' : 'ltr'}
                      className="whitespace-pre-wrap"
                    >
                      {msg.content}
                    </div>
                    {msg.role === 'assistant' ? (
                      <div className="flex flex-wrap items-center gap-3 border-t border-[#EEF2F6] pt-2 text-xs text-[#475569]">
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg)}
                          className="inline-flex items-center gap-1 hover:text-[#10253F]"
                        >
                          {copiedId === msg.id ? (
                            <Check className="h-3.5 w-3.5 text-[#0E7C7B]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleSave(msg)}
                          className={`inline-flex items-center gap-1 ${
                            msg.isSaved ? 'text-[#0E7C7B] font-medium' : 'hover:text-[#10253F]'
                          }`}
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${msg.isSaved ? 'fill-current' : ''}`} />
                          <span>{msg.isSaved ? 'Saved' : 'Save response'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDocModalMsg(msg);
                            setDocMode(studioDocs.length > 0 ? 'append' : 'create');
                            setNewDocTitle(`AI Research Notes — ${activeConv?.title ?? 'Draft'}`);
                          }}
                          className="inline-flex items-center gap-1 hover:text-[#244C75]"
                        >
                          <FilePenLine className="h-3.5 w-3.5" />
                          <span>Add to document</span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              ))
            )}
            {sending ? (
              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <Loader2 className="h-4 w-4 animate-spin text-[#18A6A6]" />
                <span>Drafting response…</span>
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-[#EEF2F6] p-4 space-y-2">
            <div className="flex gap-2">
              <textarea
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder="Ask a research question, paste text to summarize, or plan your literature review…"
                className="flex-1 rounded-md border border-[#DCE3EC] bg-[#FAFBFD] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
              />
              <Button disabled={sending || prompt.trim().length < 2} onClick={() => void handleSend()}>
                <Send className="h-4 w-4" />
                <span>Send</span>
              </Button>
            </div>
            <p className="text-[11px] text-[#64748B]">
              Academic integrity safeguard: Always verify suggestions against primary peer-reviewed literature and official journal guidelines.
            </p>
          </div>
        </section>
      </div>

      {/* Add to Writing Studio modal */}
      {docModalMsg ? (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#10253F]/45 p-4">
          <div className="w-full max-w-md rounded-lg border border-[#DCE3EC] bg-white p-6 shadow-xl space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#10253F]">Add response to Writing Studio</h2>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={studioDocs.length === 0}
                onClick={() => setDocMode('append')}
                className={`flex-1 rounded-md border px-3 py-2 text-xs font-medium ${
                  docMode === 'append'
                    ? 'border-[#18A6A6] bg-[#E6F6F6] text-[#10253F]'
                    : 'border-[#DCE3EC] text-[#475569]'
                } disabled:opacity-50`}
              >
                Append to existing
              </button>
              <button
                type="button"
                onClick={() => setDocMode('create')}
                className={`flex-1 rounded-md border px-3 py-2 text-xs font-medium ${
                  docMode === 'create'
                    ? 'border-[#18A6A6] bg-[#E6F6F6] text-[#10253F]'
                    : 'border-[#DCE3EC] text-[#475569]'
                }`}
              >
                Create new draft
              </button>
            </div>
            {docMode === 'append' ? (
              <Select
                label="Choose document"
                value={targetDocId}
                onChange={(e) => setTargetDocId(e.target.value)}
                options={studioDocs.map((d) => ({ value: String(d.id), label: d.title }))}
              />
            ) : (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#10253F]">Document title</label>
                <input
                  type="text"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  className="min-h-[40px] rounded-md border border-[#DCE3EC] px-3 text-sm"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setDocModalMsg(null)}>Cancel</Button>
              <Button disabled={sendingToDoc} onClick={() => void handleConfirmSendToDoc()}>
                {sendingToDoc ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Add to Studio</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete conversation?"
        description="This permanently deletes this conversation and its messages. Documents already sent to Writing Studio are kept."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
