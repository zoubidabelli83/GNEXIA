import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { publicRequest } from '../../lib/apiClient.ts';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';
import { Skeleton } from '../ui/Skeleton.tsx';
import type { ApiSuccessResponse, OrcidIntegrationStatus } from '../../types/index.ts';

export function OrcidIntegrationCard() {
  const { locale } = useI18n();
  const [status, setStatus] = useState<OrcidIntegrationStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    publicRequest<ApiSuccessResponse<OrcidIntegrationStatus>>('/integrations/orcid/status')
      .then((res) => {
        if (active) setStatus(res.data);
      })
      .catch(() => {
        if (active) {
          setStatus({
            enabled: false,
            clientIdConfigured: false,
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const copy = {
    en: {
      heading: 'ORCID Researcher Identity',
      unavailableTitle: 'Disabled until credentials are configured',
      unavailableBody:
        'ORCID authentication is optional and currently turned off because ORCID_CLIENT_ID is not set on the server. All other GNEXIA features continue working normally.',
      configuredTitle: 'Credentials configured',
      configuredBody:
        'ORCID_CLIENT_ID is present on the server. ORCID OAuth account linking will be activated in the identity integration module.',
      buttonDisabled: 'Connect ORCID (Unavailable)',
      buttonConfigured: 'Connect ORCID',
    },
    fr: {
      heading: 'Identité Chercheur ORCID',
      unavailableTitle: 'Désactivé tant que les identifiants ne sont pas configurés',
      unavailableBody:
        'L’authentification ORCID est optionnelle et actuellement désactivée car ORCID_CLIENT_ID n’est pas défini sur le serveur. Toutes les autres fonctionnalités GNEXIA fonctionnent normalement.',
      configuredTitle: 'Identifiants configurés',
      configuredBody:
        'ORCID_CLIENT_ID est défini sur le serveur. La liaison de compte ORCID OAuth sera activée dans le module d’identité.',
      buttonDisabled: 'Connecter ORCID (Indisponible)',
      buttonConfigured: 'Connecter ORCID',
    },
    ar: {
      heading: 'هوية الباحث ORCID',
      unavailableTitle: 'معطّل مؤقتاً حتى يتم إعداد بيانات الاعتماد',
      unavailableBody:
        'المصادقة عبر ORCID اختيارية ومعطّلة حالياً لأن المتغير ORCID_CLIENT_ID غير مضبوط على الخادم. تستمر جميع ميزات GNEXIA الأخرى بالعمل بشكل طبيعي.',
      configuredTitle: 'تم إعداد بيانات الاعتماد',
      configuredBody:
        'تم العثور على ORCID_CLIENT_ID على الخادم. سيتم تفعيل ربط الحساب عبر ORCID في وحدة الهوية الأكاديمية.',
      buttonDisabled: 'ربط ORCID (غير متاح)',
      buttonConfigured: 'ربط ORCID',
    },
  }[locale];

  return (
    <Card padding="lg" surface="white" className="space-y-4">
      <h2 className="text-base font-semibold text-[#10253F]">{copy.heading}</h2>

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-10 w-full max-w-lg" />
        </div>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-sm font-medium text-[#202B3C]">
              {status?.enabled ? copy.configuredTitle : copy.unavailableTitle}
            </p>
            <p className="text-sm text-[#4B5B70] leading-relaxed">
              {status?.enabled ? copy.configuredBody : copy.unavailableBody}
            </p>
          </div>

          <Button variant="secondary" size="sm" disabled>
            {status?.enabled ? copy.buttonConfigured : copy.buttonDisabled}
          </Button>
        </div>
      )}
    </Card>
  );
}
