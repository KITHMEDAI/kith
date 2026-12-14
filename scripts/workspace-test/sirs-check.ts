// Unit check for the SIRS checker rules (lib/workspace/sirs.ts).
// Run: npx tsx scripts/workspace-test/sirs-check.ts
import { assessSirs, sirsDeadline, type SirsAnswers } from '../../lib/workspace/sirs';

let fail = 0;
function expect(name: string, a: SirsAnswers, want: string) {
  const o = assessSirs(a);
  const got = o.kind === 'priority' ? `P${o.priority}` : o.kind === 'incomplete' ? `incomplete:${o.next}` : o.kind === 'not-reportable' ? `not-reportable:${o.reason}` : o.kind;
  const ok = got === want;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${got}${ok ? '' : ` (want ${want})`}`);
}

expect('empty', {}, 'incomplete:inCare');
expect('not in aged care', { inCare: 'no' }, 'not-aged-care');
expect('in-care unsure continues', { inCare: 'unsure' }, 'incomplete:type');
expect('no type', { inCare: 'yes', type: 'none' }, 'not-reportable:no-type');
expect('type unsure', { inCare: 'yes', type: 'unsure' }, 'type-unsure');
for (const t of ['sexual', 'death', 'absence']) expect(`${t} always P1`, { inCare: 'yes', type: t }, 'P1');
expect('force needs harm', { inCare: 'yes', type: 'force' }, 'incomplete:harm');
expect('force needs police', { inCare: 'yes', type: 'force', harm: 'no' }, 'incomplete:police');
expect('force no harm no police', { inCare: 'yes', type: 'force', harm: 'no', police: 'no' }, 'P2');
expect('force harm', { inCare: 'yes', type: 'force', harm: 'yes', police: 'no' }, 'P1');
expect('psych harm unsure', { inCare: 'yes', type: 'psych', harm: 'unsure', police: 'no' }, 'P1');
expect('stealing police', { inCare: 'yes', type: 'stealing', harm: 'no', police: 'yes' }, 'P1');
expect('stealing police unsure', { inCare: 'yes', type: 'stealing', harm: 'no', police: 'unsure' }, 'P1');
expect('neglect needs refusal q', { inCare: 'yes', type: 'neglect' }, 'incomplete:informedRefusal');
expect('neglect informed refusal', { inCare: 'yes', type: 'neglect', informedRefusal: 'yes' }, 'not-reportable:informed-refusal');
expect('neglect not refusal, harm', { inCare: 'yes', type: 'neglect', informedRefusal: 'no', harm: 'yes', police: 'no' }, 'P1');
expect('restrictive no harm', { inCare: 'yes', type: 'restrictive', harm: 'no', police: 'no' }, 'P2');

const base = new Date(2026, 10, 12, 14, 30);
const d1 = sirsDeadline(1, base), d2 = sirsDeadline(2, base);
const ok1 = d1.getDate() === 13 && d1.getHours() === 14, ok2 = d2.getMonth() === 11 && d2.getDate() === 12;
if (!ok1 || !ok2) fail++;
console.log(`${ok1 && ok2 ? 'PASS' : 'FAIL'}  deadlines: ${d1.toString()} / ${d2.toString()}`);

console.log(fail ? `\n${fail} FAILED` : '\nAll passed');
process.exit(fail ? 1 : 0);
