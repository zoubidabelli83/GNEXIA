export type BillingInterval = 'monthly' | 'annual';

export interface PricingPlanConfig {
  id: 'free' | 'student' | 'researcher' | 'institution';
  name: string;
  audience: string;
  description: string;
  monthlyPriceLabel: string;
  annualPriceLabel: string;
  billingNote: string;
  highlighted?: boolean;
  ctaLabel: string;
  ctaTo: string;
  limits: {
    projects: string;
    literature: string;
    mentoring: string;
    collaboration: string;
    languages: string;
  };
  features: string[];
}

/**
 * Configurable GNEXIA pricing plan definitions.
 * Prices are intentionally marked as configurable drafts until billing
 * is enabled in a subsequent development phase (no payment processing active).
 */
export const PRICING_PLANS: PricingPlanConfig[] = [
  {
    id: 'free',
    name: 'Free',
    audience: 'For exploring the platform',
    description:
      'Essential workspace access for scoping an initial research idea and verifying references.',
    monthlyPriceLabel: '$0',
    annualPriceLabel: '$0',
    billingNote: 'Always free introductory tier',
    ctaLabel: 'Get Started',
    ctaTo: '/workspace',
    limits: {
      projects: 'Up to 2 active projects',
      literature: 'Public Semantic Scholar search',
      mentoring: 'Standard research framing guides',
      collaboration: 'Individual account',
      languages: 'EN · FR · AR (RTL)',
    },
    features: [
      'Up to 2 active research projects in PostgreSQL',
      'Public Semantic Scholar literature discovery',
      'Core research lifecycle checklist (Discover → Publish)',
      'Full English, French, and Arabic RTL interface',
    ],
  },
  {
    id: 'student',
    name: 'Student',
    audience: "For Undergraduate & Master's students",
    description:
      'Structured support for capstone projects, dissertations, literature synthesis, and clear academic writing.',
    monthlyPriceLabel: 'TBD',
    annualPriceLabel: 'TBD',
    billingNote: 'Academic discount tier (billing not active yet)',
    highlighted: true,
    ctaLabel: 'Join Student Tier',
    ctaTo: '/workspace',
    limits: {
      projects: 'Up to 10 active projects',
      literature: 'Saved collections & screening logs',
      mentoring: 'Planned academic writing guidance',
      collaboration: 'Share drafts with 1 supervisor',
      languages: 'EN · FR · AR (RTL)',
    },
    features: [
      'Up to 10 structured thesis or capstone projects',
      'Annotated reading library and citation verification workflows',
      'IMRaD section templates for coursework and theses',
      'Supervisor milestone sharing (planned module)',
    ],
  },
  {
    id: 'researcher',
    name: 'Researcher',
    audience: 'For PhD candidates & faculty',
    description:
      'Full lifecycle capacity for multi-year corpora, journal preparation, and traceable scientific manuscripts.',
    monthlyPriceLabel: 'TBD',
    annualPriceLabel: 'TBD',
    billingNote: 'Individual research tier (billing not active yet)',
    ctaLabel: 'Explore Researcher Tier',
    ctaTo: '/workspace',
    limits: {
      projects: 'Unlimited active projects',
      literature: 'Cross-source synthesis matrices',
      mentoring: 'Extended AI mentor quota (planned)',
      collaboration: 'Multi-author co-writing (planned)',
      languages: 'EN · FR · AR (RTL)',
    },
    features: [
      'Unlimited research projects and revision records',
      'CrossRef, OpenAlex & Semantic Scholar integration adapters',
      'Pre-submission reporting checklists (PRISMA, CONSORT, STROBE)',
      'Target journal formatting and reviewer response logs',
    ],
  },
  {
    id: 'institution',
    name: 'Institution',
    audience: 'For universities & research labs',
    description:
      'Centralized governance, cohort supervision, and multilingual deployment tailored to academic faculties.',
    monthlyPriceLabel: 'Custom',
    annualPriceLabel: 'Custom',
    billingNote: 'Tailored institutional agreement',
    ctaLabel: 'Contact Our Team',
    ctaTo: '/contact',
    limits: {
      projects: 'Department-wide capacity',
      literature: 'Custom institutional API keys',
      mentoring: 'Configurable faculty policies',
      collaboration: 'Role-based supervision cohorts',
      languages: 'EN · FR · AR (RTL)',
    },
    features: [
      'Role-based governance for students, supervisors, and admins',
      'Cohort progress oversight and milestone reporting',
      'Dedicated environment configuration and optional SSO/ORCID',
      'Direct onboarding and academic integrity policy alignment',
    ],
  },
];

export const PLAN_COMPARISON_ROWS: Array<{
  key: keyof PricingPlanConfig['limits'];
  label: string;
}> = [
  { key: 'projects', label: 'Research Projects' },
  { key: 'literature', label: 'Literature Discovery' },
  { key: 'mentoring', label: 'Academic Mentoring' },
  { key: 'collaboration', label: 'Collaboration & Oversight' },
  { key: 'languages', label: 'Interface Languages' },
];
