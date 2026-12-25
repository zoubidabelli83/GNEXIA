import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import type { NavItemConfig } from '../config/navigation.ts';
import { Card } from '../components/ui/Card.tsx';
import { Button } from '../components/ui/Button.tsx';
import { SemanticScholarSearchPanel } from '../components/integrations/SemanticScholarSearchPanel.tsx';
import { OrcidIntegrationCard } from '../components/integrations/OrcidIntegrationCard.tsx';

interface ModuleFoundationPageProps {
  item: NavItemConfig;
}

export function ModuleFoundationPage({ item }: ModuleFoundationPageProps) {
  const { t, locale, dir } = useI18n();

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DCE3EC] pb-6">
        <p className="text-xs font-semibold text-[#18A6A6] mb-2">
          {t.workspace.moduleFoundationNotice}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F]">
          {t.nav.items[item.labelKey]}
        </h1>
        <p className="mt-2 text-sm md:text-base text-[#4B5B70] max-w-2xl leading-relaxed">
          {item.description[locale]}
        </p>
      </div>

      <Card padding="lg" surface="white">
        <h2 className="text-sm font-semibold text-[#10253F] mb-4">
          {t.workspace.modulePlannedScope}
        </h2>
        <ul className="space-y-3 divide-y divide-[#E8EDF3]">
          {item.capabilities[locale].map((capability, idx) => (
            <li
              key={capability}
              className="pt-3 first:pt-0 flex items-baseline gap-3 text-sm text-[#4B5B70]"
            >
              <span className="font-mono text-xs tabular-nums text-[#18A6A6] shrink-0">
                0{idx + 1}
              </span>
              <span>{capability}</span>
            </li>
          ))}
        </ul>

        <div className="mt-8 pt-6 border-t border-[#DCE3EC] flex flex-wrap items-center justify-between gap-4">
          <span className="font-mono text-xs text-[#64748B]">{item.path}</span>
          <Link to="/workspace">
            <Button variant="secondary" size="sm">
              <ArrowLeft
                className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
              {t.workspace.returnToOverview}
            </Button>
          </Link>
        </div>
      </Card>

      {item.id === 'literature' ? <SemanticScholarSearchPanel /> : null}
      {item.id === 'settings' ? <OrcidIntegrationCard /> : null}
    </div>
  );
}
