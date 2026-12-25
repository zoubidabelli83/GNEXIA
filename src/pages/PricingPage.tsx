import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import {
  PLAN_COMPARISON_ROWS,
  PRICING_PLANS,
  type BillingInterval,
} from '../config/pricing.ts';
import { SectionHeading } from '../components/ui/SectionHeading.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Button } from '../components/ui/Button.tsx';

export function PricingPage() {
  const [interval, setInterval] = useState<BillingInterval>('monthly');

  return (
    <div>
      <section className="bg-[#F5F7FA] border-b border-[#DCE3EC] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-6 flex flex-col items-start gap-8">
          <SectionHeading
            eyebrow="Configurable Plans"
            title="Transparent tiers designed for students, scholars, and universities."
            subtitle="Pricing structures below are configurable drafts for evaluation. Payment processing and subscriptions are intentionally not active yet."
          />

          {/* Billing cadence control inside page body (never inside top bar) */}
          <div
            role="group"
            aria-label="Billing interval preview"
            className="inline-flex items-center gap-1 p-1 bg-[#E7ECF2] rounded-lg"
          >
            <button
              type="button"
              onClick={() => setInterval('monthly')}
              aria-pressed={interval === 'monthly'}
              className={`px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                interval === 'monthly'
                  ? 'bg-white text-[#10253F] shadow-xs'
                  : 'text-[#4B5B70] hover:text-[#10253F]'
              }`}
            >
              Monthly View
            </button>
            <button
              type="button"
              onClick={() => setInterval('annual')}
              aria-pressed={interval === 'annual'}
              className={`px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                interval === 'annual'
                  ? 'bg-white text-[#10253F] shadow-xs'
                  : 'text-[#4B5B70] hover:text-[#10253F]'
              }`}
            >
              Annual View
            </button>
          </div>
        </div>
      </section>

      {/* Four configurable plan cards */}
      <section className="bg-white border-b border-[#DCE3EC] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {PRICING_PLANS.map((plan) => {
              const price =
                interval === 'monthly' ? plan.monthlyPriceLabel : plan.annualPriceLabel;
              const isHighlighted = Boolean(plan.highlighted);

              return (
                <Card
                  key={plan.id}
                  padding="md"
                  surface={isHighlighted ? 'navy' : 'white'}
                  className="flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div>
                      <p
                        className={`text-xs font-medium ${
                          isHighlighted ? 'text-[#5ED4D4]' : 'text-[#18A6A6]'
                        }`}
                      >
                        {plan.audience}
                      </p>
                      <h2
                        className={`mt-1 text-2xl font-semibold ${
                          isHighlighted ? 'text-white' : 'text-[#10253F]'
                        }`}
                      >
                        {plan.name}
                      </h2>
                    </div>

                    <div>
                      <p
                        className={`font-mono text-3xl font-semibold tabular-nums ${
                          isHighlighted ? 'text-white' : 'text-[#10253F]'
                        }`}
                      >
                        {price}
                      </p>
                      <p
                        className={`mt-1 text-xs ${
                          isHighlighted ? 'text-slate-300' : 'text-[#64748B]'
                        }`}
                      >
                        {plan.billingNote}
                      </p>
                    </div>

                    <p
                      className={`text-sm leading-relaxed ${
                        isHighlighted ? 'text-slate-200' : 'text-[#4B5B70]'
                      }`}
                    >
                      {plan.description}
                    </p>

                    <ul className="space-y-2.5 pt-2 border-t border-current/10">
                      {plan.features.map((feat) => (
                        <li
                          key={feat}
                          className={`flex items-start gap-2.5 text-xs leading-relaxed ${
                            isHighlighted ? 'text-slate-200' : 'text-[#4B5B70]'
                          }`}
                        >
                          <Check
                            className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                              isHighlighted ? 'text-[#5ED4D4]' : 'text-[#18A6A6]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link to={plan.ctaTo} className="block">
                    <Button
                      variant={isHighlighted ? 'accent' : 'secondary'}
                      size="md"
                      className="w-full"
                    >
                      {plan.ctaLabel}
                    </Button>
                  </Link>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Structured Comparison Matrix */}
      <section className="bg-[#F5F7FA] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-6 space-y-6">
          <div>
            <h2 className="text-2xl font-semibold text-[#10253F]">Plan comparison matrix</h2>
            <p className="mt-1 text-sm text-[#4B5B70]">
              Configurable capacity limits across all four academic tiers.
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#DCE3EC] bg-white">
            <table className="w-full min-w-[680px] border-collapse text-start text-sm">
              <thead>
                <tr className="border-b border-[#DCE3EC] bg-[#F8FAFC]">
                  <th className="py-3.5 px-4 text-start font-semibold text-[#10253F]">
                    Capability
                  </th>
                  {PRICING_PLANS.map((plan) => (
                    <th
                      key={plan.id}
                      className="py-3.5 px-4 text-start font-semibold text-[#10253F]"
                    >
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EDF3]">
                {PLAN_COMPARISON_ROWS.map((row) => (
                  <tr key={row.key} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-4 font-medium text-[#10253F]">{row.label}</td>
                    {PRICING_PLANS.map((plan) => (
                      <td key={plan.id} className="py-3.5 px-4 text-[#4B5B70]">
                        {plan.limits[row.key]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
