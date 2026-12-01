import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { chromiumExecutable } from './chromium.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
assert.equal(await readFile(new URL('../.nojekyll', import.meta.url), 'utf8'), '');
const command = ['python3', '-u', '-m', 'http.server', '0', '--bind', '127.0.0.1'];
const server = spawn(command[0], command.slice(1), {
  cwd: dirname(root),
  stdio: ['ignore', 'pipe', 'inherit']
});

async function verify(browser, url, keyboardOnly) {
  const context = await browser.newContext();
  const requests = new Map();
  const consoleErrors = [];
  const pageErrors = [];
  context.on('request', request => requests.set(request, { method: request.method(), url: request.url() }));
  context.on('response', response => { requests.get(response.request()).status = response.status(); });
  context.on('requestfailed', request => { requests.get(request).failure = request.failure().errorText; });
  const page = await context.newPage();
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', error => pageErrors.push(error.message));
  const focus = () => page.evaluate(() => document.activeElement.id);
  const stepStates = () => page.locator('.step-state').allTextContents();
  const assertTranscript = async (from = 0) => {
    const { captions } = await page.evaluate(() => window.practiceSnapshot());
    assert.deepEqual(await page.locator('#transcript li').allTextContents(), captions.slice(from));
    return captions.length;
  };
  const key = value => page.keyboard.press(value);
  const paint = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const elapsed = start => Math.round(performance.now() - start);

  try {
    const navigationStart = performance.now();
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('#start:enabled').waitFor();
    const readyMs = elapsed(navigationStart);
    assert.equal(await page.title(), `${await page.locator('#product-name').textContent()} — hear the difference`);
    assert.match(await page.locator('#start-help').textContent(), /No local voice\? The exercise still works. Captions show every line/);
    assert.match(await page.locator('#settings-help').textContent(), /before Start.*immediately/);
    assert.deepEqual(await stepStates(), ['Current', 'After step 1', 'After step 2']);

    const start = performance.now();
    if (keyboardOnly) {
      await key('Tab');
      assert.equal(await focus(), 'start');
      await key('Enter');
    } else {
      await page.locator('#start').click();
    }
    assert.equal(await focus(), 'quantity');
    const firstCaption = await page.locator('#caption').textContent();
    assert.equal(firstCaption, 'edit text, required');
    await paint();
    const firstCaptionFromNavigationMs = elapsed(navigationStart);
    const firstCaptionFromStartMs = elapsed(start);
    const localVoices = await page.evaluate(() =>
      window.speechSynthesis?.getVoices().filter(voice => voice.localService).length ?? 0);
    const speechStatus = await page.locator('#speech-status').textContent();
    if (!localVoices) assert.match(speechStatus, /Captions only/);

    await page.keyboard.type('2');
    await key('Tab');
    assert.equal(await focus(), 'customer');
    await page.keyboard.type('Alex');
    await key('Enter');
    assert.equal(await page.evaluate(() => window.practiceSnapshot().stage), 'broken');
    await key('Tab');
    assert.equal(await focus(), 'fail');
    const brokenCaptions = await assertTranscript();
    if (keyboardOnly) await key('Enter');
    else await page.locator('#fail').click();

    assert.equal(await focus(), 'product');
    assert.deepEqual(await stepStates(), ['Done', 'Current', 'After step 2']);
    await key('n');
    assert.equal(await page.locator('#product').inputValue(), 'notebook');
    await key('Tab');
    assert.equal(await focus(), 'quantity');
    await page.keyboard.type('2');
    await key('Tab');
    assert.equal(await focus(), 'customer');
    await page.keyboard.type('Alex');
    await key('Tab');
    assert.equal(await focus(), 'place-order');
    const allFormCaptions = await assertTranscript(brokenCaptions);
    await key('Enter');

    await page.locator('#comparison').waitFor();
    assert.equal(await focus(), 'comparison-title');
    assert.deepEqual(await stepStates(), ['Done', 'Done', 'Current']);
    assert.equal(await page.locator('#diff tr').count(), 5);
    const { records } = await page.evaluate(() => window.practiceSnapshot());
    assert.deepEqual(records.map(record => record.reason), ['user-could-not-complete', 'valid-order']);
    await page.evaluate(() => document.fonts.ready);
    await paint();
    const comparisonFromNavigationMs = elapsed(navigationStart);
    const observed = [...requests.values()];
    const result = {
      mode: keyboardOnly ? 'keyboard only' : 'click Start and try the fixed version; use keys for both forms',
      readyMs, firstCaption, firstCaptionFromNavigationMs, firstCaptionFromStartMs, comparisonFromNavigationMs,
      localVoices, speechStatus, brokenCaptions, fixedCaptions: allFormCaptions - brokenCaptions,
      records, requests: observed, consoleErrors, pageErrors
    };
    console.log(JSON.stringify(result, null, 2));
    assert.ok(observed.length > 0);
    for (const request of observed) {
      assert.ok(request.url.startsWith(url), request.url);
      assert.ok(!new URL(request.url).pathname.includes('/node_modules/'), request.url);
      assert.equal(request.method, 'GET', request.url);
      assert.equal(request.status, 200, request.url);
      assert.equal(request.failure, undefined, request.url);
    }
    assert.deepEqual(consoleErrors, []);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
}

let browser;
try {
  await once(server, 'spawn');
  const [startup] = await once(server.stdout, 'data', { signal: AbortSignal.timeout(10_000) });
  const port = /port (\d+)/.exec(String(startup))?.[1];
  assert.ok(port, String(startup));
  const url = `http://127.0.0.1:${port}/${encodeURIComponent(basename(root))}/`;
  browser = await chromium.launch({ headless: true, executablePath: await chromiumExecutable() });
  console.log(JSON.stringify({ browser: browser.version(), command: command.join(' '), url }));
  await verify(browser, url, false);
  await verify(browser, url, true);
  console.log('PASS 2/2 static sub-path flows');
} finally {
  await browser?.close();
  if (server.pid && server.exitCode === null && server.signalCode === null) {
    const closed = once(server, 'exit');
    server.kill();
    await closed;
  }
}
