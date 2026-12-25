import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext.tsx';
import { Button } from '../components/ui/Button.tsx';

export function NotFoundPage() {
  const { t } = useI18n();

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 py-20 text-center">
      <p className="font-mono text-sm tabular-nums font-medium text-[#18A6A6]">404</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-[#10253F]">
        {t.errors.notFoundTitle}
      </h1>
      <p className="mt-3 text-sm text-[#4B5B70] leading-relaxed">{t.errors.notFoundMessage}</p>
      <div className="mt-8 flex items-center gap-3">
        <Link to="/">
          <Button variant="primary" size="sm">
            {t.nav.backToHome}
          </Button>
        </Link>
        <Link to="/workspace">
          <Button variant="secondary" size="sm">
            {t.nav.workspace}
          </Button>
        </Link>
      </div>
    </div>
  );
}
