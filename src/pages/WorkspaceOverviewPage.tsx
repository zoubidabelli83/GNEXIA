import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { FolderPlus, Layers, Trash2 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest, ApiClientError } from '../lib/apiClient.ts';
import { createProjectSchema } from '../validation/schemas.ts';
import { Button } from '../components/ui/Button.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Input, Textarea } from '../components/ui/Input.tsx';
import { Select } from '../components/ui/Select.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import type {
  ApiSuccessResponse,
  ResearchLifecycleStage,
  ResearchProject,
} from '../types/index.ts';

export function WorkspaceOverviewPage() {
  const { t } = useI18n();
  const { firebaseUser, loading: authLoading, authError, signIn, clearAuthError } = useAuth();

  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [title, setTitle] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [stage, setStage] = useState<ResearchLifecycleStage>('discover');
  const [researchQuestion, setResearchQuestion] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);

  const loadProjects = useCallback(async () => {
    if (!firebaseUser) return;
    setLoadingProjects(true);
    setErrorMessage(null);
    try {
      const response = await authenticatedRequest<ApiSuccessResponse<ResearchProject[]>>('/projects');
      setProjects(response.data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load research projects.');
    } finally {
      setLoadingProjects(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (firebaseUser) {
      loadProjects();
    } else {
      setProjects([]);
    }
  }, [firebaseUser, loadProjects]);

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setErrorMessage(null);

    const parsed = createProjectSchema.safeParse({
      title,
      discipline,
      stage,
      researchQuestion: researchQuestion.trim() ? researchQuestion : undefined,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const mapped: Record<string, string> = {};
      for (const [key, errs] of Object.entries(flat)) {
        if (errs && errs[0]) mapped[key] = errs[0];
      }
      setFieldErrors(mapped);
      return;
    }

    setCreating(true);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ResearchProject>>('/projects', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setProjects((prev) => [res.data, ...prev]);
      setTitle('');
      setDiscipline('');
      setStage('discover');
      setResearchQuestion('');
      setShowCreateForm(false);
    } catch (error) {
      if (error instanceof ApiClientError && error.details) {
        const mapped: Record<string, string> = {};
        for (const [key, errs] of Object.entries(error.details)) {
          if (errs && errs[0]) mapped[key] = errs[0];
        }
        setFieldErrors(mapped);
      }
      setErrorMessage(error instanceof Error ? error.message : 'Unable to create project.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProject = async (projectId: number) => {
    setErrorMessage(null);
    try {
      await authenticatedRequest(`/projects/${projectId}`, { method: 'DELETE' });
      setProjects((prev) => prev.filter((item) => item.id !== projectId));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to delete project.');
    }
  };

  const stageOptions = [
    { value: 'discover', label: t.stages.discover },
    { value: 'analyse', label: t.stages.analyse },
    { value: 'write', label: t.stages.write },
    { value: 'publish', label: t.stages.publish },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#DCE3EC] pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F]">
            {t.workspace.overviewTitle}
          </h1>
          <p className="mt-2 text-sm text-[#4B5B70] max-w-2xl leading-relaxed">
            {t.workspace.overviewSubtitle}
          </p>
        </div>

        {firebaseUser && !showCreateForm ? (
          <Button variant="primary" size="sm" onClick={() => setShowCreateForm(true)}>
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            {t.workspace.newProject}
          </Button>
        ) : null}
      </div>

      {authError ? <ErrorBanner message={authError} onDismiss={clearAuthError} /> : null}
      {errorMessage ? (
        <ErrorBanner message={errorMessage} onDismiss={() => setErrorMessage(null)} />
      ) : null}

      {authLoading ? (
        <Card padding="lg">
          <div className="space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-full max-w-md" />
          </div>
        </Card>
      ) : !firebaseUser ? (
        <Card padding="lg" surface="white">
          <div className="max-w-lg space-y-4">
            <h2 className="text-lg font-semibold text-[#10253F]">
              {t.workspace.signInPromptTitle}
            </h2>
            <p className="text-sm text-[#4B5B70] leading-relaxed">
              {t.workspace.signInPromptBody}
            </p>
            <div className="pt-2">
              <Button variant="primary" onClick={signIn}>
                {t.workspace.signInButton}
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {showCreateForm ? (
            <Card padding="md" surface="white">
              <form onSubmit={handleCreateProject} className="space-y-4" noValidate>
                <h2 className="text-base font-semibold text-[#10253F]">
                  {t.workspace.newProject}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label={t.workspace.projectTitleLabel}
                    placeholder={t.workspace.projectTitlePlaceholder}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    error={fieldErrors['title']}
                    required
                  />
                  <Input
                    label={t.workspace.disciplineLabel}
                    placeholder={t.workspace.disciplinePlaceholder}
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value)}
                    error={fieldErrors['discipline']}
                    required
                  />
                </div>
                <Select
                  label={t.workspace.stageLabel}
                  options={stageOptions}
                  value={stage}
                  onChange={(e) => setStage(e.target.value as ResearchLifecycleStage)}
                />
                <Textarea
                  label={t.workspace.questionLabel}
                  placeholder={t.workspace.questionPlaceholder}
                  value={researchQuestion}
                  onChange={(e) => setResearchQuestion(e.target.value)}
                  rows={3}
                />
                <div className="flex items-center gap-3 pt-1">
                  <Button type="submit" variant="primary" size="sm" disabled={creating}>
                    {creating ? t.workspace.creatingProject : t.workspace.createProject}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowCreateForm(false)}
                  >
                    {t.workspace.cancel}
                  </Button>
                </div>
              </form>
            </Card>
          ) : null}

          <section aria-labelledby="projects-heading" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="projects-heading" className="text-base font-semibold text-[#10253F]">
                {t.workspace.projectsHeading}
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#64748B]">
                {projects.length}
              </span>
            </div>

            {loadingProjects ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full rounded-lg" />
                <Skeleton className="h-20 w-full rounded-lg" />
              </div>
            ) : projects.length === 0 ? (
              <EmptyState
                icon={<Layers className="w-5 h-5" aria-hidden="true" />}
                title={t.workspace.emptyProjectsTitle}
                description={t.workspace.emptyProjectsBody}
                action={
                  !showCreateForm ? (
                    <Button variant="primary" size="sm" onClick={() => setShowCreateForm(true)}>
                      <FolderPlus className="w-4 h-4" aria-hidden="true" />
                      {t.workspace.newProject}
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
                {projects.map((project) => (
                  <article
                    key={project.id}
                    className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-base font-semibold text-[#10253F]">{project.title}</h3>
                      <p className="text-xs text-[#64748B]">
                        <span>{project.discipline}</span>
                        <span className="mx-2" aria-hidden="true">
                          ·
                        </span>
                        <span>{t.stages[project.stage]}</span>
                        <span className="mx-2" aria-hidden="true">
                          ·
                        </span>
                        <span className="tabular-nums font-mono">
                          {new Date(project.updatedAt).toISOString().slice(0, 10)}
                        </span>
                      </p>
                      {project.researchQuestion ? (
                        <p className="pt-1 text-sm text-[#4B5B70] leading-relaxed max-w-2xl">
                          {project.researchQuestion}
                        </p>
                      ) : null}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteProject(project.id)}
                      className="text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.workspace.deleteProject}
                    </Button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
