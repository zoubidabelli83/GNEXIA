import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { WORKSPACE_NAVIGATION, type NavGroupKey } from '../config/navigation.ts';
import { useI18n } from '../i18n/I18nContext.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Button } from '../components/ui/Button.tsx';
import { SectionHeading } from '../components/ui/SectionHeading.tsx';

export function FeaturesPage() {
  const { t, locale, dir } = useI18n();
  const [selectedGroup, setSelectedGroup] = useState<'all' | NavGroupKey>('all');

  const visibleGroups =
    selectedGroup === 'all'
      ? WORKSPACE_NAVIGATION
      : WORKSPACE_NAVIGATION.filter((group) => group.key === selectedGroup);

  return (
    <div>
      <section className="bg-[#F5F7FA] border-b border-[#DCE3EC] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-6 space-y-8">
          <SectionHeading
            eyebrow="Platform Modules"
            title="Every module mapped to the complete academic lifecycle."
            subtitle="All planned and active GNEXIA modules are registered in the central navigation configuration and link directly to their workspace route."
          />

          {/* Interactive category filter control */}
          <div
            role="group"
            aria-label="Filter modules by lifecycle group"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#E7ECF2] rounded-lg w-fit"
          >
            <button
              type="button"
              onClick={() => setSelectedGroup('all')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedGroup === 'all'
                  ? 'bg-white text-[#10253F] shadow-xs'
                  : 'text-[#4B5B70] hover:text-[#10253F]'
              }`}
            >
              All Modules
            </button>
            {WORKSPACE_NAVIGATION.map((group) => (
              <button
                key={group.key}
                type="button"
                onClick={() => setSelectedGroup(group.key)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedGroup === group.key
                    ? 'bg-white text-[#10253F] shadow-xs'
                    : 'text-[#4B5B70] hover:text-[#10253F]'
                }`}
              >
                {t.nav.groups[group.key]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-6 space-y-14">
          {visibleGroups.map((group) => (
            <div key={group.key} className="space-y-6">
              <div className="border-b border-[#DCE3EC] pb-3 flex items-baseline justify-between gap-4">
                <h2 className="text-xl font-semibold text-[#10253F]">
                  {t.nav.groups[group.key]}
                </h2>
                <span className="font-mono text-xs tabular-nums text-[#64748B]">
                  {group.items.length} module{group.items.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {group.items.map((item) => (
                  <Card
                    key={item.id}
                    padding="md"
                    surface="subtle"
                    className="flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-3">
                      <p className="text-xs font-medium text-[#64748B]">
                        {item.implemented ? 'Available in Workspace' : 'Planned Module'}
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-[11px]">{item.path}</span>
                      </p>
                      <h3 className="text-lg font-semibold text-[#10253F]">
                        {t.nav.items[item.labelKey]}
                      </h3>
                      <p className="text-sm text-[#4B5B70] leading-relaxed">
                        {item.description[locale]}
                      </p>
                      <ul className="space-y-1.5 pt-1 text-xs text-[#4B5B70]">
                        {item.capabilities[locale].map((cap) => (
                          <li key={cap} className="flex items-start gap-2">
                            <span className="text-[#18A6A6] font-bold" aria-hidden="true">
                              ·
                            </span>
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      to={item.path}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-4 decoration-[#18A6A6]"
                    >
                      Open module route
                      <ArrowRight
                        className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </Link>
                  </Card>
                ))}
              </div>
            </div>
          ))}

          <div className="pt-8 border-t border-[#DCE3EC] flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#4B5B70]">
              Ready to open your connected academic research workspace?
            </p>
            <Link to="/workspace">
              <Button variant="primary">{t.nav.getStarted}</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
