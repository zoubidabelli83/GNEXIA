import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { createContactMessageSchema } from '../validation/schemas.ts';
import { publicRequest, ApiClientError } from '../lib/apiClient.ts';
import { SectionHeading } from '../components/ui/SectionHeading.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Input, Textarea } from '../components/ui/Input.tsx';
import { Button } from '../components/ui/Button.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import type { ApiSuccessResponse, ContactMessage } from '../types/index.ts';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedMessage, setSavedMessage] = useState<ContactMessage | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const parsed = createContactMessageSchema.safeParse({
      name,
      email,
      subject,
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
      const res = await publicRequest<ApiSuccessResponse<ContactMessage>>('/contact', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setSavedMessage(res.data);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (error) {
      if (error instanceof ApiClientError && error.details) {
        const mapped: Record<string, string> = {};
        for (const [key, errs] of Object.entries(error.details)) {
          if (errs && errs[0]) mapped[key] = errs[0];
        }
        setFieldErrors(mapped);
      }
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to send your message right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-[#F5F7FA] py-16 lg:py-24">
      <div className="mx-auto max-w-[1280px] px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-8">
            <SectionHeading
              eyebrow="Contact GNEXIA"
              title="Questions about research workflows, pilots, or institutional plans?"
              subtitle="Send a message directly to our team. Every submission is validated and stored in PostgreSQL with a confirmation reference number."
            />

            <div className="divide-y divide-[#DCE3EC] border-t border-b border-[#DCE3EC] text-sm">
              <div className="py-4">
                <p className="font-semibold text-[#10253F]">Academic & Student Support</p>
                <p className="mt-1 text-[#4B5B70]">
                  Questions regarding literature discovery, workspace setup, or multilingual RTL usage.
                </p>
              </div>
              <div className="py-4">
                <p className="font-semibold text-[#10253F]">Universities & Supervisors</p>
                <p className="mt-1 text-[#4B5B70]">
                  Pilot cohorts, departmental licensing, and optional external API integration planning.
                </p>
              </div>
              <div className="py-4">
                <p className="font-semibold text-[#10253F]">Privacy & Governance</p>
                <p className="mt-1 text-[#4B5B70]">
                  Data handling inquiries and institutional compliance alignment requests.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <Card padding="lg" surface="white">
              {savedMessage ? (
                <div className="py-6 space-y-4">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-semibold text-[#10253F]">Message received</h2>
                  <p className="text-sm text-[#4B5B70] leading-relaxed max-w-lg">
                    Thank you, {savedMessage.name}. Your message regarding “{savedMessage.subject}”
                    has been saved securely to our PostgreSQL database.
                  </p>
                  <p className="font-mono text-xs tabular-nums text-[#64748B]">
                    Reference #{savedMessage.id} · {savedMessage.email}
                  </p>
                  <div className="pt-2">
                    <Button variant="secondary" size="sm" onClick={() => setSavedMessage(null)}>
                      Send another message
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  {submitError ? (
                    <ErrorBanner message={submitError} onDismiss={() => setSubmitError(null)} />
                  ) : null}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Input
                      label="Name"
                      placeholder="Dr. Nadia Benali"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      error={fieldErrors['name']}
                      required
                    />
                    <Input
                      label="Email"
                      type="email"
                      placeholder="name@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      error={fieldErrors['email']}
                      required
                    />
                  </div>

                  <Input
                    label="Subject"
                    placeholder="Institutional pilot inquiry"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    error={fieldErrors['subject']}
                    required
                  />

                  <Textarea
                    label="Message"
                    placeholder="Tell us how we can support your research or institution."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    error={fieldErrors['message']}
                    rows={6}
                    required
                  />

                  <div className="pt-1">
                    <Button type="submit" variant="primary" size="md" disabled={submitting}>
                      {submitting ? 'Submitting...' : 'Submit Message'}
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
