import { I18nProvider } from './i18n/I18nContext.tsx';
import { AuthProvider } from './auth/AuthContext.tsx';
import { ToastProvider } from './components/ui/Toast.tsx';
import { ErrorBoundary } from './components/errors/ErrorBoundary.tsx';
import { AppRouter } from './router/AppRouter.tsx';

export default function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <AuthProvider>
          <ToastProvider>
            <AppRouter />
          </ToastProvider>
        </AuthProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}
