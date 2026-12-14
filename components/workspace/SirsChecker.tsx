'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Copy, RotateCcw, ArrowRight, ShieldAlert, Info } from 'lucide-react';
import { INCIDENT_TYPES, TYPE_MAP, assessSirs, needsHarmAndPolice, sirsDeadline, SIRS_SOURCE_URL, type SirsAnswers, type YesNoUnsure } from '@/lib/workspace/sirs';

// Free SIRS Priority 1 / Priority 2 checker (public, /tools/sirs-checker).
// Runs entirely in the browser: nothing typed or picked here is sent anywhere.

const YNU: { v: YesNoUnsure; label: string }[] = [
  { v: 'yes', label: 'Yes' },
  { v: 'no', label: 'No' },
  { v: 'unsure', label: 'Not sure' },
];

function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition ${selected ? 'border-violet-600 bg-violet-600 text-white' : 'border-slate-300 bg-white text-slate-800 hover:border-violet-400'}`}
    >
      {children}
    </button>
  );
}

function Step({ n, title, help, children }: { n: number; title: string; help?: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-slate-100 pt-5 first:border-0 first:pt-0">
      <legend className="flex gap-2 text-base font-semibold text-slate-900">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs text-violet-700">{n}</span>
        {title}
      </legend>
      {help && <p className="ml-8 mt-1 text-sm leading-relaxed text-slate-500">{help}</p>}
      <div className="ml-8 mt-3">{children}</div>
    </fieldset>
  );
}

const fmt = (d: Date) => d.toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function SirsChecker({ signupHref }: { signupHref: string }) {
  const [a, setA] = useState<SirsAnswers>({});
  const [awareAt, setAwareAt] = useState('');
  const [copied, setCopied] = useState(false);

  // Changing an earlier answer clears the ones after it, so the result always matches what's on screen.
  const set = (patch: Partial<SirsAnswers>, clear: (keyof SirsAnswers)[]) => {
    setCopied(false);
    setA(prev => {
      const next = { ...prev, ...patch };
      clear.forEach(k => { delete next[k]; });
      return next;
    });
  };

  const outcome = useMemo(() => assessSirs(a), [a]);
  const resultRef = useRef<HTMLDivElement>(null);
  const resultKey = outcome.kind === 'priority' ? `p${outcome.priority}` : outcome.kind;
  // Bring a new result into view: on phones it appears below the long incident list.
  useEffect(() => {
    if (resultKey === 'incomplete') return;
    // Wait a frame so the result has its height, otherwise the smooth scroll stops short.
    const id = window.setTimeout(() => {
      const el = resultRef.current;
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 16, behavior: 'smooth' });
    }, 60);
    return () => window.clearTimeout(id);
  }, [resultKey]);
  const type = a.type ? TYPE_MAP[a.type] : undefined;
  const showRefusal = a.inCare && a.inCare !== 'no' && a.type === 'neglect';
  const showHarm = a.inCare && a.inCare !== 'no' && needsHarmAndPolice(a);
  const deadline = outcome.kind === 'priority' && awareAt ? sirsDeadline(outcome.priority, new Date(awareAt)) : null;
  let step = 2;

  const summary = outcome.kind === 'priority'
    ? [
        `SIRS check (Kith, ${new Date().toLocaleDateString('en-AU')}): Priority ${outcome.priority}`,
        `Incident type: ${type?.label ?? ''}`,
        ...outcome.reasons.map(r => `- ${r}`),
        `Notify the Commission within ${outcome.priority === 1 ? '24 hours' : '30 days'} of becoming aware${deadline ? ` (by ${fmt(deadline)})` : ''}.`,
        'To be confirmed by the person responsible for incident management.',
      ].join('\n')
    : '';

  const copy = async () => {
    try { await navigator.clipboard.writeText(summary); setCopied(true); } catch { /* clipboard blocked */ }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="space-y-6">
        <Step n={1} title="Did it happen to a person receiving aged care?" help="Include incidents that are only alleged or suspected, and people with cognitive impairment. Residential care and care at home both count.">
          <div className="flex flex-wrap gap-2">
            {YNU.map(o => <Choice key={o.v} selected={a.inCare === o.v} onClick={() => set({ inCare: o.v }, [])}>{o.label}</Choice>)}
          </div>
        </Step>

        {a.inCare && a.inCare !== 'no' && (
          <Step n={step++} title="What kind of incident is it?" help="Pick the closest match. If more than one fits, pick the most serious.">
            <div className="grid gap-2">
              {INCIDENT_TYPES.map(t => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={a.type === t.id}
                  onClick={() => set({ type: t.id }, ['informedRefusal', 'harm', 'police'])}
                  className={`rounded-xl border px-4 py-3 text-left transition ${a.type === t.id ? 'border-violet-600 bg-violet-50 ring-1 ring-violet-600' : 'border-slate-200 hover:border-violet-400'}`}
                >
                  <span className="block text-sm font-semibold text-slate-900">{t.label}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{t.hint}</span>
                </button>
              ))}
              <div className="flex flex-wrap gap-2 pt-1">
                <Choice selected={a.type === 'unsure'} onClick={() => set({ type: 'unsure' }, ['informedRefusal', 'harm', 'police'])}>Not sure which</Choice>
                <Choice selected={a.type === 'none'} onClick={() => set({ type: 'none' }, ['informedRefusal', 'harm', 'police'])}>None of these</Choice>
              </div>
            </div>
          </Step>
        )}

        {showRefusal && (
          <Step n={step++} title="Was it caused only by an informed person refusing care?" help="For example, the person understood the risks and still refused a shower, a meal or a recommended treatment.">
            <div className="flex flex-wrap gap-2">
              <Choice selected={a.informedRefusal === 'yes'} onClick={() => set({ informedRefusal: 'yes' }, ['harm', 'police'])}>Yes, informed refusal</Choice>
              <Choice selected={a.informedRefusal === 'no'} onClick={() => set({ informedRefusal: 'no' }, ['harm', 'police'])}>No / not sure</Choice>
            </div>
          </Step>
        )}

        {showHarm && (
          <Step n={step++} title="Did it cause, or could it reasonably have caused, injury or discomfort that needs medical or psychological treatment?" help="Count bruises, cuts and fractures, and emotional or psychological harm too. If it could have caused harm, the answer is yes even if the person seems fine.">
            <div className="flex flex-wrap gap-2">
              {YNU.map(o => <Choice key={o.v} selected={a.harm === o.v} onClick={() => set({ harm: o.v }, [])}>{o.label}</Choice>)}
            </div>
          </Step>
        )}

        {showHarm && a.harm && (
          <Step n={step++} title="Are there reasonable grounds to report it to police?" help="For example, a possible assault or theft, or ongoing danger to the person.">
            <div className="flex flex-wrap gap-2">
              {YNU.map(o => <Choice key={o.v} selected={a.police === o.v} onClick={() => set({ police: o.v }, [])}>{o.label}</Choice>)}
            </div>
          </Step>
        )}
      </div>

      {/* Result */}
      <div aria-live="polite" ref={resultRef} className="scroll-mt-4">
        {outcome.kind === 'not-aged-care' && (
          <Result tone="slate" icon={<Info className="h-5 w-5" aria-hidden />} title="SIRS probably doesn’t apply">
            <p>SIRS covers incidents involving people receiving aged care. If the person is an NDIS participant, the NDIS reportable incident rules may apply instead: see <a className="underline" href="/guides/ndis-reportable-incidents">NDIS reportable incidents</a>. Record the incident in your incident management system either way.</p>
          </Result>
        )}

        {outcome.kind === 'type-unsure' && (
          <Result tone="amber" icon={<AlertTriangle className="h-5 w-5" aria-hidden />} title="Ask your manager now, and treat it as urgent">
            <p>The provider decides whether an incident is reportable. Tell the person responsible for incidents straight away and write down the facts now. Until it’s decided, assume it could be Priority 1 (24 hours), because the clock starts when the service becomes aware.</p>
          </Result>
        )}

        {outcome.kind === 'not-reportable' && (
          <Result tone="slate" icon={<CheckCircle2 className="h-5 w-5" aria-hidden />} title="Probably not a SIRS reportable incident">
            {outcome.reason === 'no-type'
              ? <p>It doesn’t match any of the 8 reportable incident types. Still record it in your incident management system. If anything changes, for example the person is later found to be injured or something new comes out, check it again.</p>
              : <p>Incidents caused by an informed person refusing care, or not following a recommended course of action, don’t need to be notified. Record the refusal in their care plan: what happened, why you understand they refused, and what you did to reduce the risk. You still have to provide care if they come to harm.</p>}
          </Result>
        )}

        {outcome.kind === 'priority' && (
          <Result
            tone={outcome.priority === 1 ? 'red' : 'violet'}
            icon={outcome.priority === 1 ? <ShieldAlert className="h-5 w-5" aria-hidden /> : <Clock className="h-5 w-5" aria-hidden />}
            title={`Priority ${outcome.priority}: notify the Commission within ${outcome.priority === 1 ? '24 hours' : '30 days'}`}
          >
            <ul className="list-disc space-y-1 pl-5">{outcome.reasons.map(r => <li key={r}>{r}</li>)}</ul>

            <label className="mt-4 block text-sm font-medium">
              When did your service become aware?
              <input type="datetime-local" value={awareAt} onChange={e => setAwareAt(e.target.value)} className="mt-1 block w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />
            </label>
            {deadline && <p className="mt-2 text-sm font-semibold">Notify by: {fmt(deadline)}</p>}

            <h3 className="mt-5 text-sm font-semibold">What to do now</h3>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">
              <li>Make sure the person is safe and gets any medical help they need.</li>
              {(outcome.police === 'yes' || outcome.police === 'likely' || outcome.police === 'unsure') && (
                <li>
                  {outcome.police === 'yes' || outcome.police === 'likely' ? 'Call the police: ' : 'If it might be a crime or there’s ongoing danger, call the police: '}
                  this must happen within 24 hours. If you’re not sure whether it’s criminal, report it anyway.
                </li>
              )}
              <li>Tell the person responsible for incidents at your service now. The deadline runs from when the service becomes aware, not from when the report is written.</li>
              <li>Write down what you saw and heard, in order, with times, names and exact injuries.</li>
              <li>The provider notifies the Commission through the My Aged Care provider portal and records it in the incident management system.</li>
            </ol>

            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={copy} className="inline-flex items-center gap-2 rounded-lg border border-current/30 bg-white/70 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-white">
                <Copy className="h-4 w-4" aria-hidden /> {copied ? 'Copied' : 'Copy result for your records'}
              </button>
            </div>
          </Result>
        )}
      </div>

      {(outcome.kind !== 'incomplete') && (
        <>
          <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-slate-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed">
              <b>Now write the incident record.</b> Talk through what happened for two minutes and Kith writes it in a SIRS-ready format: times, people, injuries, actions taken, who was told.
            </p>
            <a href={signupHref} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-400">
              Try it free <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </div>
          <button type="button" onClick={() => { setA({}); setAwareAt(''); setCopied(false); }} className="mt-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
            <RotateCcw className="h-4 w-4" aria-hidden /> Start again
          </button>
        </>
      )}

      <p className="mt-5 text-xs leading-relaxed text-slate-500">
        A guide only, based on the <a href={SIRS_SOURCE_URL} className="underline" target="_blank" rel="noopener">Aged Care Quality and Safety Commission’s guidance</a>. Your provider makes the final decision. Nothing you choose here is saved or sent anywhere.
      </p>
    </div>
  );
}

const TONES = {
  red: 'border-red-200 bg-red-50 text-red-950',
  violet: 'border-violet-200 bg-violet-50 text-violet-950',
  amber: 'border-amber-200 bg-amber-50 text-amber-950',
  slate: 'border-slate-200 bg-slate-50 text-slate-900',
};

function Result({ tone, icon, title, children }: { tone: keyof typeof TONES; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className={`mt-6 rounded-2xl border p-5 ${TONES[tone]}`}>
      <h2 className="flex items-center gap-2 text-lg font-bold">{icon}{title}</h2>
      <div className="mt-3 text-sm leading-relaxed">{children}</div>
    </div>
  );
}
