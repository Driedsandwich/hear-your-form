import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
const fixtures = [
  ['labels', ['q', 'order'], 0], ['unnamed', ['q', 'order'], 2], ['tabindex', ['one', 'two', 'zero'], 1], ['references', ['customer'], 0], ['states', ['gift', 'expand', 'count'], 0], ['static', ['note', 'product'], 0], ['unsafe', ['safe', 'link'], 0]
];
const results = [];
for (const [name, order, unnamed] of fixtures) {
  const args = ['cli.mjs', 'announce', `fixtures/snippets/${name}.html`, '--json'];
  const run = spawnSync(process.execPath, args, { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const output = JSON.parse(run.stdout);
  await writeFile(`results/cli-${name}.json`, run.stdout);
  assert.deepEqual(output.sequence.map(item => item.id), order);
  assert.equal(output.unnamed.length, unnamed);
  if (name === 'references') assert.deepEqual([output.sequence[0].name, output.sequence[0].description], ['Customer', 'Full name']);
  if (name === 'unnamed') assert.equal(output.unreachable.length, 1);
  if (name === 'unsafe') assert.ok(output.warnings.some(warning => warning.includes('script')));
  results.push({ command: `node ${args.join(' ')}`, exitCode: run.status, stops: output.sequence.length, unnamed: output.unnamed.length, unreachable: output.unreachable.length, utterances: output.sequence.map(item => item.utterance), outputFile: `results/cli-${name}.json`, passed: true });
}
const invalid = spawnSync(process.execPath, ['cli.mjs', 'announce', 'does-not-exist.html', '--json'], { encoding: 'utf8' });
assert.equal(invalid.status, 1);
assert.ok(JSON.parse(invalid.stderr).error);
const report = { command: 'npm run test:cli', passed: results.length, total: fixtures.length, missingFileExitCode: invalid.status, results };
await writeFile('results/cli.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
