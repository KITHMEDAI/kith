import type { Metadata } from 'next';
import { Header, Footer, FaqSection, signupHref } from '@/components/workspace/Landing';
import SirsChecker from '@/components/workspace/SirsChecker';
import { INCIDENT_TYPES, SIRS_SOURCE_URL, SIRS_RULES_CHECKED } from '@/lib/workspace/sirs';
import { USE_CASE_MAP } from '@/lib/workspace/use-cases';
import { WS_URL, WS_NAME, absolute, faqLd, ldJson, socialMeta, type Faq } from '@/lib/workspace/site';

// Free SIRS decision tool. Targets the searches Search Console already shows
// work.kith.space for ("sirs reporting tool", "sirs incident reporting tool",
// "sirs decision making tool aged care"). Rules live in lib/workspace/sirs.ts.

const PATH = '/tools/sirs-checker';
const TITLE = 'SIRS Decision Tool: Priority 1 or Priority 2? (Free) | Kith';
const DESCRIPTION = 'Free SIRS checker for aged care. Answer 4 quick questions to see if an incident is reportable, Priority 1 (24 hours) or Priority 2 (30 days), and your exact deadline.';
const PUBLISHED = '2026-12-14';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  ...socialMeta(TITLE, DESCRIPTION, PATH),
  robots: { index: true, follow: true },
};

const FAQ: Faq[] = [
  { q: 'What is the difference between SIRS Priority 1 and Priority 2?', a: 'Priority 1 incidents must be reported to the Aged Care Quality and Safety Commission within 24 hours of becoming aware. They include incidents that caused, or could reasonably have caused, injury or discomfort needing medical or psychological treatment, unlawful sexual contact or inappropriate sexual conduct, unexpected deaths, unexplained absences, and incidents where there are reasonable grounds to contact police. Every other reportable incident is Priority 2 and must be reported within 30 days.' },
  { q: 'When does the 24-hour clock start?', a: 'When the provider becomes aware of the incident, not when the investigation finishes or the report is written. That is why staff should tell the person responsible for incidents straight away.' },
  { q: 'Do I need to report incidents that are only alleged or suspected?', a: 'Yes. Suspected and alleged incidents must be reported, including ones under investigation, ones the older person doesn’t want reported, and ones involving people with cognitive impairment.' },
  { q: 'Does SIRS apply to home care?', a: 'Yes. SIRS covers residential aged care and care delivered at home. For home services, all reportable incidents connected to the care must be notified.' },
  { q: 'Is this tool the official SIRS decision support tool?', a: 'No. It is a free quick check made by Kith, based on the Commission’s published guidance. The Commission has its own decision support tool and reportable incidents workflow, and your provider makes the final decision.' },
  { q: 'Is anything I enter saved?', a: 'No. The checker runs in your browser. Nothing you pick or type is stored or sent anywhere.' },
];

function toolLd() {
  const url = absolute(PATH);
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      '@id': `${url}#app`,
      name: 'SIRS Priority Checker',
      url,
      description: DESCRIPTION,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (web browser)',
      inLanguage: 'en-AU',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'AUD' },
      datePublished: PUBLISHED,
      dateModified: SIRS_RULES_CHECKED,
      provider: { '@type': 'Organization', name: WS_NAME, url: WS_URL },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: WS_NAME, item: WS_URL },
        { '@type': 'ListItem', position: 2, name: 'SIRS checker', item: url },
      ],
    },
    faqLd(FAQ),
  ];
}

export default function SirsCheckerPage() {
  const field = USE_CASE_MAP['aged-care']?.field;
  return (
    <div className="bg-slate-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(toolLd()) }} />
      <Header />
      <main className="mx-auto max-w-3xl px-4 pb-6 pt-6 lg:pt-10">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
          <a href="/" className="hover:text-slate-800">Kith Workspace</a> / Free tools
        </nav>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">SIRS checker: is it Priority 1 or Priority 2?</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          A free decision tool for aged care workers and managers. Answer a few questions to see whether an incident is reportable under the Serious Incident Response Scheme, which priority it is, and when the Commission must be notified.
        </p>
        <p className="mt-2 text-sm text-slate-500">Free · no sign-up · rules checked {new Date(`${SIRS_RULES_CHECKED}T00:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}</p>

        <div className="mt-6">
          <SirsChecker signupHref={`${signupHref(field)}`} />
        </div>

        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Priority 1 vs Priority 2 at a glance</h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-900">
                <tr><th scope="col" className="px-4 py-2.5 font-semibold">Priority</th><th scope="col" className="px-4 py-2.5 font-semibold">When it applies</th><th scope="col" className="px-4 py-2.5 font-semibold">Notify within</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="px-4 py-2.5 align-top font-medium">Priority 1</td>
                  <td className="px-4 py-2.5 align-top">Injury or discomfort needing medical or psychological treatment (caused, or could reasonably have caused); unlawful sexual contact or inappropriate sexual conduct; unexpected death; unexplained absence; or reasonable grounds to report to police</td>
                  <td className="px-4 py-2.5 align-top">24 hours</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 align-top font-medium">Priority 2</td>
                  <td className="px-4 py-2.5 align-top">Every other reportable incident</td>
                  <td className="px-4 py-2.5 align-top">30 days</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-semibold tracking-tight">The 8 SIRS reportable incident types</h2>
          <ul className="mt-3 space-y-2 text-slate-700">
            {INCIDENT_TYPES.map(t => (
              <li key={t.id} className="leading-relaxed"><b className="text-slate-900">{t.label}.</b> {t.hint}</li>
            ))}
          </ul>
          <p className="mt-4 leading-relaxed text-slate-700">
            You don’t need to notify incidents caused by an informed older person refusing care or not following a recommended course of action. Record them in the person’s care plan instead.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-semibold tracking-tight">Read more</h2>
          <ul className="mt-3 space-y-2">
            <li><a href="/guides/aged-care-sirs-reporting" className="text-violet-700 hover:underline">Aged care SIRS reporting: Priority 1 vs Priority 2 (full guide with an example)</a></li>
            <li><a href="/guides/how-to-write-an-incident-report" className="text-violet-700 hover:underline">How to write an incident report at work</a></li>
            <li><a href="/guides/aged-care-progress-notes" className="text-violet-700 hover:underline">Aged care progress notes: what to include</a></li>
            <li><a href="/for/incident-reports" className="text-violet-700 hover:underline">Write incident reports by voice with Kith</a></li>
          </ul>
        </section>
      </main>

      <div className="mx-auto max-w-3xl">
        <FaqSection faq={FAQ} title="Common questions" />
      </div>

      <section className="mx-auto max-w-3xl px-4 pb-14">
        <h2 className="text-lg font-semibold">Sources</h2>
        <ul className="mt-3 space-y-1.5 text-sm">
          <li><a href={SIRS_SOURCE_URL} className="text-violet-700 underline" rel="noopener" target="_blank">Aged Care Quality and Safety Commission: About reportable incidents</a></li>
          <li><a href="https://www.agedcarequality.gov.au/providers/serious-incident-response-scheme" className="text-violet-700 underline" rel="noopener" target="_blank">Aged Care Quality and Safety Commission: Serious Incident Response Scheme</a></li>
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          General information, not legal advice. Check the Commission’s current guidance and your organisation’s incident management policy. If in doubt, treat the incident as Priority 1 and ask.
        </p>
      </section>
      <Footer />
    </div>
  );
}
