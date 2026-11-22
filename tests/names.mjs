import { JSDOM } from 'jsdom';
import { computeAccessibleName, computeAccessibleDescription } from 'dom-accessibility-api';
import { computeName, computeDescription } from '../core/announce.mjs';
import { cases } from './name-cases.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
const results = [];
const knownDifferences = {
  'title name fallback': {
    actual: { name: 'Email', description: '' }, oracle: { name: 'Email', description: 'Email' },
    reason: 'This training model suppresses a title description equal to the name to avoid speaking the same text twice. The installed oracle returns title as both name and description.'
  },
  'hidden reference subtree': {
    actual: { name: 'Outer inner', description: '' }, oracle: { name: 'Outer', description: '' },
    reason: 'This model includes the full text subtree of a directly referenced hidden node, including explicitly hidden descendants. The installed oracle omits the separately hidden inner span. Standards adjudication is unverified; this is a documented approximation.'
  }
};
for (const fixture of cases) {
  const dom = new JSDOM(fixture.html);
  const el = dom.window.document.getElementById('t');
  const actual = { name: computeName(el), description: computeDescription(el) };
  const oracle = { name: computeAccessibleName(el), description: computeAccessibleDescription(el) };
  const match = actual.name === oracle.name && actual.description === oracle.description;
  const known = knownDifferences[fixture.name];
  const expectedDifference = !match && known && JSON.stringify(actual) === JSON.stringify(known.actual) && JSON.stringify(oracle) === JSON.stringify(known.oracle);
  results.push({ ...fixture, actual, oracle, match, expectedDifference: Boolean(expectedDifference), reason: expectedDifference ? known.reason : undefined });
  dom.window.close();
}
const report = { command: 'npm run test:names', oracle: 'dom-accessibility-api 0.7.1', total: results.length, nameMatches: results.filter(item => item.actual.name === item.oracle.name).length, descriptionMatches: results.filter(item => item.actual.description === item.oracle.description).length, bothMatches: results.filter(item => item.match).length, mismatches: results.filter(item => !item.match), cases: results };
await mkdir('results', { recursive: true });
await writeFile('results/names.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, cases: undefined }, null, 2));
// Expected differences remain visible as mismatches; any new mismatch fails CI.
if (report.mismatches.some(item => !item.expectedDifference)) process.exitCode = 1;
