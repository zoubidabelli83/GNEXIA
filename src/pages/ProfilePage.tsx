import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, User } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest, ApiClientError } from '../lib/apiClient.ts';
import { updateProfileSchema } from '../validation/schemas.ts';
import { Card } from '../components/ui/Card.tsx';
import { Input, Textarea } from '../components/ui/Input.tsx';
import { Select } from '../components/ui/Select.tsx';
import { Button } from '../components/ui/Button.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import type {
  AcademicRole,
  ApiSuccessResponse,
  SupportedLocale,
  UserProfile,
} from '../types/index.ts';

function isSafeHttpUrl(raw: string): boolean {
  if (!raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ProfilePage() {
  const { profile, firebaseUser, setProfileDirect, loading } = useAuth();
  const { t, setLocale } = useI18n();

  const [displayName, setDisplayName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [academicRole, setAcademicRole] = useState<AcademicRole>('researcher');
  const [institutionName, setInstitutionName] = useState('');
  const [department, setDepartment] = useState('');
  const [researchDiscipline, setResearchDiscipline] = useState('');
  const [researchInterests, setResearchInterests] = useState('');
  const [biography, setBiography] = useState('');
  const [preferredLocale, setPreferredLocale] = useState<SupportedLocale>('en');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setPhotoUrl(profile.photoUrl ?? '');
    setAcademicRole(profile.academicRole);
    setInstitutionName(profile.institutionName ?? '');
    setDepartment(profile.department ?? '');
    setResearchDiscipline(profile.researchDiscipline ?? '');
    setResearchInterests(profile.researchInterests ?? '');
    setBiography(profile.biography ?? '');
    setPreferredLocale(profile.preferredLocale);
  }, [profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSaveError(null);
    setSaveSuccess(false);

    const parsed = updateProfileSchema.safeParse({
      displayName,
      photoUrl: photoUrl.trim() || null,
      academicRole,
      institutionName: institutionName.trim() || null,
      department: department.trim() || null,
      researchDiscipline: researchDiscipline.trim() || null,
      researchInterests: researchInterests.trim() || null,
      biography: biography.trim() || null,
      preferredLocale,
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

    setSaving(true);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<UserProfile>>('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      setProfileDirect(res.data);
      setLocale(res.data.preferredLocale);
      setSaveSuccess(true);
    } catch (error) {
      if (error instanceof ApiClientError && error.details) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(error.details)) {
          if (v && v[0]) mapped[k] = v[0];
        }
        setFieldErrors(mapped);
      }
      setSaveError(error instanceof Error ? error.message : 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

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

  if (loading || !profile) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  const avatarSrc = isSafeHttpUrl(photoUrl)
    ? photoUrl
    : firebaseUser?.photoURL && isSafeHttpUrl(firebaseUser.photoURL)
      ? firebaseUser.photoURL
      : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#DCE3EC] pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F]">
            User Profile
          </h1>
          <p className="mt-1 text-sm text-[#4B5B70]">
            Manage your academic identity, institutional affiliation, and research bio stored in PostgreSQL.
          </p>
        </div>
        <Link to="/settings">
          <Button variant="secondary" size="sm">
            Account Settings
          </Button>
        </Link>
      </div>

      <Card padding="lg" surface="white">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 mb-6 border-b border-[#DCE3EC]">
          <div className="h-16 w-16 rounded-full overflow-hidden border border-[#DCE3EC] bg-[#EDF1F6] flex items-center justify-center shrink-0">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={displayName || profile.displayName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="w-7 h-7 text-[#244C75]" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1 min-w-0">
            <h2 className="text-lg font-semibold text-[#10253F] truncate">
              {profile.displayName}
            </h2>
            <p className="text-xs text-[#64748B]">
              <span>{profile.email}</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="capitalize">Role: {profile.role}</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>{firebaseUser?.emailVerified ? 'Email verified' : 'Email unverified'}</span>
            </p>
            {!firebaseUser?.emailVerified ? (
              <Link
                to="/verify-email"
                className="inline-block text-xs font-medium text-[#244C75] hover:underline underline-offset-2"
              >
                Verify email address
              </Link>
            ) : null}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {saveError ? <ErrorBanner message={saveError} onDismiss={() => setSaveError(null)} /> : null}
          {saveSuccess ? (
            <div className="flex items-center gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Profile changes saved to PostgreSQL.</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label="Full name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              error={fieldErrors['displayName']}
              required
            />
            <Input
              label="Email"
              value={profile.email}
              disabled
              hint="Managed through your Firebase authentication account."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label="Profile picture URL"
              type="url"
              placeholder="https://example.edu/photos/profile.jpg"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              error={fieldErrors['photoUrl']}
            />
            <Select
              label="Academic level"
              options={academicOptions}
              value={academicRole}
              onChange={(e) => setAcademicRole(e.target.value as AcademicRole)}
              error={fieldErrors['academicRole']}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label="Institution"
              placeholder="University or research institute"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              error={fieldErrors['institutionName']}
            />
            <Input
              label="Department"
              placeholder="Faculty of Computer Science"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              error={fieldErrors['department']}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label="Research discipline"
              placeholder="Computational Linguistics"
              value={researchDiscipline}
              onChange={(e) => setResearchDiscipline(e.target.value)}
              error={fieldErrors['researchDiscipline']}
            />
            <Select
              label="Preferred language"
              options={languageOptions}
              value={preferredLocale}
              onChange={(e) => setPreferredLocale(e.target.value as SupportedLocale)}
              error={fieldErrors['preferredLocale']}
            />
          </div>

          <Input
            label="Research interests"
            placeholder="Scientific writing, systematic reviews, natural language processing"
            value={researchInterests}
            onChange={(e) => setResearchInterests(e.target.value)}
            error={fieldErrors['researchInterests']}
          />

          <Textarea
            label="Biography"
            placeholder="Summarize your academic background, current research focus, and publications."
            value={biography}
            onChange={(e) => setBiography(e.target.value)}
            error={fieldErrors['biography']}
            rows={4}
          />

          <div className="pt-2">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving profile...' : 'Save Profile'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
