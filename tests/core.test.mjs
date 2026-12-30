import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { analyze, tabOrder, describeElement } from '../core/announce.mjs';
import { parseSafeFragment } from '../core/sanitize.mjs';
import { PracticeFlow } from '../core/flow.mjs';
import { Speaker } from '../core/speech.mjs';
import { changedLines } from '../core/diff.mjs';

function documentFor(html) { return new JSDOM(html).window.document; }
test('positive tabindex, ties, hidden, disabled, negative and native order', () => {
  const doc = documentFor('<button id="z">Z</button><button id="p2" tabindex="2">2</button><button id="p1" tabindex="1">1</button><button id="p1b" tabindex="1">1b</button><button hidden>hidden</button><button disabled>disabled</button><button tabindex="-1">minus</button><button id="invalid" tabindex="bad">native</button>');
  assert.deepEqual(tabOrder(doc).map(el => el.id), ['p1', 'p1b', 'p2', 'z', 'invalid']);
});
test('fieldset disabled excludes descendants except first legend; radio groups use checked member', () => {
  const doc = documentFor('<fieldset disabled><legend><input id="legend"></legend><input id="disabled"></fieldset><input id="a" type="radio" name="g"><input id="b" type="radio" name="g" checked><input id="c" type="radio" name="h"><input id="d" type="radio" name="h">');
  assert.deepEqual(tabOrder(doc).map(el => el.id), ['legend', 'b', 'c']);
});
test('disabled fieldsets leave links and custom Tab stops enabled', () => {
  const { root } = parseSafeFragment(`
    <fieldset id="fieldset" disabled tabindex="0">
      <legend><button id="legend">Legend action</button></legend>
      <button id="save">Save</button>
      <a id="help" href="#help">Help</a>
      <div id="preview" role="button" tabindex="0">Preview</div>
    </fieldset>
  `, documentFor(''));
  const { sequence, elements } = analyze(root);
  assert.deepEqual(sequence.map(({ id }) => id), ['fieldset', 'legend', 'help', 'preview']);
  assert.equal(elements.find(({ id }) => id === 'fieldset').states.disabled, true);
  assert.equal(elements.find(({ id }) => id === 'save').states.disabled, true);
  assert.equal(elements.find(({ id }) => id === 'help').states.disabled, undefined);
  assert.equal(elements.find(({ id }) => id === 'preview').states.disabled, undefined);
});
test('options in a disabled fieldset are excluded from the Tab order', () => {
  const { root } = parseSafeFragment(`
    <fieldset disabled>
      <legend>
        <select aria-label="Available">
          <option id="available" role="option">Available</option>
        </select>
      </legend>
      <select aria-label="Unavailable">
        <optgroup id="group" role="group" label="Unavailable">
          <option id="option" role="option" tabindex="0">Unavailable</option>
        </optgroup>
      </select>
    </fieldset>
  `, documentFor(''));
  const { sequence, elements } = analyze(root, { fromMarkup: true });
  assert.deepEqual(sequence.map(({ name }) => name), ['Available']);
  assert.equal(elements.find(({ id }) => id === 'available').states.disabled, undefined);
  assert.equal(elements.find(({ id }) => id === 'group').states.disabled, true);
  assert.equal(elements.find(({ id }) => id === 'option').states.disabled, true);
});
test('a select in an inner legend still inherits disabledness from the outer fieldset', () => {
  const { root } = parseSafeFragment(`
    <fieldset disabled>
      <fieldset disabled><legend>
        <label>Unavailable product <select id="blocked"><option>Notebook</option></select></label>
      </legend></fieldset>
    </fieldset>
    <button id="after">Continue</button>
  `, documentFor(''));
  const { sequence, elements } = analyze(root, { fromMarkup: true });
  assert.deepEqual(sequence.map(({ id }) => id), ['after']);
  assert.equal(elements.find(({ id }) => id === 'blocked').states.disabled, true);
});
test('aria-hidden is still a physical tab stop, whereas inert is not', () => {
  const doc = documentFor('<button id="a" aria-hidden="true">Hidden from AT</button><div inert><button id="b">Inert</button></div>');
  assert.deepEqual(tabOrder(doc).map(el => el.id), ['a']);
});
test('custom control requires both focus and behavior; static content is separate', () => {
  const report = analyze(documentFor('<h1>Heading</h1><img alt="Photo"><div id="custom" role="button">Action</div><button id="blank"></button>'));
  assert.deepEqual(report.sequence.map(el => el.id), ['blank']);
  assert.deepEqual(report.unreachable.map(el => el.id), ['custom']);
  assert.deepEqual(report.unnamed.map(el => el.id), ['blank']);
  assert.equal(report.elements.filter(el => !el.tabbable).length, 3);
});
test('only editing hosts and explicitly tabbable nested editors are Tab stops', () => {
  const { root } = parseSafeFragment(`
    <div id="editor" contenteditable="TRUE" aria-label="Editor">
      <div id="nested" contenteditable="true">Nested</div>
      <div id="tabbable" contenteditable="true" tabindex="0" aria-label="Tabbable editor"></div>
      <p id="inherited" tabindex="0" aria-label="Inherited editor"></p>
      <p id="invalid-inherited" contenteditable="yes" tabindex="0" aria-label="Inherited after invalid value"></p>
      <div contenteditable="false">
        <div id="island" contenteditable="" aria-label="Separate editor"></div>
      </div>
    </div>
    <div id="locked" contenteditable="FALSE">Locked</div>
    <div id="invalid" contenteditable="yes">Invalid</div>
    <div id="plain" contenteditable="plaintext-only" aria-label="Plain text editor"></div>
  `, documentFor(''));
  const { sequence, unnamed, unreachable } = analyze(root);
  assert.deepEqual(sequence.map(({ id, role }) => [id, role]), [
    ['editor', 'textbox'], ['tabbable', 'textbox'], ['inherited', 'textbox'],
    ['invalid-inherited', 'textbox'], ['island', 'textbox'], ['plain', 'textbox']
  ]);
  assert.deepEqual(unnamed, []);
  assert.deepEqual(unreachable, []);
});
test('state output protects password values and reports mixed and disabled state', () => {
  const doc = documentFor('<input id="p" type="password" aria-label="Password" value="private"><div id="c" role="checkbox" aria-label="All" aria-checked="mixed" aria-disabled="true"></div>');
  assert.equal(describeElement(doc.getElementById('p')).states.value, 'protected');
  assert.ok(!JSON.stringify(analyze(doc)).includes('private'));
  assert.equal(describeElement(doc.getElementById('c')).utterance, 'All, checkbox, disabled, partially checked');
});
test('sanitizer drops executable content, URLs and handlers, preserves names', () => {
  const doc = documentFor('');
  const { root, warnings } = parseSafeFragment('<script>globalThis.PWNED=1</script><iframe src="https://example.invalid"></iframe><img src="https://example.invalid" alt="Picture"><label for="x">Name</label><input id="x" onfocus="alert(1)"><a href="javascript:alert(1)">Go</a><div style="background:url(https://example.invalid);display:none"><button>Hidden</button></div>', doc);
  assert.equal(root.querySelectorAll('script, iframe, [src], [onfocus], [style]').length, 0);
  assert.equal(root.querySelector('a').getAttribute('href'), '#local-analysis');
  assert.deepEqual(analyze(root).sequence.map(item => item.name), ['Name', 'Go']);
  assert.ok(warnings.length >= 5);
  assert.equal(doc.defaultView.PWNED, undefined);
});
test('same-name radios associated with different forms keep both Tab stops', () => {
  const { root } = parseSafeFragment(`
    <form id="shipping"></form>
    <form id="billing"></form>
    <input type="radio" id="delivery" name="method" form="shipping" checked aria-label="Delivery">
    <input type="radio" id="invoice" name="method" form="billing" checked aria-label="Invoice">
    <input type="radio" id="pickup" name="method" form="shipping" aria-label="Pickup">
  `, documentFor(''));
  const { sequence } = analyze(root);
  assert.deepEqual(sequence.map(({ id }) => id), ['delivery', 'invoice']);
});
test('radio selection from markup follows form owners across container boundaries', () => {
  const { root } = parseSafeFragment(`
    <form id="billing"></form>
    <form id="shipping">
      <input type="radio" id="delivery" name="method" checked aria-label="Delivery">
      <input type="radio" id="invoice" name="method" form="billing" checked aria-label="Invoice">
    </form>
    <input type="radio" id="receipt" name="method" form="billing" checked aria-label="Receipt">
  `, documentFor(''));
  const { sequence, elements } = analyze(root, { fromMarkup: true });
  assert.deepEqual(sequence.map(({ id }) => id), ['delivery', 'receipt']);
  assert.deepEqual(elements.filter(({ role }) => role === 'radio').map(({ id, states }) => [id, states.checked]), [
    ['delivery', true], ['invoice', false], ['receipt', true]
  ]);
});
test('sanitizer rejects oversized or very deep inputs', () => {
  const doc = documentFor('');
  assert.throws(() => parseSafeFragment('x'.repeat(100001), doc), /100,000/);
  assert.throws(() => parseSafeFragment('<div>'.repeat(82) + 'x' + '</div>'.repeat(82), doc), /complex/);
});
test('flow measures stage-specific time and keydowns, validates transitions and resets', () => {
  let now = 100;
  const flow = new PracticeFlow({ now: () => now, brokenLimitSeconds: 10 });
  assert.throws(() => flow.complete(), /No active/);
  flow.start(); flow.keydown(); flow.keydown(); now = 2600;
  flow.failBroken(); flow.keydown(); now = 5100; flow.complete();
  assert.deepEqual(flow.snapshot().records, [{ stage: 'broken', elapsedSeconds: 2.5, keyPresses: 2, outcome: 'failed', reason: 'user-could-not-complete' }, { stage: 'fixed', elapsedSeconds: 2.5, keyPresses: 1, outcome: 'completed', reason: 'valid-order' }]);
  assert.equal(flow.stage, 'comparison');
  flow.start(); assert.deepEqual(flow.records, []);
});
test('flow timeout produces explicit failure and starts fixed clock', () => {
  let now = 0;
  const flow = new PracticeFlow({ now: () => now, brokenLimitSeconds: 1 });
  flow.start(); now = 999; assert.equal(flow.tick(), false);
  now = 1000; assert.equal(flow.tick(), true);
  assert.equal(flow.records[0].reason, 'time-limit');
  assert.equal(flow.records[0].elapsedSeconds, 1);
  assert.equal(flow.elapsedSeconds(), 0);
});
function speechHarness(overrides = {}) {
  const caption = { textContent: '' }, status = { textContent: '' }, spoken = [];
  const synth = { cancel() {}, getVoices() { return [{ lang: 'en-US', localService: true }]; }, speak(utterance) { spoken.push(utterance); } };
  const speaker = new Speaker({ caption, status, synth, Utterance: class { constructor(text) { this.text = text; } }, ...overrides });
  return { speaker, caption, status, spoken };
}
test('speech captions before activation, then speaks the identical text at chosen rate', () => {
  const { speaker, caption, status, spoken } = speechHarness();
  speaker.say('Quantity, edit text'); assert.equal(caption.textContent, 'Quantity, edit text'); assert.equal(spoken.length, 0);
  speaker.activate(); speaker.setRate(1.5); speaker.say('Place order, button');
  assert.equal(spoken[0].text, caption.textContent); assert.equal(spoken[0].rate, 1.5);
  spoken[0].onstart(); assert.match(status.textContent, /Speech started/); speaker.stop();
});
test('speed changes restart current audio without duplicating its caption', () => {
  const { speaker, caption, spoken, status } = speechHarness();
  speaker.activate();
  speaker.say('Quantity, edit text');
  spoken[0].onstart();
  speaker.setRate(1.5);
  assert.deepEqual(spoken.map(({ text, rate }) => [text, rate]), [
    ['Quantity, edit text', 1], ['Quantity, edit text', 1.5]
  ]);
  assert.equal(caption.textContent, 'Quantity, edit text');
  assert.deepEqual(speaker.history, ['Quantity, edit text']);
  spoken[0].onend();
  assert.match(status.textContent, /Speech requested/);
  spoken[1].onend();
  speaker.setRate(2);
  assert.equal(spoken.length, 2);
  speaker.say('Place order, button');
  assert.equal(spoken[2].rate, 2);
  speaker.stop();
});
test('speech missing API, zero voices, thrown errors and onerror keep captions', () => {
  for (const synth of [null, { cancel() {}, getVoices: () => [] }, { cancel() {}, getVoices() { throw new Error('blocked'); } }]) {
    const { speaker, caption, status } = speechHarness({ synth });
    speaker.activate(); speaker.say('Still readable'); assert.equal(caption.textContent, 'Still readable'); assert.match(status.textContent, /Captions only/);
  }
  const { speaker, caption, spoken, status } = speechHarness(); speaker.activate(); speaker.say('Error readable'); spoken[0].onerror();
  assert.equal(caption.textContent, 'Error readable'); assert.match(status.textContent, /speech failed/); speaker.stop();
});
test('speech watchdog and stale callback do not overwrite the latest caption or status', () => {
  let callback;
  const { speaker, caption, status, spoken } = speechHarness({ setTimer: fn => { callback = fn; return 1; }, clearTimer() {} });
  speaker.activate(); speaker.say('Old'); speaker.say('New');
  callback(); assert.match(status.textContent, /did not start/);
  spoken[0].onstart(); assert.match(status.textContent, /did not start/); assert.equal(caption.textContent, 'New');
});
test('speech refuses remote or unclassified voices to keep text local', () => {
  let calls = 0;
  const { speaker, status } = speechHarness({ synth: { cancel() {}, getVoices: () => [{ lang: 'en-US', localService: false }, { lang: 'en-US' }], speak() { calls++; } } });
  speaker.activate(); speaker.say('Local text');
  assert.equal(calls, 0); assert.match(status.textContent, /no local voice/);
});
test('diff includes actual changed source lines with original line numbers', () => {
  assert.deepEqual(changedLines('same\nold\nend\n', 'same\nlabel\nnew\nend\n'), [
    { before: { line: 2, text: 'old' }, after: { line: 2, text: 'label' } },
    { before: null, after: { line: 3, text: 'new' } }
  ]);
});
