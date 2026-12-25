import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { authenticatedRequest, publicRequest } from '../../lib/apiClient.ts';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';
import { Input } from '../ui/Input.tsx';
import { ErrorBanner } from '../ui/ErrorBanner.tsx';
import { Skeleton } from '../ui/Skeleton.tsx';
import type {
  ApiSuccessResponse,
  ExternalIntegrationsStatus,
  SemanticScholarMode,
  SemanticScholarSearchResponse,
} from '../../types/index.ts';

function isSafeHttpUrl(raw: string | null): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function SemanticScholarSearchPanel() {
  const { locale } = useI18n();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SemanticScholarMode | null>(null);
  const [results, setResults] = useState<SemanticScholarSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    publicRequest<ApiSuccessResponse<ExternalIntegrationsStatus>>('/integrations/status')
      .then((res) => {
        if (active) {
          setMode(res.data.semanticScholar.mode);
        }
      })
      .catch(() => {
        // Keep panel usable even if status lookup fails transiently
      });
    return () => {
      active = false;
    };
  }, []);

  const copy = {
    en: {
      heading: 'Semantic Scholar Search',
      publicMode: 'Using public Semantic Scholar endpoint (no API key required)',
      authMode: 'Using authenticated Semantic Scholar API key',
      label: 'Search academic papers',
      placeholder: 'e.g., transformer architectures climate modeling',
      button: 'Search',
      searching: 'Searching...',
      empty: 'No matching papers returned for this query.',
      citations: 'citations',
      openPdf: 'Open PDF',
      viewPaper: 'View record',
      validation: 'Please enter at least 2 characters to search.',
    },
    fr: {
      heading: 'Recherche Semantic Scholar',
      publicMode: 'Point de terminaison public Semantic Scholar (aucune clé API requise)',
      authMode: 'Clé API Semantic Scholar configurée',
      label: 'Rechercher des articles scientifiques',
      placeholder: 'ex., modélisation climatique par réseaux de neurones',
      button: 'Rechercher',
      searching: 'Recherche...',
      empty: 'Aucun article correspondant trouvé pour cette requête.',
      citations: 'citations',
      openPdf: 'Ouvrir PDF',
      viewPaper: 'Voir la notice',
      validation: 'Veuillez saisir au moins 2 caractères.',
    },
    ar: {
      heading: 'البحث في Semantic Scholar',
      publicMode: 'استخدام الواجهة العامة لـ Semantic Scholar (لا يتطلب مفتاح API)',
      authMode: 'استخدام مفتاح API المعتمد لـ Semantic Scholar',
      label: 'البحث عن الأوراق العلمية',
      placeholder: 'مثال: تعلم الآلة في التنبؤ المناخي',
      button: 'بحث',
      searching: 'جارٍ البحث...',
      empty: 'لم يتم العثور على أوراق مطابقة لهذا البحث.',
      citations: 'استشهاد',
      openPdf: 'فتح PDF',
      viewPaper: 'عرض السجل',
      validation: 'يرجى إدخال حرفين على الأقل للبحث.',
    },
  }[locale];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setError(copy.validation);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ q: trimmed, limit: '6' });
      const res = await authenticatedRequest<ApiSuccessResponse<SemanticScholarSearchResponse>>(
        `/integrations/semantic-scholar/search?${params.toString()}`,
      );
      setResults(res.data);
      setMode(res.data.mode);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to query Semantic Scholar right now.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card padding="lg" surface="white" className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-[#10253F]">{copy.heading}</h2>
        {mode ? (
          <p className="text-xs text-[#64748B]">
            {mode === 'authenticated' ? copy.authMode : copy.publicMode}
          </p>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 min-w-0">
          <Input
            label={copy.label}
            placeholder={copy.placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Button type="submit" variant="primary" size="md" disabled={loading}>
          <Search className="w-4 h-4" aria-hidden="true" />
          {loading ? copy.searching : copy.button}
        </Button>
      </form>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {loading ? (
        <div className="space-y-3 pt-2">
          <Skeleton className="h-16 w-full rounded-md" />
          <Skeleton className="h-16 w-full rounded-md" />
        </div>
      ) : results ? (
        results.papers.length === 0 ? (
          <p className="pt-2 text-sm text-[#4B5B70]">{copy.empty}</p>
        ) : (
          <div className="divide-y divide-[#DCE3EC] border-t border-[#DCE3EC]">
            {results.papers.map((paper) => {
              const authorsText = paper.authors.slice(0, 4).map((a) => a.name).join(', ');
              const safeUrl = isSafeHttpUrl(paper.url) ? paper.url : null;
              const safePdf = isSafeHttpUrl(paper.openAccessPdfUrl) ? paper.openAccessPdfUrl : null;

              return (
                <article key={paper.paperId} className="py-4 space-y-1.5">
                  <h3 className="text-sm font-semibold text-[#10253F] leading-snug">
                    {paper.title}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {authorsText ? <span>{authorsText}</span> : null}
                    {authorsText && paper.year ? <span className="mx-1.5" aria-hidden="true">·</span> : null}
                    {paper.year ? <span className="tabular-nums">{paper.year}</span> : null}
                    {paper.venue ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{paper.venue}</span>
                      </>
                    ) : null}
                    {typeof paper.citationCount === 'number' ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="tabular-nums font-mono">
                          {paper.citationCount} {copy.citations}
                        </span>
                      </>
                    ) : null}
                  </p>
                  {paper.abstract ? (
                    <p className="text-xs text-[#4B5B70] leading-relaxed line-clamp-2">
                      {paper.abstract}
                    </p>
                  ) : null}
                  {safeUrl || safePdf ? (
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium">
                      {safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-2"
                        >
                          {copy.viewPaper}
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ) : null}
                      {safePdf ? (
                        <a
                          href={safePdf}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#18A6A6] hover:text-[#118282] hover:underline underline-offset-2"
                        >
                          {copy.openPdf}
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )
      ) : null}
    </Card>
  );
}
