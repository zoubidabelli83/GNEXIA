import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card.tsx';

const SECTIONS = [
  {
    title: '1. Overview',
    body: 'GNEXIA respects the privacy of students, researchers, supervisors, and institutional partners. This Privacy Policy explains how information is collected, stored, and protected when you use our website and research workspace.',
  },
  {
    title: '2. Information We Collect',
    body: 'When you sign in using Firebase Google Authentication, we receive your unique account identifier, email address, and display name. Within the workspace, we store the research projects, disciplines, lifecycle stages, and working research questions you explicitly create. If you submit the Contact or Institutional Inquiry forms, we store the name, email, subject or institution, and message you submit.',
  },
  {
    title: '3. Database Storage & Security',
    body: 'Application records are persisted in PostgreSQL using parameterized queries and scoped strictly to authenticated account owners on protected endpoints. Short-lived Firebase ID tokens are verified cryptographically on the Node.js backend for protected requests and are never stored in browser localStorage.',
  },
  {
    title: '4. AI Mentoring & Server-Side Processing',
    body: 'Server-side AI features run exclusively through the backend Gemini API integration using stateless requests (store: false) so prompts are not retained server-side by default. API keys are kept exclusively on the server and never exposed to the browser.',
  },
  {
    title: '5. Optional External Academic APIs',
    body: 'When you perform literature searches, search queries may be sent to the Semantic Scholar Graph API (public tier by default, or authenticated if configured by your administrator). Optional ORCID authentication remains disabled unless institutional credentials are configured.',
  },
  {
    title: '6. Browser Preferences',
    body: 'GNEXIA stores only your selected interface language (English, French, or Arabic) in browser localStorage under gnexia_locale so your preferred text direction (LTR or RTL) persists across visits.',
  },
  {
    title: '7. Your Rights & Contact',
    body: 'You may delete your own research projects directly inside the Workspace at any time. For privacy inquiries, data access, or deletion requests regarding submitted contact messages, please reach out through our Contact page.',
  },
];

export function PrivacyPolicyPage() {
  return (
    <section className="bg-[#F5F7FA] py-16 lg:py-24">
      <div className="mx-auto max-w-[860px] px-6 space-y-10">
        <header className="space-y-3 border-b border-[#DCE3EC] pb-8">
          <p className="text-sm font-semibold text-[#18A6A6]">Legal</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#10253F]">
            Privacy Policy
          </h1>
          <p className="text-xs font-mono tabular-nums text-[#64748B]">
            Effective Date: December 24, 2026
          </p>
        </header>

        <Card padding="lg" surface="white">
          <div className="divide-y divide-[#E8EDF3]">
            {SECTIONS.map((section) => (
              <article key={section.title} className="py-6 first:pt-0 last:pb-0 space-y-2">
                <h2 className="text-lg font-semibold text-[#10253F]">{section.title}</h2>
                <p className="text-sm md:text-[15px] text-[#4B5B70] leading-relaxed">
                  {section.body}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-8 pt-6 border-t border-[#DCE3EC] text-sm text-[#4B5B70]">
            Questions about this policy?{' '}
            <Link
              to="/contact"
              className="font-medium text-[#244C75] hover:text-[#10253F] underline underline-offset-4 decoration-[#18A6A6]"
            >
              Contact the GNEXIA team
            </Link>
            .
          </div>
        </Card>
      </div>
    </section>
  );
}
