import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { forgotPasswordSchema } from '../../validation/schemas.ts';
import { mapFirebaseAuthError, requestPasswordReset } from '../../lib/firebase.ts';
import { AuthLayout } from '../../components/auth/AuthLayout.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { ErrorBanner } from '../../components/ui/ErrorBanner.tsx';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldError(null);
    setSubmitError(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.email?.[0] ?? 'Enter a valid email.');
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(parsed.data.email);
      setSent(true);
    } catch (error) {
      // Avoid enumerating whether an email exists unless configuration error occurs
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/user-not-found') {
        setSent(true);
      } else {
        setSubmitError(mapFirebaseAuthError(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your account email and we will send a password recovery link if an account exists."
    >
      {sent ? (
        <div className="space-y-4 text-center py-2">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-[#10253F]">Check your inbox</h2>
          <p className="text-sm text-[#4B5B70] leading-relaxed">
            If an email/password account is registered for <span className="font-medium">{email}</span>,
            a password recovery link has been dispatched.
          </p>
          <div className="pt-2">
            <Link to="/login">
              <Button variant="primary" size="sm">
                Return to Sign in
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {submitError ? (
            <ErrorBanner message={submitError} onDismiss={() => setSubmitError(null)} />
          ) : null}

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="name@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldError ?? undefined}
            required
          />

          <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
            {submitting ? 'Sending link...' : 'Send recovery link'}
          </Button>

          <p className="text-center text-sm text-[#4B5B70] pt-1">
            Remembered your password?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#244C75] hover:text-[#10253F] underline underline-offset-4 decoration-[#18A6A6]"
            >
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
