import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronDown } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { ALL_WORKSPACE_ITEMS } from '../config/navigation.ts';
import { Button } from '../components/ui/Button.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Input, Textarea } from '../components/ui/Input.tsx';
import { Select } from '../components/ui/Select.tsx';
import { SectionHeading } from '../components/ui/SectionHeading.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher.tsx';
import { ImageWithFallback } from '../components/ui/ImageWithFallback.tsx';
import { createInquirySchema } from '../validation/schemas.ts';
import { publicRequest, ApiClientError } from '../lib/apiClient.ts';
import type { AcademicRole, ApiSuccessResponse, InstitutionalInquiry } from '../types/index.ts';

const HERO_IMAGE = '/src/assets/images/hero_academic_library_1798141255846.jpg';
const SYNTHESIS_IMAGE = '/src/assets/images/research_synthesis_desk_1798141254818.jpg';
const STUDIO_IMAGE = '/src/assets/images/manuscript_review_studio_1798141255713.jpg';
const CAMPUS_IMAGE = '/src/assets/images/institutional_campus_1798141257424.jpg';

const SUPPORTED_DISCIPLINES = [
  'Computer Science & AI',
  'Medicine & Clinical Sciences',
  'Electrical & Mechanical Engineering',
  'Environmental & Climate Studies',
  'Economics & Quantitative Finance',
  'Physics & Applied Mathematics',
  'Chemistry & Materials Science',
  'Biological & Life Sciences',
  'Social Sciences & Sociology',
  'Education & Pedagogy',
  'Law, Ethics & Public Policy',
  'Linguistics & Humanities',
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Define your research scope',
    description:
      'Create a structured project inside your workspace with your discipline, initial lifecycle stage, and working research question.',
  },
  {
    step: '02',
    title: 'Query and organize peer-reviewed sources',
    description:
      'Search live academic literature through Semantic Scholar (public API or optional API key) and organize evidence across synthesis matrices.',
  },
  {
    step: '03',
    title: 'Draft and refine in academic English',
    description:
      'Move methodically through IMRaD sections while maintaining traceable citations, clear arguments, and authorial integrity.',
  },
  {
    step: '04',
    title: 'Verify quality and prepare submission',
    description:
      'Check reporting guidelines, reviewer response logs, and target journal requirements before submitting your manuscript.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Does GNEXIA replace the researcher’s critical judgment or authorship?',
    a: 'No. GNEXIA is designed as an academic mentor and structured research workspace. Scholars retain full intellectual ownership, review every reference, and remain responsible for the accuracy and integrity of submitted work.',
  },
  {
    q: 'Do I need paid external API keys such as Semantic Scholar or ORCID to start?',
    a: 'No. GNEXIA runs cleanly without SEMANTIC_SCHOLAR_API_KEY or ORCID_CLIENT_ID. Literature search uses the public Semantic Scholar Graph API automatically when no key is configured, and ORCID sign-in stays gracefully disabled until credentials are provided.',
  },
  {
    q: 'Which languages are supported across the interface?',
    a: 'English is the default language, alongside full French and Arabic translations. Selecting Arabic switches the entire layout, typography, and sidebar direction to right-to-left (RTL).',
  },
  {
    q: 'How is my research data stored?',
    a: 'Account profiles, research projects, and submitted inquiries are persisted in PostgreSQL through parameterized queries. Authentication uses Firebase Google Sign-In with cryptographic server-side token verification.',
  },
  {
    q: 'Is payment processing active for the Student, Researcher, or Institution plans?',
    a: 'Not yet. The Pricing page presents the planned configurable tiers for evaluation, with no checkout or billing active during this development phase.',
  },
];

export function LandingPage() {
  const { t, locale, dir } = useI18n();
  const navigate = useNavigate();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Institutional inquiry form state (persisted to PostgreSQL via POST /api/inquiries)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [institution, setInstitution] = useState('');
  const [role, setRole] = useState<AcademicRole>('researcher');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<InstitutionalInquiry | null>(null);

  const roleOptions = [
    { value: 'undergraduate', label: t.roles.undergraduate },
    { value: 'masters', label: t.roles.masters },
    { value: 'phd', label: t.roles.phd },
    { value: 'researcher', label: t.roles.researcher },
    { value: 'supervisor', label: t.roles.supervisor },
    { value: 'institution', label: t.roles.institution },
  ];

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const parsed = createInquirySchema.safeParse({
      fullName,
      email,
      institution,
      role,
      message,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const mapped: Record<string, string> = {};
      for (const [key, errs] of Object.entries(flat)) {
        if (errs && errs[0]) mapped[key] = errs[0];
      }
      setFieldErrors(mapped);
      return;
    }

    setSubmitting(true);
    try {
      const res = await publicRequest<ApiSuccessResponse<InstitutionalInquiry>>('/inquiries', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setSubmittedRecord(res.data);
      setFullName('');
      setEmail('');
      setInstitution('');
      setRole('researcher');
      setMessage('');
    } catch (error) {
      if (error instanceof ApiClientError && error.details) {
        const mapped: Record<string, string> = {};
        for (const [key, errs] of Object.entries(error.details)) {
          if (errs && errs[0]) mapped[key] = errs[0];
        }
        setFieldErrors(mapped);
      }
      setSubmitError(error instanceof Error ? error.message : t.inquiry.errorFallback);
    } finally {
      setSubmitting(false);
    }
  };

  const pillars = [
    t.hero.pillars.discover,
    t.hero.pillars.analyse,
    t.hero.pillars.write,
    t.hero.pillars.publish,
  ];

  const stages = [
    t.lifecycle.stages.discover,
    t.lifecycle.stages.analyse,
    t.lifecycle.stages.write,
    t.lifecycle.stages.publish,
  ];

  const audiences = [
    t.audience.groups.undergraduate,
    t.audience.groups.masters,
    t.audience.groups.phd,
    t.audience.groups.researcher,
    t.audience.groups.supervisor,
    t.audience.groups.institution,
  ];

  const featuredModules = ALL_WORKSPACE_ITEMS.filter((item) => item.id !== 'dashboard');

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="bg-[#F5F7FA] border-b border-[#DCE3EC]">
        <div className="mx-auto max-w-[1280px] px-6 py-12 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div>
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm font-medium text-[#244C75]">{t.hero.eyebrow}</p>
                  <LanguageSwitcher />
                </div>

                <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-[#10253F]">
                  {locale === 'en'
                    ? 'Your Complete Academic Research Companion.'
                    : t.hero.title}
                </h1>

                <p className="mt-6 text-base md:text-lg leading-[1.68] text-[#4B5B70] max-w-[58ch]">
                  {t.hero.subtitle}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Button size="lg" variant="primary" onClick={() => navigate('/workspace')}>
                    {t.nav.getStarted}
                    <ArrowRight
                      className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </Button>
                  <Button size="lg" variant="secondary" onClick={() => navigate('/features')}>
                    {t.nav.exploreFeatures}
                  </Button>
                </div>
              </div>

              <div className="pt-6 border-t border-[#DCE3EC] text-xs text-[#64748B] flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium text-[#10253F]">{t.brand.concept}</span>
                <span aria-hidden="true">·</span>
                <span>{t.brand.slogan}</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] lg:min-h-[440px] rounded-lg overflow-hidden border border-[#DCE3EC] bg-[#10253F]">
                <ImageWithFallback
                  src={HERO_IMAGE}
                  alt={t.hero.imageAlt}
                  aspectClassName="h-full w-full"
                  className="h-full w-full object-cover"
                  fallbackLabel={t.brand.name}
                />
              </div>
            </div>
          </div>

          {/* Full-width Discover · Analyse · Write · Publish strip */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-[#DCE3EC] divide-y sm:divide-y-0 sm:divide-x divide-[#DCE3EC]">
            {pillars.map((pillar, idx) => (
              <div key={pillar.title} className="py-5 px-0 sm:px-5 first:sm:ps-0 last:sm:pe-0">
                <p className="font-mono text-xs tabular-nums text-[#18A6A6] mb-1">
                  0{idx + 1}
                </p>
                <p className="text-base font-semibold text-[#10253F]">{pillar.title}</p>
                <p className="mt-1 text-sm text-[#4B5B70] leading-snug">{pillar.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Research Lifecycle Explanation */}
      <section id="lifecycle" className="bg-white border-b border-[#DCE3EC] py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-6">
          <SectionHeading
            eyebrow={t.lifecycle.eyebrow}
            title={t.lifecycle.title}
            subtitle={t.lifecycle.subtitle}
          />

          <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 divide-y divide-[#DCE3EC] border-t border-b border-[#DCE3EC]">
              {stages.map((stage) => (
                <article key={stage.index} className="py-7">
                  <p className="font-mono text-xs tabular-nums font-medium text-[#18A6A6]">
                    {stage.index}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold text-[#10253F]">{stage.title}</h3>
                  <p className="mt-2.5 text-sm md:text-[15px] leading-relaxed text-[#4B5B70] max-w-[62ch]">
                    {stage.summary}
                  </p>
                  <p className="mt-3 text-xs font-medium text-[#244C75]">{stage.output}</p>
                </article>
              ))}
            </div>

            <div className="lg:col-span-5 flex flex-col gap-6">
              <figure className="overflow-hidden rounded-lg border border-[#DCE3EC] bg-[#F5F7FA]">
                <ImageWithFallback
                  src={SYNTHESIS_IMAGE}
                  alt={t.lifecycle.mediaOneAlt}
                  aspectClassName="aspect-[4/3]"
                  fallbackLabel={t.stages.analyse}
                />
                <figcaption className="px-4 py-3 text-xs text-[#4B5B70] border-t border-[#DCE3EC] bg-white">
                  {t.stages.discover} · {t.stages.analyse}
                </figcaption>
              </figure>

              <figure className="overflow-hidden rounded-lg border border-[#DCE3EC] bg-[#F5F7FA]">
                <ImageWithFallback
                  src={STUDIO_IMAGE}
                  alt={t.lifecycle.mediaTwoAlt}
                  aspectClassName="aspect-[4/3]"
                  fallbackLabel={t.stages.write}
                />
                <figcaption className="px-4 py-3 text-xs text-[#4B5B70] border-t border-[#DCE3EC] bg-white">
                  {t.stages.write} · {t.stages.publish}
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Platform Modules */}
      <section className="bg-[#F5F7FA] border-b border-[#DCE3EC] py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Platform Modules"
              title="Structured tools for every phase of academic output."
              subtitle="Explore the modular capabilities registered in the GNEXIA workspace architecture. Each module links directly into the application shell."
            />
            <Link to="/features" className="shrink-0">
              <Button variant="secondary" size="sm">
                {t.nav.exploreFeatures}
              </Button>
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredModules.slice(0, 6).map((item, idx) => (
              <Card key={item.id} padding="md" surface="white" className="flex flex-col justify-between gap-4">
                <div>
                  <p className="font-mono text-xs tabular-nums text-[#18A6A6] mb-2">
                    0{idx + 1}
                  </p>
                  <h3 className="text-base font-semibold text-[#10253F]">
                    {t.nav.items[item.labelKey]}
                  </h3>
                  <p className="mt-2 text-sm text-[#4B5B70] leading-relaxed">
                    {item.description[locale]}
                  </p>
                </div>
                <Link
                  to={item.path}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-4 decoration-[#18A6A6]"
                >
                  Open module
                  <ArrowRight
                    className={`w-3.5 h-3.5 ${dir === 'rtl' ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Benefits for Students and Researchers (Deep Navy band) */}
      <section id="audience" className="bg-[#10253F] text-white py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-6">
          <SectionHeading
            eyebrow={t.audience.eyebrow}
            title={t.audience.title}
            subtitle={t.audience.subtitle}
            invert
          />

          <div className="mt-12 overflow-hidden rounded-lg border border-white/15">
            <ImageWithFallback
              src={CAMPUS_IMAGE}
              alt={t.audience.campusAlt}
              aspectClassName="aspect-[16/9] max-h-[420px] w-full"
              fallbackLabel={t.brand.name}
            />
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-white/15">
            {audiences.map((group) => (
              <div
                key={group.title}
                className="py-7 pe-6 border-b border-white/15 flex flex-col gap-2"
              >
                <h3 className="text-lg font-semibold text-white">{group.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{group.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Supported Academic Disciplines & Multilingual Support */}
      <section className="bg-white border-b border-[#DCE3EC] py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-6 grid grid-cols-1 gap-16 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeading
              eyebrow="Academic Disciplines"
              title="Built for empirical, theoretical, and interdisciplinary inquiry."
              subtitle="GNEXIA supports structured scientific methodologies across engineering, life sciences, social sciences, and the humanities."
            />
            <ul className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 divide-y divide-[#E8EDF3] border-t border-b border-[#E8EDF3]">
              {SUPPORTED_DISCIPLINES.map((discipline) => (
                <li key={discipline} className="py-3.5 text-sm font-medium text-[#202B3C]">
                  {discipline}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <SectionHeading
                eyebrow="Multilingual Support"
                title="Designed for global scholarship in EN, FR, and AR."
                subtitle="Switch the interface language anytime to experience localized navigation, forms, and full right-to-left (RTL) layout adaptation for Arabic researchers."
              />
              <div className="mt-8 space-y-4 border-t border-[#DCE3EC] pt-6">
                <div className="flex items-baseline justify-between gap-4 border-b border-[#E8EDF3] pb-3">
                  <span className="text-sm font-semibold text-[#10253F]">English</span>
                  <span className="text-xs text-[#64748B]">Default · LTR</span>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-b border-[#E8EDF3] pb-3">
                  <span className="text-sm font-semibold text-[#10253F]">Français</span>
                  <span className="text-xs text-[#64748B]">Localized · LTR</span>
                </div>
                <div className="flex items-baseline justify-between gap-4 pb-1">
                  <span className="text-sm font-semibold text-[#10253F]">العربية</span>
                  <span className="text-xs text-[#64748B]">Full RTL Layout</span>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      </section>

      {/* 6. How GNEXIA Works */}
      <section className="bg-[#F5F7FA] border-b border-[#DCE3EC] py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-6">
          <SectionHeading
            eyebrow="How It Works"
            title="A calm, verifiable workflow from idea to submission."
          />

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <Card key={item.step} padding="md" surface="white">
                <p className="font-mono text-xs tabular-nums font-medium text-[#18A6A6] mb-3">
                  {item.step}
                </p>
                <h3 className="text-base font-semibold text-[#10253F]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#4B5B70] leading-relaxed">{item.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ Accordion */}
      <section className="bg-white border-b border-[#DCE3EC] py-20 lg:py-24">
        <div className="mx-auto max-w-[960px] px-6">
          <SectionHeading
            eyebrow="Frequently Asked Questions"
            title="Clarity on platform scope, data handling, and integrations."
            align="center"
          />

          <div className="mt-12 divide-y divide-[#DCE3EC] border-t border-b border-[#DCE3EC]">
            {FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 py-5 text-start cursor-pointer hover:text-[#244C75] transition-colors"
                  >
                    <span className="text-base font-semibold text-[#10253F]">{faq.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 text-[#64748B] transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-[#18A6A6]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen ? (
                    <p className="pb-5 text-sm md:text-[15px] text-[#4B5B70] leading-relaxed max-w-[68ch]">
                      {faq.a}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Contact / Institutional Inquiry Section (real PostgreSQL persistence) */}
      <section id="inquiry" className="bg-[#F5F7FA] py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <SectionHeading
                eyebrow={t.inquiry.eyebrow}
                title={t.inquiry.title}
                subtitle={t.inquiry.subtitle}
              />
              <div>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-4 decoration-[#18A6A6]"
                >
                  Open full Contact page
                  <ArrowRight
                    className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <Card padding="lg" surface="white">
                {submittedRecord ? (
                  <div className="py-6 text-start space-y-4">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
                      <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-xl font-semibold text-[#10253F]">
                      {t.inquiry.successTitle}
                    </h3>
                    <p className="text-sm text-[#4B5B70] leading-relaxed max-w-lg">
                      {t.inquiry.successBody}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-[#64748B]">
                      Reference #{submittedRecord.id} · {submittedRecord.institution}
                    </p>
                    <div className="pt-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSubmittedRecord(null)}
                      >
                        {t.inquiry.submit}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleInquirySubmit} className="space-y-5" noValidate>
                    {submitError ? (
                      <ErrorBanner message={submitError} onDismiss={() => setSubmitError(null)} />
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <Input
                        label={t.inquiry.fullName}
                        placeholder={t.inquiry.fullNamePlaceholder}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        error={fieldErrors['fullName']}
                        required
                      />
                      <Input
                        label={t.inquiry.email}
                        type="email"
                        placeholder={t.inquiry.emailPlaceholder}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        error={fieldErrors['email']}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <Input
                        label={t.inquiry.institution}
                        placeholder={t.inquiry.institutionPlaceholder}
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        error={fieldErrors['institution']}
                        required
                      />
                      <Select
                        label={t.inquiry.role}
                        options={roleOptions}
                        value={role}
                        onChange={(e) => setRole(e.target.value as AcademicRole)}
                        error={fieldErrors['role']}
                      />
                    </div>

                    <Textarea
                      label={t.inquiry.message}
                      placeholder={t.inquiry.messagePlaceholder}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      error={fieldErrors['message']}
                      rows={4}
                      required
                    />

                    <div className="pt-1">
                      <Button type="submit" variant="primary" size="md" disabled={submitting}>
                        {submitting ? t.inquiry.submitting : t.inquiry.submit}
                      </Button>
                    </div>
                  </form>
                )}
              </Card>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
