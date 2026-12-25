import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { BrandMark } from './BrandMark.tsx';
import { LanguageSwitcher } from '../ui/LanguageSwitcher.tsx';

export function Footer() {
  const { t } = useI18n();

  return (
    <footer className="border-t border-[#DCE3EC] bg-[#10253F] text-white">
      <div className="mx-auto max-w-[1280px] px-6 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-4 space-y-4">
            <BrandMark invert />
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              {t.footer.description}
            </p>
            <p className="text-xs font-medium text-[#5ED4D4]">{t.brand.concept}</p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">{t.footer.platformHeading}</h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  {t.nav.backToHome}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link to="/features" className="hover:text-white transition-colors">
                  {t.nav.features}
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-white transition-colors">
                  {t.nav.pricing}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">{t.footer.lifecycleHeading}</h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link to="/workspace/discover" className="hover:text-white transition-colors">
                  {t.stages.discover}
                </Link>
              </li>
              <li>
                <Link to="/workspace/literature" className="hover:text-white transition-colors">
                  {t.stages.analyse}
                </Link>
              </li>
              <li>
                <Link to="/workspace/manuscript" className="hover:text-white transition-colors">
                  {t.stages.write}
                </Link>
              </li>
              <li>
                <Link to="/workspace/publish" className="hover:text-white transition-colors">
                  {t.stages.publish}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">Legal</h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors">
                  {t.nav.privacy}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  {t.nav.terms}
                </Link>
              </li>
              <li>
                <Link to="/workspace" className="hover:text-white transition-colors">
                  {t.nav.workspace}
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">{t.footer.languagesHeading}</h3>
            <LanguageSwitcher variant="dark" />
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>{t.footer.copyright}</p>
          <p>{t.brand.slogan}</p>
        </div>
      </div>
    </footer>
  );
}
