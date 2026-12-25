import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext.tsx';
import { SectionHeading } from '../components/ui/SectionHeading.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Button } from '../components/ui/Button.tsx';
import { ImageWithFallback } from '../components/ui/ImageWithFallback.tsx';

const CAMPUS_IMAGE = '/src/assets/images/institutional_campus_1798141257424.jpg';

const DIFFERENTIATORS = [
  {
    title: 'Lifecycle Continuity',
    description:
      'Instead of splitting discovery, literature review, drafting, and journal readiness across disconnected tools, GNEXIA keeps every stage inside one relational workspace.',
  },
  {
    title: 'English Scientific Precision',
    description:
      'Built specifically around the conventions of peer-reviewed academic English—supporting clarity, logical structure, and disciplinary register without erasing the author’s voice.',
  },
  {
    title: 'Honest, Verifiable Architecture',
    description:
      'PostgreSQL stores persistent user records, optional external APIs gracefully degrade when keys are absent, and no references or scores are fabricated.',
  },
  {
    title: 'Multilingual & Full RTL Support',
    description:
      'English default alongside French and complete right-to-left Arabic interface adaptation, welcoming scholars across diverse university systems.',
  },
];

const INTEGRITY_PRINCIPLES = [
  {
    index: '01',
    title: 'Authorship stays human',
    detail:
      'Scholars remain the intellectual authors responsible for claims, interpretations, experimental data, and final publication decisions.',
  },
  {
    index: '02',
    title: 'Traceable citations only',
    detail:
      'Every literature reference must come from verifiable bibliographic records rather than ungrounded generated citations.',
  },
  {
    index: '03',
    title: 'Transparent assistance',
    detail:
      'Server-side AI guidance is stateless by default and framed as mentoring, structuring, and editing support aligned with journal disclosure standards.',
  },
  {
    index: '04',
    title: 'Institutional governance',
    detail:
      'Role-based boundaries protect student drafts, advisor feedback, and departmental research projects.',
  },
];

export function AboutPage() {
  const { t } = useI18n();

  const targetUsers = [
    t.audience.groups.undergraduate,
    t.audience.groups.masters,
    t.audience.groups.phd,
    t.audience.groups.researcher,
    t.audience.groups.supervisor,
    t.audience.groups.institution,
  ];

  return (
    <div>
      {/* Intro Hero */}
      <section className="bg-[#F5F7FA] border-b border-[#DCE3EC] py-16 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-6 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-sm font-semibold text-[#18A6A6]">About GNEXIA</p>
            <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#10253F]">
              Built to bring calm rigor to the academic research lifecycle.
            </h1>
            <p className="text-base md:text-lg text-[#4B5B70] leading-relaxed max-w-[62ch]">
              GNEXIA is an English Scientific Research & Academic Mentor designed to help
              students, researchers, supervisors, and universities move systematically from
              initial topic discovery to publication-ready manuscripts.
            </p>
          </div>
          <div className="lg:col-span-5 overflow-hidden rounded-lg border border-[#DCE3EC]">
            <ImageWithFallback
              src={CAMPUS_IMAGE}
              alt="Contemporary university research courtyard"
              aspectClassName="aspect-[4/3]"
              fallbackLabel="GNEXIA"
            />
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="bg-white border-b border-[#DCE3EC] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-6 grid grid-cols-1 md:grid-cols-2 gap-10">
          <Card padding="lg" surface="subtle">
            <p className="font-mono text-xs tabular-nums text-[#18A6A6] mb-2">Mission</p>
            <h2 className="text-2xl font-semibold text-[#10253F]">
              Make rigorous scientific methodology accessible across disciplines.
            </h2>
            <p className="mt-4 text-sm md:text-[15px] text-[#4B5B70] leading-relaxed">
              We equip emerging and established scholars with structured workflows for scoping
              questions, reviewing real literature, articulating arguments in clear academic
              English, and meeting peer-review standards with confidence.
            </p>
          </Card>

          <Card padding="lg" surface="navy">
            <p className="font-mono text-xs tabular-nums text-[#5ED4D4] mb-2">Vision</p>
            <h2 className="text-2xl font-semibold text-white">
              A trusted multilingual companion for global research institutions.
            </h2>
            <p className="mt-4 text-sm md:text-[15px] text-slate-300 leading-relaxed">
              We envision universities worldwide uniting students, advisors, and research offices
              on a single transparent platform that respects intellectual integrity, data
              sovereignty, and linguistic diversity across English, French, and Arabic.
            </p>
          </Card>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="bg-[#F5F7FA] border-b border-[#DCE3EC] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-6 grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="space-y-4">
            <p className="text-sm font-semibold text-[#244C75]">The Problem</p>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#10253F]">
              Scholarly workflows are fragmented and demanding.
            </h2>
            <p className="text-sm md:text-[15px] text-[#4B5B70] leading-relaxed">
              Students and researchers often juggle reference managers, disconnected search
              engines, ad-hoc notes, spreadsheets, and generic writing tools that lack academic
              structure or citation discipline. Non-native English scholars face an additional
              barrier when translating sound scientific work into publishable prose.
            </p>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-semibold text-[#18A6A6]">The Solution</p>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#10253F]">
              One cohesive platform structured around Discover · Analyse · Write · Publish.
            </h2>
            <p className="text-sm md:text-[15px] text-[#4B5B70] leading-relaxed">
              GNEXIA organizes every milestone inside a modular PostgreSQL-backed workspace.
              Real bibliographic connectors feed reading collections, IMRaD writing tools guide
              argument coherence, and pre-submission checklists align drafts with publisher
              expectations.
            </p>
          </div>
        </div>
      </section>

      {/* Target Users */}
      <section className="bg-white border-b border-[#DCE3EC] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-6">
          <SectionHeading
            eyebrow="Target Users"
            title="Serving every stage of the academic career."
          />
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-[#DCE3EC]">
            {targetUsers.map((group) => (
              <div key={group.title} className="py-6 pe-6 border-b border-[#DCE3EC] space-y-2">
                <h3 className="text-base font-semibold text-[#10253F]">{group.title}</h3>
                <p className="text-sm text-[#4B5B70] leading-relaxed">{group.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Differentiators */}
      <section className="bg-[#F5F7FA] border-b border-[#DCE3EC] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-6">
          <SectionHeading
            eyebrow="Differentiators"
            title="What sets GNEXIA apart from generic writing tools."
          />
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            {DIFFERENTIATORS.map((item) => (
              <Card key={item.title} padding="md" surface="white">
                <h3 className="text-base font-semibold text-[#10253F]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#4B5B70] leading-relaxed">{item.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Academic Integrity */}
      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-6">
          <SectionHeading
            eyebrow="Academic Integrity"
            title="Research ethics built into every workflow."
            subtitle="Responsible scholarship requires transparency, citation fidelity, and human accountability at every step."
          />
          <div className="mt-10 divide-y divide-[#DCE3EC] border-t border-b border-[#DCE3EC]">
            {INTEGRITY_PRINCIPLES.map((item) => (
              <div key={item.index} className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4">
                <p className="md:col-span-1 font-mono text-xs tabular-nums font-medium text-[#18A6A6]">
                  {item.index}
                </p>
                <h3 className="md:col-span-4 text-base font-semibold text-[#10253F]">
                  {item.title}
                </h3>
                <p className="md:col-span-7 text-sm text-[#4B5B70] leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-4">
            <Link to="/features">
              <Button variant="primary">{t.nav.exploreFeatures}</Button>
            </Link>
            <Link to="/contact">
              <Button variant="secondary">{t.nav.contact}</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
