import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { useI18n } from '../i18n/I18nContext.tsx';
import {
  changeUserPassword,
  deleteCurrentFirebaseUser,
  hasPasswordProvider,
  mapFirebaseAuthError,
} from '../lib/firebase.ts';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { changePasswordSchema, updateSettingsSchema } from '../validation/schemas.ts';
import { Card } from '../components/ui/Card.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Select } from '../components/ui/Select.tsx';
import { Button } from '../components/ui/Button.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import { OrcidIntegrationCard } from '../components/integrations/OrcidIntegrationCard.tsx';
import type {
  ApiSuccessResponse,
  CitationStyle,
  ProfileVisibility,
  SupportedLocale,
  UserProfile,
} from '../types/index.ts';

const TIME_ZONES = [
  'UTC',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Africa/Algiers',
  'Africa/Casablanca',
  'Africa/Cairo',
  'Asia/Riyadh',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Asia/Tokyo',
];

export function SettingsPage() {
  const { profile, loading, setProfileDirect, signOut } = useAuth();
  const { setLocale } = useI18n();
  const navigate = useNavigate();

  // Preferences state
  const [preferredLocale, setPreferredLocale] = useState<SupportedLocale>('en');
  const [preferredAcademicLanguage, setPreferredAcademicLanguage] =
    useState<SupportedLocale>('en');
  const [timeZone, setTimeZone] = useState('UTC');
  const [defaultCitationStyle, setDefaultCitationStyle] = useState<CitationStyle>('apa');
  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility>('private');
  const [notifyProjectUpdates, setNotifyProjectUpdates] = useState(true);
  const [notifyReviewComments, setNotifyReviewComments] = useState(true);
  const [notifyWeeklyDigest, setNotifyWeeklyDigest] = useState(false);
  const [allowAiDataProcessing, setAllowAiDataProcessing] = useState(true);
  const [shareAnalytics, setShareAnalytics] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSuccess, setPrefsSuccess] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwSubmitError, setPwSubmitError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  // Delete account state
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setPreferredLocale(profile.preferredLocale);
    setPreferredAcademicLanguage(profile.preferredAcademicLanguage);
    setTimeZone(profile.timeZone);
    setDefaultCitationStyle(profile.defaultCitationStyle);
    setProfileVisibility(profile.profileVisibility);
    setNotifyProjectUpdates(profile.notifyProjectUpdates);
    setNotifyReviewComments(profile.notifyReviewComments);
    setNotifyWeeklyDigest(profile.notifyWeeklyDigest);
    setAllowAiDataProcessing(profile.allowAiDataProcessing);
    setShareAnalytics(profile.shareAnalytics);
  }, [profile]);

  const handleSavePreferences = async (e: FormEvent) => {
    e.preventDefault();
    setPrefsError(null);
    setPrefsSuccess(false);

    const parsed = updateSettingsSchema.safeParse({
      preferredLocale,
      preferredAcademicLanguage,
      timeZone,
      defaultCitationStyle,
      profileVisibility,
      notifyProjectUpdates,
      notifyReviewComments,
      notifyWeeklyDigest,
      allowAiDataProcessing,
      shareAnalytics,
    });

    if (!parsed.success) {
      setPrefsError('Please review your preference selections.');
      return;
    }

    setSavingPrefs(true);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<UserProfile>>('/auth/settings', {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      setProfileDirect(res.data);
      setLocale(res.data.preferredLocale);
      setPrefsSuccess(true);
    } catch (error) {
      setPrefsError(error instanceof Error ? error.message : 'Unable to save settings.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPwErrors({});
    setPwSubmitError(null);
    setPwSuccess(false);

    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const mapped: Record<string, string> = {};
      for (const [k, v] of Object.entries(flat)) {
        if (v && v[0]) mapped[k] = v[0];
      }
      setPwErrors(mapped);
      return;
    }

    setChangingPw(true);
    try {
      await changeUserPassword(parsed.data.currentPassword, parsed.data.newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwSuccess(true);
    } catch (error) {
      setPwSubmitError(mapFirebaseAuthError(error));
    } finally {
      setChangingPw(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError(null);
    if (deleteConfirm !== 'DELETE') {
      setDeleteError('Type DELETE in uppercase to confirm permanent account deletion.');
      return;
    }

    setDeleting(true);
    try {
      await authenticatedRequest('/auth/account', {
        method: 'DELETE',
        body: JSON.stringify({ confirmation: 'DELETE' }),
      });
      try {
        await deleteCurrentFirebaseUser();
      } catch (firebaseErr) {
        // PostgreSQL record is already removed; sign out cleanly if Firebase requires recent re-auth
        console.error('[Auth] Firebase account deletion deferred:', firebaseErr);
        await signOut();
      }
      navigate('/', { replace: true });
    } catch (error) {
      setDeleteError(mapFirebaseAuthError(error));
    } finally {
      setDeleting(false);
    }
  };

  if (loading || !profile) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  const languageOptions = [
    { value: 'en', label: 'English' },
    { value: 'fr', label: 'Français' },
    { value: 'ar', label: 'العربية (RTL)' },
  ];

  const citationOptions = [
    { value: 'apa', label: 'APA (7th edition)' },
    { value: 'ieee', label: 'IEEE' },
    { value: 'chicago', label: 'Chicago' },
    { value: 'vancouver', label: 'Vancouver' },
    { value: 'mla', label: 'MLA' },
    { value: 'harvard', label: 'Harvard' },
  ];

  const visibilityOptions = [
    { value: 'private', label: 'Private (only you)' },
    { value: 'institution', label: 'Institution members' },
    { value: 'public', label: 'Public researcher profile' },
  ];

  const tzOptions = TIME_ZONES.map((tz) => ({ value: tz, label: tz }));
  const usesPasswordAuth = hasPasswordProvider();

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DCE3EC] pb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F]">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-[#4B5B70]">
          Configure language, academic defaults, notifications, privacy, security, and account deletion.
        </p>
      </div>

      {/* Preferences: Language, Time Zone, Academic Defaults, Notifications, Privacy */}
      <Card padding="lg" surface="white">
        <form onSubmit={handleSavePreferences} className="space-y-6">
          <div className="border-b border-[#E8EDF3] pb-3">
            <h2 className="text-base font-semibold text-[#10253F]">
              Language, Academic & Privacy Preferences
            </h2>
          </div>

          {prefsError ? (
            <ErrorBanner message={prefsError} onDismiss={() => setPrefsError(null)} />
          ) : null}
          {prefsSuccess ? (
            <div className="flex items-center gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Settings saved to PostgreSQL.</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Select
              label="Interface language"
              options={languageOptions}
              value={preferredLocale}
              onChange={(e) => setPreferredLocale(e.target.value as SupportedLocale)}
            />
            <Select
              label="Preferred academic language"
              options={languageOptions}
              value={preferredAcademicLanguage}
              onChange={(e) => setPreferredAcademicLanguage(e.target.value as SupportedLocale)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Select
              label="Time zone"
              options={tzOptions}
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
            />
            <Select
              label="Default citation style"
              options={citationOptions}
              value={defaultCitationStyle}
              onChange={(e) => setDefaultCitationStyle(e.target.value as CitationStyle)}
            />
            <Select
              label="Profile visibility"
              options={visibilityOptions}
              value={profileVisibility}
              onChange={(e) => setProfileVisibility(e.target.value as ProfileVisibility)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2 border-t border-[#E8EDF3]">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#10253F]">Notification preferences</h3>
              <label className="flex items-center gap-2.5 text-sm text-[#4B5B70] cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyProjectUpdates}
                  onChange={(e) => setNotifyProjectUpdates(e.target.checked)}
                  className="h-4 w-4 rounded border-[#CBD5E1]"
                />
                <span>Project milestone updates</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-[#4B5B70] cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyReviewComments}
                  onChange={(e) => setNotifyReviewComments(e.target.checked)}
                  className="h-4 w-4 rounded border-[#CBD5E1]"
                />
                <span>Supervisor & reviewer comments</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-[#4B5B70] cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyWeeklyDigest}
                  onChange={(e) => setNotifyWeeklyDigest(e.target.checked)}
                  className="h-4 w-4 rounded border-[#CBD5E1]"
                />
                <span>Weekly research summary digest</span>
              </label>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#10253F]">Privacy settings</h3>
              <label className="flex items-center gap-2.5 text-sm text-[#4B5B70] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowAiDataProcessing}
                  onChange={(e) => setAllowAiDataProcessing(e.target.checked)}
                  className="h-4 w-4 rounded border-[#CBD5E1]"
                />
                <span>Allow stateless server-side AI mentoring on my requests</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-[#4B5B70] cursor-pointer">
                <input
                  type="checkbox"
                  checked={shareAnalytics}
                  onChange={(e) => setShareAnalytics(e.target.checked)}
                  className="h-4 w-4 rounded border-[#CBD5E1]"
                />
                <span>Share anonymized product usability metrics</span>
              </label>
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" variant="primary" disabled={savingPrefs}>
              {savingPrefs ? 'Saving settings...' : 'Save Settings'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Change Password */}
      <Card padding="lg" surface="white" className="space-y-4">
        <h2 className="text-base font-semibold text-[#10253F]">Change password</h2>
        {!usesPasswordAuth ? (
          <p className="text-sm text-[#4B5B70] leading-relaxed">
            You signed in using Google. Password management is handled through your Google account.
          </p>
        ) : (
          <form onSubmit={handlePasswordChange} className="space-y-4 max-w-lg" noValidate>
            {pwSubmitError ? (
              <ErrorBanner message={pwSubmitError} onDismiss={() => setPwSubmitError(null)} />
            ) : null}
            {pwSuccess ? (
              <div className="flex items-center gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Password updated successfully.</span>
              </div>
            ) : null}
            <Input
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={pwErrors['currentPassword']}
              required
            />
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={pwErrors['newPassword']}
              required
            />
            <Input
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={pwErrors['confirmPassword']}
              required
            />
            <Button type="submit" variant="secondary" disabled={changingPw}>
              {changingPw ? 'Updating password...' : 'Update Password'}
            </Button>
          </form>
        )}
      </Card>

      {/* Optional ORCID integration status */}
      <OrcidIntegrationCard />

      {/* Account Deletion */}
      <Card padding="lg" surface="white" className="space-y-4 border-[#FECACA]">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[#991B1B]">Delete account</h2>
          <p className="text-sm text-[#4B5B70] leading-relaxed max-w-2xl">
            Permanently remove your GNEXIA profile and all private research projects stored in
            PostgreSQL. This action cannot be undone.
          </p>
        </div>

        {deleteError ? (
          <ErrorBanner message={deleteError} onDismiss={() => setDeleteError(null)} />
        ) : null}

        {!showDeleteConfirm ? (
          <div>
            <Button variant="danger" size="sm" onClick={() => setShowDeleteConfirm(true)}>
              Delete my account
            </Button>
          </div>
        ) : (
          <div className="space-y-3 max-w-md pt-1">
            <Input
              label="Type DELETE to confirm"
              placeholder="DELETE"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
            />
            <div className="flex items-center gap-3">
              <Button
                variant="danger"
                size="sm"
                onClick={handleDeleteAccount}
                disabled={deleting}
              >
                {deleting ? 'Deleting account...' : 'Confirm permanent deletion'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeleteConfirm('');
                  setDeleteError(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
