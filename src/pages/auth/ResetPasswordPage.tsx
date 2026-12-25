import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { resetPasswordSchema } from '../../validation/schemas.ts';
import {
  completePasswordReset,
  mapFirebaseAuthError,
  verifyResetCode,
} from '../../lib/firebase.ts';
import { AuthLayout } from '../../components/auth/AuthLayout.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { ErrorBanner } from '../../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../../components/ui/Skeleton.tsx';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get('oobCode')?.trim() ?? '';

  const [checking, setChecking] = useState(Boolean(oobCode));
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(
    oobCode ? null : 'This password reset link is missing its recovery code. Request a new link below.',
  );

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!oobCode) return;
    let active = true;
    verifyResetCode(oobCode)
      .then((email) => {
        if (active) {
          setVerifiedEmail(email);
          setCodeError(null);
        }
      })
      .catch((error) => {
        if (active) setCodeError(mapFirebaseAuthError(error));
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [oobCode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const parsed = resetPasswordSchema.safeParse({ newPassword, confirmPassword });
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
    try {
      await completePasswordReset(oobCode, parsed.data.newPassword);
      setCompleted(true);
    } catch (error) {
      setSubmitError(mapFirebaseAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle={
        verifiedEmail
          ? `Choose a new password for ${verifiedEmail}.`
          : 'Complete your password recovery request securely.'
      }
    >
      {checking ? (
        <div className="space-y-3 py-2">
          <Skeleton className="h-5 w-3/4 mx-auto" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : completed ? (
        <div className="space-y-4 text-center py-2">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-[#10253F]">Password updated</h2>
          <p className="text-sm text-[#4B5B70]">
            Your password has been reset. You can now sign in with your new credentials.
          </p>
          <div className="pt-2">
            <Link to="/login">
              <Button variant="primary" size="sm">
                Sign in
              </Button>
            </Link>
          </div>
        </div>
      ) : codeError ? (
        <div className="space-y-4">
          <ErrorBanner message={codeError} />
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/forgot-password">
              <Button variant="primary" size="sm">
                Request new link
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="sm">
                Back to Sign in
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
            label="New password"
            type="password"
            autoComplete="new-password"
            placeholder="Min. 8 chars, letters & numbers"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={fieldErrors['newPassword']}
            required
          />

          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors['confirmPassword']}
            required
          />

          <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
            {submitting ? 'Updating password...' : 'Update Password'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
