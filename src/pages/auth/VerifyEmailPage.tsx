import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailCheck } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext.tsx';
import {
  applyEmailVerificationCode,
  mapFirebaseAuthError,
  resendVerificationEmail,
} from '../../lib/firebase.ts';
import { AuthLayout } from '../../components/auth/AuthLayout.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { ErrorBanner } from '../../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../../components/ui/Skeleton.tsx';

export function VerifyEmailPage() {
  const { firebaseUser, reloadFirebaseUser } = useAuth();
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get('oobCode')?.trim() ?? '';

  const [verifyingCode, setVerifyingCode] = useState(Boolean(oobCode));
  const [codeVerified, setCodeVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!oobCode) return;
    let active = true;
    applyEmailVerificationCode(oobCode)
      .then(async () => {
        if (!active) return;
        setCodeVerified(true);
        await reloadFirebaseUser();
      })
      .catch((err) => {
        if (active) setError(mapFirebaseAuthError(err));
      })
      .finally(() => {
        if (active) setVerifyingCode(false);
      });
    return () => {
      active = false;
    };
  }, [oobCode, reloadFirebaseUser]);

  const handleResend = async () => {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      await resendVerificationEmail();
      setMessage('A new verification email has been sent. Please check your inbox.');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const verified = await reloadFirebaseUser();
      if (verified) {
        setCodeVerified(true);
        setMessage('Your email address is verified.');
      } else {
        setMessage('Email not yet verified. Open the verification link in your inbox and retry.');
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const isVerified = codeVerified || Boolean(firebaseUser?.emailVerified);

  return (
    <AuthLayout
      title="Email verification"
      subtitle="Verify your email address to keep your GNEXIA academic account secure."
    >
      {verifyingCode ? (
        <div className="space-y-3 py-2">
          <Skeleton className="h-5 w-2/3 mx-auto" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : isVerified ? (
        <div className="space-y-4 text-center py-2">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-[#10253F]">Email verified</h2>
          <p className="text-sm text-[#4B5B70]">
            Your email address has been verified and synced with your GNEXIA profile.
          </p>
          <div className="pt-2">
            <Link to="/workspace">
              <Button variant="primary" size="sm">
                Go to Research Workspace
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
          {message ? (
            <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]">
              {message}
            </div>
          ) : null}

          <div className="flex flex-col items-center text-center gap-2 py-2">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#EDF1F6] text-[#244C75]">
              <MailCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm text-[#4B5B70] leading-relaxed">
              {firebaseUser?.email
                ? `We sent a verification link to ${firebaseUser.email}. Open it to confirm your address.`
                : 'Sign in to resend a verification email or open the verification link from your inbox.'}
            </p>
          </div>

          {firebaseUser ? (
            <div className="flex flex-col gap-2.5 pt-2">
              <Button variant="primary" size="md" onClick={handleRefresh} disabled={busy}>
                I have verified — Refresh status
              </Button>
              <Button variant="secondary" size="md" onClick={handleResend} disabled={busy}>
                Resend verification email
              </Button>
            </div>
          ) : (
            <div className="flex justify-center pt-2">
              <Link to="/login">
                <Button variant="primary" size="sm">
                  Sign in
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </AuthLayout>
  );
}
