import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.tsx';
import { loginFormSchema } from '../../validation/schemas.ts';
import { AuthLayout } from '../../components/auth/AuthLayout.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { ErrorBanner } from '../../components/ui/ErrorBanner.tsx';

export function LoginPage() {
  const { firebaseUser, signIn, signInEmail, authError, clearAuthError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget =
    typeof (location.state as { from?: unknown } | null)?.from === 'string'
      ? ((location.state as { from: string }).from || '/dashboard')
      : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (firebaseUser) {
      navigate(redirectTarget, { replace: true });
    }
  }, [firebaseUser, navigate, redirectTarget]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setFieldErrors({});

    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const mapped: Record<string, string> = {};
      for (const [k, v] of Object.entries(flat)) {
        if (v && v[0]) mapped[k] = v[0];
      }
      setFieldErrors(mapped);
      return;
    }

    setSubmitting(true);
    const ok = await signInEmail(parsed.data.email, parsed.data.password);
    setSubmitting(false);
    if (ok) {
      navigate(redirectTarget, { replace: true });
    }
  };

  const handleGoogleLogin = async () => {
    clearAuthError();
    setSubmitting(true);
    const ok = await signIn();
    setSubmitting(false);
    if (ok) {
      navigate(redirectTarget, { replace: true });
    }
  };

  return (
    <AuthLayout
      title="Sign in to GNEXIA"
      subtitle="Access your research projects, profile, and academic workspace."
    >
      <div className="space-y-5">
        {authError ? <ErrorBanner message={authError} onDismiss={clearAuthError} /> : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="name@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors['email']}
            required
          />

          <div className="space-y-1.5">
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors['password']}
              required
            />
            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-2"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-[#DCE3EC]" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-white px-3 text-xs text-[#64748B]">or</span>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          className="w-full"
          disabled={submitting}
          onClick={handleGoogleLogin}
        >
          Continue with Google
        </Button>

        <div className="pt-2 text-center text-sm text-[#4B5B70] space-y-2">
          <p>
            New to GNEXIA?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#244C75] hover:text-[#10253F] underline underline-offset-4 decoration-[#18A6A6]"
            >
              Create an account
            </Link>
          </p>
          <p className="text-xs">
            <Link to="/verify-email" className="text-[#64748B] hover:text-[#10253F] underline">
              Need to verify your email?
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
