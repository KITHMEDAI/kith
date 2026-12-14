// SIRS (aged care Serious Incident Response Scheme) priority checker logic,
// used by the free public tool at /tools/sirs-checker. Pure functions only so
// the rules can be unit-checked (scripts/workspace-test/sirs-check.ts).
//
// Rules follow the Aged Care Quality and Safety Commission's "About reportable
// incidents" page (checked 2026-11-12 and 2026-12-14, Aged Care Act 2024 in force):
// - reportable = one of the 8 types, occurred / alleged / suspected, to a
//   person receiving aged care;
// - Priority 1 = injury or discomfort needing medical or psychological
//   treatment (caused, or could reasonably have caused), unlawful sexual
//   contact or inappropriate sexual conduct, unexpected death, unexplained
//   absence, or reasonable grounds to report to police. 24 hours.
// - Priority 2 = every other reportable incident. 30 days.
// - Not reportable: incidents caused by an informed older person refusing care
//   or not following a recommended course of action.
// Where the user answers "not sure", we lean to Priority 1 and say so.

export const SIRS_SOURCE_URL = 'https://www.agedcarequality.gov.au/providers/serious-incident-response-scheme/reportable-incidents/about-reportable-incidents';
export const SIRS_RULES_CHECKED = '2026-12-14';

export type YesNoUnsure = 'yes' | 'no' | 'unsure';

export interface IncidentType {
  id: string;
  label: string;
  hint: string;
  alwaysP1?: boolean;          // Commission lists it as a Priority 1 example in its own right
}

export const INCIDENT_TYPES: IncidentType[] = [
  { id: 'force', label: 'Unreasonable use of force', hint: 'Hitting, pushing, shoving, rough handling, or force that isn’t reasonable in the situation.' },
  { id: 'sexual', label: 'Unlawful sexual contact or inappropriate sexual conduct', hint: 'Any sexual contact without consent, or sexual comments, touching or exposure that is inappropriate.', alwaysP1: true },
  { id: 'psych', label: 'Psychological or emotional abuse', hint: 'Yelling, threats, humiliation, intimidation, isolating the person, or ignoring them as punishment.' },
  { id: 'death', label: 'Unexpected death', hint: 'A death that resulted from care (or care that wasn’t given) and wasn’t expected.', alwaysP1: true },
  { id: 'stealing', label: 'Stealing or financial coercion by a staff member', hint: 'A worker taking money or belongings, or pressuring the person over their money, will or property.' },
  { id: 'neglect', label: 'Neglect', hint: 'Failing to provide the care, supervision, food, medication, hygiene or safety the person needs.' },
  { id: 'restrictive', label: 'Inappropriate use of restrictive practices', hint: 'Restraint, seclusion or sedation that isn’t authorised, isn’t a last resort, or isn’t used as set out in the person’s plan.' },
  { id: 'absence', label: 'Unexplained absence from care', hint: 'The person is missing, or left the service, and nobody knows where they are.', alwaysP1: true },
];

export const TYPE_MAP: Record<string, IncidentType> = Object.fromEntries(INCIDENT_TYPES.map(t => [t.id, t]));

export interface SirsAnswers {
  inCare?: YesNoUnsure;        // happened (or alleged / suspected) to a person receiving aged care
  type?: string;               // INCIDENT_TYPES id, 'none' or 'unsure'
  informedRefusal?: 'yes' | 'no'; // neglect only: caused only by an informed person refusing care
  harm?: YesNoUnsure;          // injury / discomfort needing treatment, actual or reasonably possible
  police?: YesNoUnsure;        // reasonable grounds to report to police (possible crime / ongoing danger)
}

export type SirsOutcome =
  | { kind: 'incomplete'; next: 'inCare' | 'type' | 'informedRefusal' | 'harm' | 'police' }
  | { kind: 'not-aged-care' }
  | { kind: 'type-unsure' }
  | { kind: 'not-reportable'; reason: 'no-type' | 'informed-refusal' }
  | { kind: 'priority'; priority: 1 | 2; reasons: string[]; assumed: boolean; police: YesNoUnsure | 'likely' };

/** Which questions apply given the answers so far (drives what the UI shows). */
export function needsHarmAndPolice(a: SirsAnswers): boolean {
  const t = a.type ? TYPE_MAP[a.type] : undefined;
  if (!t || t.alwaysP1) return false;
  if (t.id === 'neglect' && a.informedRefusal !== 'no') return false;
  return true;
}

export function assessSirs(a: SirsAnswers): SirsOutcome {
  if (!a.inCare) return { kind: 'incomplete', next: 'inCare' };
  if (a.inCare === 'no') return { kind: 'not-aged-care' };
  if (!a.type) return { kind: 'incomplete', next: 'type' };
  if (a.type === 'none') return { kind: 'not-reportable', reason: 'no-type' };
  const t = TYPE_MAP[a.type];
  if (!t) return { kind: 'type-unsure' };

  if (t.alwaysP1) {
    return {
      kind: 'priority',
      priority: 1,
      reasons: [`${t.label} is always treated as Priority 1.`],
      assumed: false,
      // Sexual contact is very likely a police matter; the others depend on facts.
      police: t.id === 'sexual' ? 'likely' : 'unsure',
    };
  }

  if (t.id === 'neglect') {
    if (!a.informedRefusal) return { kind: 'incomplete', next: 'informedRefusal' };
    if (a.informedRefusal === 'yes') return { kind: 'not-reportable', reason: 'informed-refusal' };
  }

  if (!a.harm) return { kind: 'incomplete', next: 'harm' };
  if (!a.police) return { kind: 'incomplete', next: 'police' };

  const reasons: string[] = [];
  if (a.harm === 'yes') reasons.push('It caused, or could reasonably have caused, injury or discomfort needing medical or psychological treatment.');
  if (a.harm === 'unsure') reasons.push('You’re not sure whether it caused (or could have caused) injury or discomfort needing treatment, so treat it as Priority 1 until someone decides otherwise.');
  if (a.police === 'yes') reasons.push('There are reasonable grounds to report it to police.');
  if (a.police === 'unsure') reasons.push('You’re not sure whether it’s a police matter. The Commission says that if you’re unsure, report it to police, which also makes it Priority 1.');

  if (reasons.length) {
    return { kind: 'priority', priority: 1, reasons, assumed: a.harm !== 'yes' && a.police !== 'yes', police: a.police };
  }
  return {
    kind: 'priority',
    priority: 2,
    reasons: [`${t.label} with no injury or discomfort needing treatment (actual or reasonably possible) and no grounds to involve police.`],
    assumed: false,
    police: 'no',
  };
}

/** Notification deadline from the moment the service became aware. */
export function sirsDeadline(priority: 1 | 2, awareAt: Date): Date {
  const d = new Date(awareAt.getTime());
  if (priority === 1) d.setHours(d.getHours() + 24);
  else d.setDate(d.getDate() + 30);
  return d;
}
