import { useI18n } from '../../i18n/I18nContext.tsx';
import { SUPPORTED_LOCALES } from '../../i18n/types.ts';

interface LanguageSwitcherProps {
  variant?: 'light' | 'dark';
}

export function LanguageSwitcher({ variant = 'light' }: LanguageSwitcherProps) {
  const { locale, setLocale } = useI18n();

  const containerClass =
    variant === 'dark'
      ? 'bg-white/10 border border-white/15'
      : 'bg-[#EDF1F6] border border-[#DCE3EC]';

  return (
    <div
      role="group"
      aria-label="Language selection"
      className={`inline-flex items-center gap-0.5 rounded-md p-0.5 ${containerClass}`}
    >
      {SUPPORTED_LOCALES.map((item) => {
        const active = locale === item.code;
        const activeClass =
          variant === 'dark'
            ? 'bg-white text-[#10253F] font-semibold'
            : 'bg-white text-[#10253F] font-semibold shadow-xs';
        const idleClass =
          variant === 'dark'
            ? 'text-slate-200 hover:text-white'
            : 'text-[#4B5B70] hover:text-[#10253F]';

        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLocale(item.code)}
            aria-pressed={active}
            title={item.nativeLabel}
            className={`min-h-[30px] px-2.5 py-1 text-xs rounded-[4px] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              active ? activeClass : idleClass
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
