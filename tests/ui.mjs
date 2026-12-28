import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { makeServer } from '../server.mjs';
import { chromiumExecutable } from './chromium.mjs';

const require = createRequire(import.meta.url);
const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
await mkdir('files/screens', { recursive: true });
const server = makeServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const executablePath = await chromiumExecutable();
const browser = await chromium.launch({ headless: true, executablePath });
const report = { command: 'npm run test:ui', browser: browser.version(), executablePath, sessions: [], cases: [], screenshots: [], requests: [], externalRequests: [], pageErrors: [], axe: [] };
const pages = [];
const id = page => page.evaluate(() => document.activeElement.id);
async function tabTo(page, target, backwards = false) {
  for (let i = 0; i < 70; i++) {
    if (await id(page) === target) return;
    await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab');
  }
  assert.fail(`Could not Tab to ${target}; focused ${await id(page)}`);
}
async function enter(page, target) { await tabTo(page, target); await page.keyboard.press('Enter'); }
async function open(viewport = { width: 1440, height: 900 }, options = {}) {
  const { mockClock, ...contextOptions } = options;
  const page = await browser.newPage({ viewport, ...contextOptions });
  if (mockClock) await page.clock.install();
  pages.push(page);
  page.on('request', request => {
    report.requests.push(request.url());
    if (!request.url().startsWith(origin + '/') && request.url() !== origin) report.externalRequests.push(request.url());
  });
  page.on('pageerror', error => report.pageErrors.push(error.message));
  await page.goto(origin);
  await page.waitForFunction(() => !document.querySelector('#start').disabled);
  await page.evaluate(() => document.fonts.ready);
  return page;
}
async function noOverflow(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Horizontal page overflow');
}
async function shot(page, name, fullPage = false) {
  const path = `files/screens/${name}.png`;
  await page.screenshot({ path, fullPage });
  report.screenshots.push(path);
}
async function axeUI(page, stage, intentionalBroken = false) {
  await page.evaluate(axeSource);
  const result = await page.evaluate(async () => axe.run(document, { rules: { 'color-contrast': { enabled: true } } }));
  const unexpected = result.violations.filter(item => !(intentionalBroken && ['label', 'select-name', 'aria-command-name'].includes(item.id) && item.nodes.every(node => node.target.every(target => /quantity|customer|product|place-order/.test(target)))));
  const symbolContrast = await page.evaluate(selectors => {
    function rgb(color) { return color.match(/[\d.]+/g)?.slice(0, 3).map(Number); }
    function luminance(channels) { return channels.map(c => { const n = c / 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; }).reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0); }
    return selectors.map(selector => {
      const el = document.querySelector(selector);
      const foreground = getComputedStyle(el).color;
      let background = 'rgb(20, 43, 58)';
      for (let parent = el; parent; parent = parent.parentElement) {
        const value = getComputedStyle(parent).backgroundColor;
        if (value !== 'rgba(0, 0, 0, 0)' && value !== 'transparent') { background = value; break; }
      }
      const a = luminance(rgb(foreground)), b = luminance(rgb(background));
      return { selector, foreground, background, ratio: (Math.max(a,b) + .05) / (Math.min(a,b) + .05) };
    });
  }, result.incomplete.filter(v => v.id === 'color-contrast').flatMap(v => v.nodes.map(n => n.target[0])));
  assert.ok(symbolContrast.every(item => item.ratio >= 4.5), `Symbol contrast below 4.5 in ${stage}`);
  report.axe.push({ stage, symbolContrast, violations: result.violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })), unexpected: unexpected.length, incomplete: result.incomplete.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({target: n.target, summary: n.failureSummary})) })) });
  assert.deepEqual(unexpected.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })), [], `Unexpected axe violations in ${stage}`);
}
async function toFixed(page) {
  await enter(page, 'start');
  assert.equal(await id(page), 'quantity');
  await page.keyboard.type('2');
  await page.keyboard.press('Tab');
  assert.equal(await id(page), 'customer');
  await page.keyboard.type('Alex');
  await page.keyboard.press('Tab');
  assert.equal(await id(page), 'fail');
  await page.keyboard.press('Enter');
  assert.equal(await id(page), 'product');
}
async function completeFixed(page) {
  await page.keyboard.press('n');
  await page.keyboard.press('Tab');
  assert.equal(await id(page), 'quantity');
  await page.keyboard.type('2');
  await page.keyboard.press('Tab');
  assert.equal(await id(page), 'customer');
  await page.keyboard.type('Alex');
  await page.keyboard.press('Tab');
  assert.equal(await id(page), 'place-order');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.practiceSnapshot().stage === 'comparison');
  assert.equal(await id(page), 'comparison-title');
}
async function run(name, fn) {
  try { await fn(); report.cases.push({ name, passed: true }); console.log(`PASS ${name}`); }
  catch (error) { report.cases.push({ name, passed: false, error: error.stack }); console.error(`FAIL ${name}\n${error.stack}`); process.exitCode = 1; }
}

for (const [size, viewport] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
  await run(`${size}: entire keyboard path, source comparison, pasted HTML and screenshots`, async () => {
    const page = await open(viewport);
    await page.keyboard.press('Tab');
    assert.equal(await id(page), 'start');
    assert.match(await page.locator('#start').textContent(), /broken version \(sound on\)/);
    assert.match(await page.locator('#privacy').textContent(), /Free to use. Nothing is sent. No account needed./);
    assert.equal(await page.locator('#intro').textContent().then(t => t.includes('25 seconds')), false);
    await noOverflow(page);
    await shot(page, `${size}-01-start`);
    if (size === 'mobile') await shot(page, `${size}-01-start-full`, true);
    await axeUI(page, `${size} start`);
    await page.keyboard.press('Enter');
    assert.equal(await id(page), 'quantity');
    assert.equal(await page.locator('#caption').textContent(), 'edit text, required');
    assert.equal(await page.locator('#challenge').evaluate(el => getComputedStyle(el).opacity), '0');
    assert.equal(await page.locator('#exercise').evaluate(el => el.classList.contains('control-focused')), true);
    assert.equal(await page.locator('#caption-frame').evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
    await page.keyboard.type('2');
    await page.keyboard.press('Tab');
    assert.equal(await id(page), 'customer');
    await noOverflow(page);
    await shot(page, `${size}-02-broken`);
    await axeUI(page, `${size} broken`, true);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await id(page), 'quantity');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Alex');
    await page.keyboard.press('Enter');
    assert.equal((await page.evaluate(() => window.practiceSnapshot())).stage, 'broken');
    await page.keyboard.press('Tab');
    assert.equal(await id(page), 'fail');
    await page.keyboard.press('Enter');
    assert.equal(await id(page), 'product');
    assert.match(await page.locator('#transition-note').textContent(), /not completed/);
    assert.match(await page.locator('#stage-hint').textContent(), /25 seconds/);
    await noOverflow(page);
    await shot(page, `${size}-03-fixed`);
    await axeUI(page, `${size} fixed`);
    await completeFixed(page);
    const snapshot = await page.evaluate(() => window.practiceSnapshot());
    assert.deepEqual(snapshot.records.map(r => r.outcome), ['failed', 'completed']);
    assert.equal(await page.locator('#challenge').evaluate(el => el.classList.contains('dark')), false);
    assert.equal(await page.locator('#diff tr').count(), 5);
    assert.equal(await page.locator('#broken-reading li').count(), 2);
    assert.equal(await page.locator('#fixed-reading li').count(), 4);
    for (const record of snapshot.records) assert.ok((await page.locator('#outcomes').textContent()).includes(record.elapsedSeconds.toFixed(1)));
    assert.equal(await page.locator('.step[aria-current="step"] strong').textContent(), 'See the difference');
    assert.equal(await page.locator('#analyze').isDisabled(), true);
    assert.match(await page.locator('#paste-help').textContent(), /Paste HTML/);
    await noOverflow(page);
    await shot(page, `${size}-04-results`);
    await shot(page, `${size}-04-results-full`, true);
    await axeUI(page, `${size} results`);
    await page.keyboard.press('Tab');
    assert.equal(await id(page), 'html-input');
    await page.keyboard.type('<button aria-label="Choose item"></button><label for="q">Quantity</label><input id="q"><button>Place order</button>');
    await page.keyboard.press('Tab');
    assert.equal(await id(page), 'analyze');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#reading-order li').count(), 3);
    assert.equal(await page.locator('#snippet-caption').textContent(), 'Choose item, button');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Choose item, button');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('#snippet-caption').textContent(), 'Quantity, edit text');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.locator('#snippet-caption').textContent(), 'Choose item, button');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('#snippet-caption').textContent(), 'Place order, button');
    await noOverflow(page);
    await shot(page, `${size}-05-snippet`, true);
    await axeUI(page, `${size} snippet`);
    // The source is unchanged: all displayed lines are derived from the same core diff.
    const actualDiff = await page.evaluate(async () => {
      const { changedLines } = await import('./core/diff.mjs');
      const [a, b] = await Promise.all(['broken', 'fixed'].map(async name => (await fetch(`./fixtures/${name}.html`)).text()));
      return changedLines(a, b);
    });
    for (const row of actualDiff) for (const side of ['before', 'after']) if (row[side]) assert.ok((await page.locator('#diff').textContent()).includes(row[side].text.trim()));
    report.sessions.push({ name: `${size} measured session (automation, not student data)`, records: snapshot.records });
    await page.close();
  });
}
await run('Sound off, speed, no voice fallback, Escape and restart work by keyboard', async () => {
  const page = await open();
  await enter(page, 'sound');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false');
  assert.match(await page.locator('#start').textContent(), /captions only/);
  await tabTo(page, 'rate');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('#rate').inputValue(), '1.25');
  await enter(page, 'start');
  assert.equal(await id(page), 'quantity');
  assert.equal(await page.locator('#speech-status').textContent(), 'Sound off. Captions only.');
  await page.keyboard.press('Escape');
  assert.equal(await id(page), 'start');
  assert.equal((await page.evaluate(() => window.practiceSnapshot())).stage, 'idle');
  assert.match(await page.locator('#intro-status').textContent(), /Exercise ended/);
  await page.keyboard.press('Enter');
  assert.equal(await id(page), 'quantity');
  await page.keyboard.press('Escape');
  await page.close();
});
await run('Wrong fixed order reports a helpful error and can be corrected', async () => {
  const page = await open();
  await toFixed(page);
  await page.keyboard.press('Tab');
  await page.keyboard.type('9');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Wrong');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  assert.equal((await page.evaluate(() => window.practiceSnapshot())).stage, 'fixed');
  assert.equal(await id(page), 'product');
  assert.match(await page.locator('#order-feedback').textContent(), /Choose Notebook, enter quantity 2/);
  assert.equal(await page.locator('#order-feedback').getAttribute('role'), 'alert');
  await page.keyboard.press('n');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('2');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('Alex');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  assert.equal((await page.evaluate(() => window.practiceSnapshot())).stage, 'comparison');
  await page.close();
});
await run('A stalled local form offers a retry and can be reloaded', async () => {
  const page = await browser.newPage();
  try {
    await page.clock.install();
    const brokenForm = '**/fixtures/broken.html';
    // Leave the first request pending until the user retries.
    let requests = 0;
    await page.route(brokenForm, route => {
      if (++requests > 1) return route.continue();
    });
    const requested = page.waitForRequest(brokenForm);
    await page.goto(origin, { waitUntil: 'commit' });
    await requested;
    assert.equal(await page.locator('#start').isDisabled(), true);
    await page.clock.runFor(10_001);
    await page.locator('#reload').waitFor({ timeout: 2000 });
    assert.equal(await page.locator('#start').isDisabled(), true);
    assert.match(await page.locator('#start-help').textContent(), /taking longer than expected/);
    await enter(page, 'reload');
    await page.locator('#start:enabled').waitFor();
    assert.equal(requests, 2);
    assert.equal(await id(page), 'start');
  } finally {
    await page.close();
  }
});
await run('A late valid form can still start the exercise', async () => {
  const page = await browser.newPage();
  try {
    await page.clock.install();
    let finishResponse;
    const responseReady = new Promise(resolve => { finishResponse = resolve; });
    await page.route('**/fixtures/fixed.html', async route => {
      await responseReady;
      await route.continue();
    });
    const requested = page.waitForRequest('**/fixtures/fixed.html');
    await page.goto(origin, { waitUntil: 'commit' });
    await requested;
    await page.clock.runFor(10_001);
    await page.locator('#reload').waitFor({ timeout: 2000 });
    await page.locator('#reload').focus();
    finishResponse();
    await page.locator('#start:enabled').waitFor();
    assert.equal(await page.locator('#reload').isVisible(), false);
    assert.equal(await id(page), 'start');
    await toFixed(page);
    await completeFixed(page);
  } finally {
    await page.close();
  }
});
await run('Timeout records a real failure; exiting cancels the active exercise', async () => {
  const page = await open(undefined, { mockClock: true });
  await enter(page, 'start');
  await page.clock.runFor(60_250);
  const snapshot = await page.evaluate(() => window.practiceSnapshot());
  assert.equal(snapshot.stage, 'fixed');
  assert.equal(snapshot.records[0].reason, 'time-limit');
  assert.ok(snapshot.records[0].elapsedSeconds >= 60);
  assert.match(await page.locator('#transition-note').textContent(), /Time is up/);
  await page.keyboard.press('Escape');
  await page.clock.runFor(65_000);
  assert.equal((await page.evaluate(() => window.practiceSnapshot())).stage, 'idle');
  await page.close();
});
await run('Paste empty, static, hostile, oversized and edited input has clear states and no requests', async () => {
  const page = await open();
  await toFixed(page); await completeFixed(page);
  const before = report.requests.length;
  await page.locator('#html-input').fill('<p>No controls here</p>');
  await page.locator('#analyze').click();
  assert.match(await page.locator('#analysis-status').textContent(), /No keyboard stops found. Add a native button or input/);
  assert.equal(await page.locator('#next').isDisabled(), true);
  assert.match(await page.locator('#navigation-help').textContent(), /Add a keyboard control/);
  await page.locator('#html-input').fill(await readFile('fixtures/snippets/unsafe.html', 'utf8'));
  await page.locator('#analyze').click();
  assert.equal(await page.locator('#reading-order li').count(), 2);
  assert.equal(await page.locator('#safe').count(), 0);
  assert.equal(await page.evaluate(() => window.PWNED), undefined);
  assert.equal(await page.locator('#warnings').isVisible(), true);
  await page.locator('#html-input').fill('x'.repeat(100001));
  await page.locator('#analyze').click();
  assert.match(await page.locator('#analysis-status').textContent(), /100,000 characters.*Shorten the snippet/);
  assert.equal(await page.locator('#snippet-results').isVisible(), false);
  await page.locator('#html-input').fill('');
  assert.equal(await page.locator('#analyze').isDisabled(), true);
  assert.equal(await page.locator('#analysis-status').textContent(), '');
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(report.requests.length - before, 0);
  await page.close();
});
await run('A local form with surrounding whitespace in a valid option can still start', async () => {
  const page = await browser.newPage();
  try {
    const fixed = await readFile('fixtures/fixed.html', 'utf8');
    await page.route('**/fixtures/fixed.html', route => route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: fixed.replace('value="notebook"', 'value="　notebook "'),
    }));
    await page.goto(origin);
    await page.waitForFunction(() =>
      !document.querySelector('#start').disabled || !document.querySelector('#reload').hidden);
    assert.equal(await page.locator('#start').isEnabled(), true, 'The order accepts the option after trimming its value');
    await toFixed(page);
    await completeFixed(page);
  } finally {
    await page.close();
  }
});
await run('A successful HTTP response with the wrong form keeps Start disabled', async () => {
  const page = await browser.newPage();
  try {
    await page.route('**/fixtures/fixed.html', route => route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<main><h1>Welcome</h1></main>',
    }));
    await page.goto(origin);
    await page.waitForFunction(() =>
      !document.querySelector('#start').disabled || !document.querySelector('#reload').hidden);
    assert.equal(await page.locator('#start').isDisabled(), true, 'The fixed form is missing');
    assert.equal(await page.locator('#reload').isVisible(), true);
    await page.unroute('**/fixtures/fixed.html');
    // Buttons submit by default. A valid replacement can omit type="submit".
    const fixed = await readFile('fixtures/fixed.html', 'utf8');
    await page.route('**/fixtures/fixed.html', route => route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: fixed.replace(' type="submit"', ''),
    }));
    await enter(page, 'reload');
    await page.locator('#start:enabled').waitFor();
    await toFixed(page);
    await completeFixed(page);
  } finally {
    await page.close();
  }
});
await run('Missing local form disables Start with an actionable reason; reload recovers', async () => {
  const page = await browser.newPage();
  await page.route('**/fixtures/broken.html', route => route.fulfill({ status: 404, body: 'Not found' }));
  await page.goto(origin);
  await page.waitForFunction(() => !document.querySelector('#reload').hidden);
  assert.equal(await page.locator('#start').isDisabled(), true);
  assert.match(await page.locator('#start-help').textContent(), /Start the local server, then reload/);
  await page.unroute('**/fixtures/broken.html');
  await enter(page, 'reload');
  await page.waitForFunction(() => !document.querySelector('#start').disabled);
  assert.equal(await id(page), 'start');
  await page.close();
});
await run('Reduced motion and narrow long captions preserve readable content', async () => {
  const page = await open({ width: 390, height: 844 }, { reducedMotion: 'reduce' });
  assert.equal(await page.locator('#start').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  await toFixed(page);
  await page.keyboard.press('n');
  await page.keyboard.press('Tab');
  await page.keyboard.type('2');
  await page.keyboard.press('Tab');
  await page.keyboard.type('AnUnexpectedlyLongUnbrokenCustomerName');
  await noOverflow(page);
  assert.match(await page.locator('#caption').textContent(), /AnUnexpectedlyLongUnbrokenCustomerName/);
  await page.keyboard.press('Escape');
  await page.close();
});
await run('All observed browser requests stay on the local server', async () => {
  assert.deepEqual(report.externalRequests, []);
  assert.deepEqual(report.pageErrors, []);
});
report.passed = report.cases.filter(c => c.passed).length;
report.failed = report.cases.filter(c => !c.passed).length;
report.total = report.cases.length;
report.requestCount = report.requests.length;
report.externalRequestCount = report.externalRequests.length;
await writeFile('results/ui.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ passed: report.passed, failed: report.failed, externalRequests: report.externalRequestCount, screenshots: report.screenshots.length }));
await browser.close();
await new Promise(resolve => server.close(resolve));
