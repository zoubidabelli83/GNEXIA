import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Database,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest, ApiClientError } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { Select } from '../components/ui/Select.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import type {
  AcademicTemplate,
  AdminMetrics,
  AdminUserRow,
  Announcement,
  FaqItem,
  UserRole,
} from '../types/index.ts';

type AdminTab = 'overview' | 'users' | 'content' | 'system';

interface ContentPayload {
  templates: AcademicTemplate[];
  faqs: FaqItem[];
  announcements: Announcement[];
  journals: Array<{
    id: number;
    title: string;
    publisher: string | null;
    issn: string | null;
    verificationStatus: string;
    ownerEmail: string | null;
  }>;
  phraseCategories: Array<{ key: string; label: string; entryCount: number }>;
}

interface SystemPayload {
  databaseOk: boolean;
  integrations: {
    crossref: boolean;
    openalex: boolean;
    geminiConfigured: boolean;
    semanticScholar: { available: boolean; mode: string; apiKeyConfigured: boolean };
    orcid: { enabled: boolean; clientIdConfigured: boolean; message: string };
  };
  aiUsage: Array<{
    id: number;
    module: string;
    modelUsed: string;
    promptChars: number;
    responseChars: number;
    status: string;
    createdAt: string;
  }>;
  errors: Array<{
    id: number;
    route: string;
    method: string;
    statusCode: number;
    message: string;
    createdAt: string;
  }>;
  audits: Array<{
    id: number;
    action: string;
    targetType: string;
    targetId: string | null;
    actorEmail: string | null;
    createdAt: string;
  }>;
}

export function AdminDashboardPage() {
  const { dir } = useI18n();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [usersList, setUsersList] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [suspendTarget, setSuspendTarget] = useState<AdminUserRow | null>(null);

  const [content, setContent] = useState<ContentPayload | null>(null);
  const [system, setSystem] = useState<SystemPayload | null>(null);

  // Content quick-add forms
  const [tplTitle, setTplTitle] = useState('');
  const [tplCategory, setTplCategory] = useState('Research Article');
  const [tplDesc, setTplDesc] = useState('');
  const [tplBody, setTplBody] = useState('');

  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    setForbidden(false);
    try {
      const [mRes, uRes, cRes, sRes] = await Promise.all([
        authenticatedRequest<{ data: AdminMetrics }>('/admin/metrics'),
        authenticatedRequest<{ data: AdminUserRow[] }>('/admin/users'),
        authenticatedRequest<{ data: ContentPayload }>('/admin/content'),
        authenticatedRequest<{ data: SystemPayload }>('/admin/system'),
      ]);
      setMetrics(mRes.data);
      setUsersList(uRes.data);
      setContent(cRes.data);
      setSystem(sRes.data);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 403) {
        setForbidden(true);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load Administration console.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const reloadUsers = async () => {
    const qs = new URLSearchParams();
    if (userSearch.trim()) qs.set('q', userSearch.trim());
    if (roleFilter !== 'all') qs.set('role', roleFilter);
    if (statusFilter !== 'all') qs.set('status', statusFilter);
    const res = await authenticatedRequest<{ data: AdminUserRow[] }>(
      `/admin/users${qs.toString() ? `?${qs.toString()}` : ''}`,
    );
    setUsersList(res.data);
  };

  const handleRoleChange = async (user: AdminUserRow, role: UserRole) => {
    try {
      const res = await authenticatedRequest<{ data: AdminUserRow }>(`/admin/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setUsersList((prev) => prev.map((u) => (u.id === user.id ? res.data : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user role.');
    }
  };

  const handleToggleSuspend = async (user: AdminUserRow) => {
    const nextStatus = user.accountStatus === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await authenticatedRequest<{ data: AdminUserRow }>(`/admin/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ accountStatus: nextStatus }),
      });
      setUsersList((prev) => prev.map((u) => (u.id === user.id ? res.data : u)));
      setSuspendTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update account status.');
    }
  };

  const handleCreateTemplate = async () => {
    if (!tplTitle.trim() || !tplDesc.trim() || tplBody.trim().length < 10) return;
    try {
      await authenticatedRequest('/admin/templates', {
        method: 'POST',
        body: JSON.stringify({
          title: tplTitle.trim(),
          category: tplCategory.trim(),
          description: tplDesc.trim(),
          contentTemplate: tplBody.trim(),
          language: 'en',
          isActive: true,
        }),
      });
      setTplTitle('');
      setTplDesc('');
      setTplBody('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create template.');
    }
  };

  const handleCreateFaq = async () => {
    if (!faqQ.trim() || !faqA.trim()) return;
    try {
      await authenticatedRequest('/admin/faqs', {
        method: 'POST',
        body: JSON.stringify({
          question: faqQ.trim(),
          answer: faqA.trim(),
          language: 'en',
          sortOrder: 0,
          isPublished: true,
        }),
      });
      setFaqQ('');
      setFaqA('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add FAQ item.');
    }
  };

  const handleCreateAnnouncement = async () => {
    if (!annTitle.trim() || !annBody.trim()) return;
    try {
      await authenticatedRequest('/admin/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title: annTitle.trim(),
          body: annBody.trim(),
          severity: 'info',
          isActive: true,
        }),
      });
      setAnnTitle('');
      setAnnBody('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post announcement.');
    }
  };

  if (forbidden) {
    return (
      <div dir={dir} className="mx-auto max-w-lg py-16 text-center space-y-3">
        <ShieldAlert className="mx-auto h-10 w-10 text-[#B91C1C]" />
        <h1 className="font-serif text-2xl font-semibold text-[#10253F]">
          Administrator access required
        </h1>
        <p className="text-sm text-[#475569]">
          This workspace is restricted strictly to authorized GNEXIA administrators. Access is verified on the backend.
        </p>
      </div>
    );
  }

  return (
    <div dir={dir} className="space-y-6 pb-12">
      <div className="border-b border-[#DCE3EC] pb-5">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#10253F]">
          Administration Dashboard
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Live platform metrics, RBAC user governance, academic content management, API readiness, and audit trails.
        </p>
      </div>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <div className="flex flex-wrap gap-2 border-b border-[#DCE3EC]">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'users', label: 'Users' },
            { id: 'content', label: 'Content' },
            { id: 'system', label: 'System & Audit' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium ${
              tab === t.id
                ? 'border-[#18A6A6] text-[#10253F]'
                : 'border-transparent text-[#64748B] hover:text-[#10253F]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-[#64748B]">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : null}

      {/* OVERVIEW */}
      {!loading && tab === 'overview' && metrics ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            {[
              { label: 'Total users', value: metrics.totalUsers },
              { label: 'Active (30d)', value: metrics.activeUsers },
              { label: 'Projects', value: metrics.totalProjects },
              { label: 'References', value: metrics.totalReferences },
              { label: 'Documents', value: metrics.totalDocuments },
              { label: 'AI calls', value: metrics.aiCallsTotal },
            ].map((m) => (
              <div key={m.label} className="rounded-lg border border-[#DCE3EC] bg-white p-4">
                <div className="text-xs text-[#64748B]">{m.label}</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-[#10253F]">
                  {m.value.toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#18A6A6]" />
              <h2 className="text-sm font-semibold text-[#10253F]">Recent platform activity</h2>
            </div>
            <div className="divide-y divide-[#EEF2F6]">
              {metrics.recentActivity.length === 0 ? (
                <p className="py-4 text-xs text-[#64748B]">No recent activity recorded yet.</p>
              ) : (
                metrics.recentActivity.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <span className="font-semibold text-[#10253F]">{a.action.replace(/_/g, ' ')}</span>
                      <span className="text-[#475569]"> · {a.entityTitle}</span>
                      {a.userEmail ? <span className="text-[#64748B]"> ({a.userEmail})</span> : null}
                    </div>
                    <span className="tabular-nums text-[#64748B]">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* USERS */}
      {!loading && tab === 'users' ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-4 grid grid-cols-1 gap-3 md:grid-cols-4 items-end">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] start-3" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name or email…"
                className="min-h-[42px] w-full rounded-md border border-[#DCE3EC] ps-9 pe-3 text-sm"
              />
            </div>
            <Select
              label="Role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All roles' },
                { value: 'student', label: 'Student' },
                { value: 'researcher', label: 'Researcher' },
                { value: 'supervisor', label: 'Supervisor' },
                { value: 'administrator', label: 'Administrator' },
              ]}
            />
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <Select
                  label="Status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  options={[
                    { value: 'all', label: 'All statuses' },
                    { value: 'active', label: 'Active' },
                    { value: 'suspended', label: 'Suspended' },
                  ]}
                />
              </div>
              <Button size="sm" onClick={() => void reloadUsers()}>Filter</Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#DCE3EC] bg-white">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-[#EEF2F6] bg-[#FAFBFD] text-[#475569]">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">User</th>
                  <th className="px-4 py-3 text-start font-semibold">Role</th>
                  <th className="px-4 py-3 text-start font-semibold">Status</th>
                  <th className="px-4 py-3 text-start font-semibold">Joined</th>
                  <th className="px-4 py-3 text-end font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F6]">
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#10253F]">{u.displayName}</div>
                      <div className="text-[#64748B]">{u.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                        className="rounded border border-[#DCE3EC] bg-white px-2 py-1 text-xs"
                      >
                        <option value="student">student</option>
                        <option value="researcher">researcher</option>
                        <option value="supervisor">supervisor</option>
                        <option value="administrator">administrator</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-semibold ${
                          u.accountStatus === 'suspended' ? 'text-[#B91C1C]' : 'text-[#0E7C7B]'
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#64748B]">
                      {new Date(u.createdAt).toISOString().slice(0, 10)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Button
                        variant={u.accountStatus === 'suspended' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setSuspendTarget(u)}
                      >
                        {u.accountStatus === 'suspended' ? 'Reactivate' : 'Suspend'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* CONTENT */}
      {!loading && tab === 'content' && content ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Templates */}
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#10253F]">
              Academic templates ({content.templates.length})
            </h2>
            <div className="space-y-2">
              <input
                type="text"
                value={tplTitle}
                onChange={(e) => setTplTitle(e.target.value)}
                placeholder="Template title"
                className="w-full min-h-[38px] rounded-md border border-[#DCE3EC] px-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={tplCategory}
                  onChange={(e) => setTplCategory(e.target.value)}
                  placeholder="Category"
                  className="min-h-[38px] rounded-md border border-[#DCE3EC] px-3 text-xs"
                />
                <input
                  type="text"
                  value={tplDesc}
                  onChange={(e) => setTplDesc(e.target.value)}
                  placeholder="Short description"
                  className="min-h-[38px] rounded-md border border-[#DCE3EC] px-3 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={tplBody}
                onChange={(e) => setTplBody(e.target.value)}
                placeholder="Template structure content…"
                className="w-full rounded-md border border-[#DCE3EC] px-3 py-2 text-xs"
              />
              <Button size="sm" onClick={() => void handleCreateTemplate()}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add template</span>
              </Button>
            </div>
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {content.templates.map((tpl) => (
                <div key={tpl.id} className="flex items-center justify-between border-t border-[#EEF2F6] pt-2 text-xs">
                  <div>
                    <div className="font-semibold text-[#10253F]">{tpl.title}</div>
                    <div className="text-[#64748B]">{tpl.category}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await authenticatedRequest(`/admin/templates/${tpl.id}`, { method: 'DELETE' });
                      await loadAll();
                    }}
                    className="text-[#94A3B8] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* FAQs */}
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#10253F]">FAQs ({content.faqs.length})</h2>
            <div className="space-y-2">
              <input
                type="text"
                value={faqQ}
                onChange={(e) => setFaqQ(e.target.value)}
                placeholder="Question"
                className="w-full min-h-[38px] rounded-md border border-[#DCE3EC] px-3 text-xs"
              />
              <textarea
                rows={2}
                value={faqA}
                onChange={(e) => setFaqA(e.target.value)}
                placeholder="Answer"
                className="w-full rounded-md border border-[#DCE3EC] px-3 py-2 text-xs"
              />
              <Button size="sm" onClick={() => void handleCreateFaq()}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add FAQ</span>
              </Button>
            </div>
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {content.faqs.map((f) => (
                <div key={f.id} className="flex items-start justify-between border-t border-[#EEF2F6] pt-2 text-xs">
                  <div className="font-semibold text-[#10253F]">{f.question}</div>
                  <button
                    type="button"
                    onClick={async () => {
                      await authenticatedRequest(`/admin/faqs/${f.id}`, { method: 'DELETE' });
                      await loadAll();
                    }}
                    className="text-[#94A3B8] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Announcements */}
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#10253F]">
              Announcements ({content.announcements.length})
            </h2>
            <div className="space-y-2">
              <input
                type="text"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Announcement title"
                className="w-full min-h-[38px] rounded-md border border-[#DCE3EC] px-3 text-xs"
              />
              <textarea
                rows={2}
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="Announcement message"
                className="w-full rounded-md border border-[#DCE3EC] px-3 py-2 text-xs"
              />
              <Button size="sm" onClick={() => void handleCreateAnnouncement()}>
                <Plus className="h-3.5 w-3.5" />
                <span>Post announcement</span>
              </Button>
            </div>
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {content.announcements.map((a) => (
                <div key={a.id} className="flex items-start justify-between border-t border-[#EEF2F6] pt-2 text-xs">
                  <div>
                    <div className="font-semibold text-[#10253F]">{a.title}</div>
                    <div className="text-[#64748B]">{a.body}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await authenticatedRequest(`/admin/announcements/${a.id}`, { method: 'DELETE' });
                      await loadAll();
                    }}
                    className="text-[#94A3B8] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Phrase Bank & Journal Records Overview */}
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#10253F]">
              Phrase-bank categories ({content.phraseCategories.length}) & journals ({content.journals.length})
            </h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {content.phraseCategories.map((c) => (
                <div key={c.key} className="flex items-center justify-between rounded border border-[#EEF2F6] px-2.5 py-1.5">
                  <span className="truncate text-[#334155]">{c.label}</span>
                  <span className="tabular-nums font-semibold text-[#10253F]">{c.entryCount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* SYSTEM */}
      {!loading && tab === 'system' && system ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[#18A6A6]" />
                <h2 className="text-sm font-semibold text-[#10253F]">Database & integrations</h2>
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#475569]">PostgreSQL health</dt>
                  <dd className="font-semibold text-[#0E7C7B]">{system.databaseOk ? 'Connected' : 'Error'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Gemini AI API</dt>
                  <dd className="font-semibold text-[#10253F]">
                    {system.integrations.geminiConfigured ? 'Configured' : 'Not configured'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Crossref API</dt>
                  <dd className="font-semibold text-[#0E7C7B]">Public active</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">OpenAlex API</dt>
                  <dd className="font-semibold text-[#0E7C7B]">Public active</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Semantic Scholar</dt>
                  <dd className="font-semibold text-[#10253F]">{system.integrations.semanticScholar.mode}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">ORCID OAuth</dt>
                  <dd className="font-semibold text-[#64748B]">
                    {system.integrations.orcid.enabled ? 'Enabled' : 'Disabled (optional)'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#10253F]">
                Recent AI usage logs ({system.aiUsage.length})
              </h2>
              <div className="max-h-[190px] overflow-y-auto divide-y divide-[#EEF2F6] text-xs">
                {system.aiUsage.length === 0 ? (
                  <p className="py-3 text-[#64748B]">No AI usage logs yet.</p>
                ) : (
                  system.aiUsage.map((log) => (
                    <div key={log.id} className="flex justify-between py-2">
                      <span>
                        {log.module} · {log.modelUsed} ({log.status})
                      </span>
                      <span className="tabular-nums text-[#64748B]">
                        {log.promptChars}→{log.responseChars} ch
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#10253F]">
              Audit logs ({system.audits.length})
            </h2>
            <div className="max-h-[240px] overflow-y-auto divide-y divide-[#EEF2F6] text-xs">
              {system.audits.length === 0 ? (
                <p className="py-3 text-[#64748B]">No administrative audit entries yet.</p>
              ) : (
                system.audits.map((a) => (
                  <div key={a.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <span>
                      <span className="font-semibold text-[#10253F]">{a.action}</span> → {a.targetType}
                      {a.targetId ? ` #${a.targetId}` : ''}{' '}
                      <span className="text-[#64748B]">({a.actorEmail ?? 'system'})</span>
                    </span>
                    <span className="tabular-nums text-[#64748B]">
                      {new Date(a.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(suspendTarget)}
        title={
          suspendTarget?.accountStatus === 'suspended'
            ? 'Reactivate user account?'
            : 'Suspend user account?'
        }
        description={
          suspendTarget?.accountStatus === 'suspended'
            ? `Restore full workspace access for ${suspendTarget?.email}.`
            : `Block API and workspace access for ${suspendTarget?.email} until reactivated.`
        }
        confirmLabel={suspendTarget?.accountStatus === 'suspended' ? 'Reactivate' : 'Suspend'}
        cancelLabel="Cancel"
        onCancel={() => setSuspendTarget(null)}
        onConfirm={() => suspendTarget && void handleToggleSuspend(suspendTarget)}
      />
    </div>
  );
}
