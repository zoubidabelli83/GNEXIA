import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.tsx';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { mapFirebaseAuthError, registerWithEmail } from '../../lib/firebase.ts';
import { authenticatedRequest } from '../../lib/apiClient.ts';
import { registerFormSchema } from '../../validation/schemas.ts';
import { AuthLayout } from '../../components/auth/AuthLayout.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { Select } from '../../components/ui/Select.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { ErrorBanner } from '../../components/ui/ErrorBanner.tsx';
import type {
  AcademicRole,
  ApiSuccessResponse,
  SupportedLocale,
  UserProfile,
} from '../../types/index.ts';

export function RegisterPage() {
  const { setProfileDirect, signIn, authError, clearAuthError } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [academicRole, setAcademicRole] = useState<AcademicRole>('masters');
  const [researchDiscipline, setResearchDiscipline] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [preferredLocale, setPreferredLocale] = useState<SupportedLocale>(locale);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const academicOptions = [
    { value: 'undergraduate', label: t.roles.undergraduate },
    { value: 'masters', label: t.roles.masters },
    { value: 'phd', label: t.roles.phd },
    { value: 'researcher', label: t.roles.researcher },
    { value: 'supervisor', label: t.roles.supervisor },
    { value: 'institution', label: t.roles.institution },
  ];

  const languageOptions = [
    { value: 'en', label: 'English' },
    { value: 'fr', label: 'Français' },
    { value: 'ar', label: 'العربية (RTL)' },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    clearAuthError();
    setFieldErrors({});

    const parsed = registerFormSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
      academicRole,
      researchDiscipline,
      institutionName,
      preferredLocale,
      acceptTerms,
    });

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
      await registerWithEmail(parsed.data.email, parsed.data.password, parsed.data.fullName);

      const response = await authenticatedRequest<ApiSuccessResponse<UserProfile>>(
        '/auth/register-profile',
        {
          method: 'POST',
          body: JSON.stringify({
            displayName: parsed.data.fullName,
            academicRole: parsed.data.academicRole,
            researchDiscipline: parsed.data.researchDiscipline,
            institutionName: parsed.data.institutionName,
            preferredLocale: parsed.data.preferredLocale,
            acceptTerms: true,
          }),
        },
      );

      setLocale(parsed.data.preferredLocale);
      setProfileDirect(response.data);
      navigate('/verify-email', { replace: true });
    } catch (error) {
      setSubmitError(mapFirebaseAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setSubmitError(null);
    clearAuthError();
    setSubmitting(true);
    const ok = await signIn();
    setSubmitting(false);
    if (ok) {
      navigate('/workspace', { replace: true });
    }
  };

  return (
    <AuthLayout
      title="Create your GNEXIA account"
      subtitle="Register with your academic details to link Firebase Authentication to your PostgreSQL profile."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        {submitError || authError ? (
          <ErrorBanner
            message={submitError ?? authError ?? ''}
            onDismiss={() => {
              setSubmitError(null);
              clearAuthError();
            }}
          />
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full name"
              placeholder="Dr. Karim Haddad"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={fieldErrors['fullName']}
              required
            />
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="Min. 8 chars, letters & numbers"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors['password']}
              required
            />
            <Input
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={fieldErrors['confirmPassword']}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Academic level"
              options={academicOptions}
              value={academicRole}
              onChange={(e) => setAcademicRole(e.target.value as AcademicRole)}
              error={fieldErrors['academicRole']}
            />
            <Input
              label="Research discipline"
              placeholder="Computer Science"
              value={researchDiscipline}
              onChange={(e) => setResearchDiscipline(e.target.value)}
              error={fieldErrors['researchDiscipline']}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Institution"
              placeholder="University of Geneva"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              error={fieldErrors['institutionName']}
              required
            />
            <Select
              label="Preferred language"
              options={languageOptions}
              value={preferredLocale}
              onChange={(e) => setPreferredLocale(e.target.value as SupportedLocale)}
              error={fieldErrors['preferredLocale']}
            />
          </div>

          <div className="pt-1">
            <label className="flex items-start gap-2.5 text-xs text-[#4B5B70] leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] text-[#10253F] focus:ring-[#18A6A6]"
              />
              <span>
                I accept the{' '}
                <Link
                  to="/terms"
                  className="font-medium text-[#244C75] hover:underline underline-offset-2"
                >
                  Terms and Conditions
                </Link>{' '}
                and{' '}
                <Link
                  to="/privacy"
                  className="font-medium text-[#244C75] hover:underline underline-offset-2"
                >
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {fieldErrors['acceptTerms'] ? (
              <p className="mt-1 text-xs text-[#B91C1C]" role="alert">
                {fieldErrors['acceptTerms']}
              </p>
            ) : null}
          </div>

          <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <div className="relative py-1">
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
          onClick={handleGoogleSignUp}
        >
          Continue with Google
        </Button>

        <p className="pt-1 text-center text-sm text-[#4B5B70]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#244C75] hover:text-[#10253F] underline underline-offset-4 decoration-[#18A6A6]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
