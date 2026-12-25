import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card.tsx';

const SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By accessing or using GNEXIA, you agree to comply with these Terms and Conditions and all applicable university policies, research ethics standards, and laws governing your jurisdiction.',
  },
  {
    title: '2. Academic Integrity & Author Responsibility',
    body: 'GNEXIA is an academic research workspace and mentoring aid. You remain solely responsible for verifying the accuracy of every claim, dataset, quotation, and bibliographic reference before submitting coursework, theses, or manuscripts to academic institutions or publishers.',
  },
  {
    title: '3. Ownership of Research Content',
    body: 'You retain full intellectual property rights over the research titles, questions, notes, drafts, and manuscripts you create and store within GNEXIA.',
  },
  {
    title: '4. Acceptable Use',
    body: 'You agree not to misuse the platform, attempt unauthorized access to other users’ records, interfere with backend APIs, submit unlawful content, or use automated tools to circumvent external bibliographic API rate limits.',
  },
  {
    title: '5. External Academic Services',
    body: 'Results returned from third-party bibliographic services such as Semantic Scholar remain subject to those providers’ respective terms, licenses, and availability. GNEXIA does not guarantee uninterrupted access to external public APIs.',
  },
  {
    title: '6. Plans & Future Billing',
    body: 'The Free, Student, Researcher, and Institution plans displayed on the Pricing page describe configurable tiers. Payment processing is not active during this development phase, and any future paid terms will be published before billing is enabled.',
  },
  {
    title: '7. Service Availability & Updates',
    body: 'GNEXIA is evolving iteratively. Features marked as planned modules may be introduced, updated, or refined as platform development progresses. We reserve the right to update these Terms and will revise the effective date above when changes are posted.',
  },
];

export function TermsPage() {
  return (
    <section className="bg-[#F5F7FA] py-16 lg:py-24">
      <div className="mx-auto max-w-[860px] px-6 space-y-10">
        <header className="space-y-3 border-b border-[#DCE3EC] pb-8">
          <p className="text-sm font-semibold text-[#18A6A6]">Legal</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#10253F]">
            Terms and Conditions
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
            Questions regarding these terms or institutional agreements?{' '}
            <Link
              to="/contact"
              className="font-medium text-[#244C75] hover:text-[#10253F] underline underline-offset-4 decoration-[#18A6A6]"
            >
              Reach out via our Contact page
            </Link>
            .
          </div>
        </Card>
      </div>
    </section>
  );
}
