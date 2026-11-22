import assert from 'node:assert/strict';
import { readFile, writeFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { makeServer } from '../server.mjs';
import { chromiumExecutable } from './chromium.mjs';
try { await access('.cache/ms-playwright'); process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.cache/ms-playwright'); } catch {}
const { chromium } = await import('playwright');
const require = createRequire(import.meta.url);
const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
const server = makeServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
const report = { command: `${process.env.CHROMIUM_EXECUTABLE_PATH ? `CHROMIUM_EXECUTABLE_PATH=${process.env.CHROMIUM_EXECUTABLE_PATH} ` : ''}npm run test:browser`, axe: {}, keyboard: {}, privacy: {}, browser: null };
try {
  const executablePath = await chromiumExecutable();
  browser = await chromium.launch({ headless: true, executablePath });
  report.executablePath = executablePath;
  report.browser = browser.version();
  report.executableOverride = process.env.CHROMIUM_EXECUTABLE_PATH || null;
  for (const variant of ['broken', 'fixed']) {
    const page = await browser.newPage();
    const fragment = await readFile(`fixtures/${variant}.html`, 'utf8');
    await page.setContent(`<!doctype html><html lang="en"><head><title>Order fixture audit</title></head><body><main><h1>Order fixture audit</h1>${fragment}</main></body></html>`);
    await page.addScriptTag({ content: axeSource });
    const result = await page.evaluate(async () => axe.run());
    await writeFile(`results/axe-${variant}-full.json`, JSON.stringify(result, null, 2) + '\n');
    report.axe[variant] = { violationCount: result.violations.length, affectedNodes: result.violations.reduce((n, item) => n + item.nodes.length, 0), violations: result.violations.map(item => ({ id: item.id, impact: item.impact, nodes: item.nodes.length, targets: item.nodes.map(node => node.target), help: item.help })), incompleteCount: result.incomplete.length, incomplete: result.incomplete.map(item => ({ id: item.id, nodes: item.nodes.length })) };
    await page.close();
  }
  assert.equal(report.axe.fixed.violationCount, 0);
  assert.ok(report.axe.broken.violationCount > 0);
  const page = await browser.newPage();
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => requests.push(request.url()));
  await page.goto(origin);
  await page.waitForFunction(() => !document.querySelector('#start').disabled);
  const focused = () => page.evaluate(() => document.activeElement.id);
  const caption = () => page.locator('#caption').textContent();
  const observedFocus = [], observedCaptions = [];
  async function observe(expectedId, expectedCaption) {
    const id = await focused(), text = await caption();
    observedFocus.push(id); observedCaptions.push(text);
    assert.equal(id, expectedId);
    if (expectedCaption) assert.equal(text, expectedCaption);
  }
  // No click(), focus(), fill(), selectOption() or DOM value mutation in the challenge.
  await page.keyboard.press('Tab'); assert.equal(await focused(), 'start');
  assert.equal(await page.locator('#rate').inputValue(), '1');
  await page.keyboard.press('Enter');
  await observe('quantity', 'edit text, required');
  await page.keyboard.type('2');
  await page.keyboard.press('Tab'); await observe('customer', 'edit text, required');
  await page.keyboard.type('Alex');
  await page.keyboard.press('Enter');
  const brokenAttempt = await page.evaluate(() => window.practiceSnapshot());
  assert.equal(brokenAttempt.stage, 'broken');
  assert.equal(brokenAttempt.records.length, 0);
  assert.equal(await page.locator('#product').inputValue(), '');
  const brokenAnalysis = await page.evaluate(async () => (await import('./core/announce.mjs')).analyze(document.querySelector('#challenge')));
  assert.deepEqual(brokenAnalysis.sequence.map(el => el.id), ['quantity', 'customer']);
  assert.deepEqual(brokenAnalysis.unreachable.map(el => el.id), ['product', 'place-order']);
  await page.keyboard.press('Tab'); assert.equal(await focused(), 'fail');
  await page.keyboard.press('Enter');
  await observe('product', 'Product, combo box, required, value Choose a product');
  const fixedAnalysis = await page.evaluate(async () => (await import('./core/announce.mjs')).analyze(document.querySelector('#challenge')));
  assert.deepEqual(fixedAnalysis.sequence.map(el => el.id), ['product', 'quantity', 'customer', 'place-order']);
  await page.keyboard.press('n');
  assert.equal(await page.locator('#product').inputValue(), 'notebook');
  await page.keyboard.press('Tab'); await observe('quantity', 'Quantity, edit text, required');
  await page.keyboard.type('2');
  await page.keyboard.press('Tab'); await observe('customer', 'Customer name, edit text, required');
  await page.keyboard.type('Alex');
  await page.keyboard.press('Tab'); await observe('place-order', 'Place order, button');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.practiceSnapshot().stage === 'comparison');
  const snapshot = await page.evaluate(() => window.practiceSnapshot());
  assert.equal(snapshot.records[0].outcome, 'failed');
  assert.equal(snapshot.records[1].outcome, 'completed');
  assert.equal(await page.locator('#challenge').evaluate(el => el.classList.contains('dark')), false);
  assert.ok(await page.locator('#diff tr').count() >= 4);
  report.keyboard = { passed: true, brokenCompleted: false, brokenFailureReason: snapshot.records[0].reason, fixedCompleted: true, inputMethods: ['Tab', 'Enter', 'text keys'], observedFocus, observedCaptions, captionComparisons: observedCaptions.length, snapshot, speechStatus: await page.locator('#speech-status').textContent(), diffRows: await page.locator('#diff tr').count() };

  // Separate hostile paste test: content stays detached, URLs/scripts never execute.
  const before = requests.length;
  await page.locator('#html-input').fill(await readFile('fixtures/snippets/unsafe.html', 'utf8'));
  await page.locator('#analyze').click();
  const unsafe = JSON.parse(await page.locator('#analysis-output').textContent());
  assert.deepEqual(unsafe.sequence.map(item => item.name), ['Safe', 'Link']);
  assert.equal(await page.evaluate(() => window.PWNED), undefined);
  assert.equal(await page.locator('#safe').count(), 0);
  // Allow a rendering turn for any resource loader to attempt a request.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  report.privacy = { requestsAfterPaste: requests.slice(before), externalRequests: requests.filter(url => !url.startsWith(origin)), pastedElementsInLiveDOM: await page.locator('#safe').count(), scriptExecuted: await page.evaluate(() => Boolean(window.PWNED)) };
  assert.deepEqual(report.privacy.requestsAfterPaste, []);
  assert.deepEqual(report.privacy.externalRequests, []);
  report.pageErrors = errors;
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  report.error = { message: error.message, stack: error.stack };
  console.error(error);
  process.exitCode = 1;
} finally {
  await writeFile('results/browser.json', JSON.stringify(report, null, 2) + '\n');
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
