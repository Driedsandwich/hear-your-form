import { analyze, describeElement, tabOrder } from './core/announce.js';
import { parseSafeFragment } from './core/sanitize.js';
import { Speaker } from './core/speech.js';
import { PracticeFlow } from './core/flow.js';
import { changedLines } from './core/diff.js';

const $ = selector => document.querySelector(selector);
document.title = `${$('#product-name').textContent} — hear the difference`;
const challenge = $('#challenge');
let flow = new PracticeFlow();
const speaker = new Speaker({ caption: $('#caption'), status: $('#speech-status') });
let fragments, analysis = null, readIndex = 0, soundOn = true, lastControl = null;
let reports, formLoad;
const orderValues = [['product', 'notebook'], ['quantity', '2'], ['customer', 'Alex']];

function speak(text, { snippet = false } = {}) {
  speaker.active = soundOn;
  $('#previous').textContent = $('#caption').textContent;
  speaker.say(text);
  if (!soundOn) $('#speech-status').textContent = 'Sound off. Captions only.';
  if (snippet) $('#snippet-caption').textContent = text;
  if (['broken', 'fixed'].includes(flow.stage)) {
    const li = document.createElement('li');
    li.textContent = text;
    $('#transcript').append(li);
  }
}
function progress(index) {
  document.querySelectorAll('.step').forEach((step, i) => {
    step.classList.toggle('current', i === index);
    step.classList.toggle('done', i < index);
    if (i === index) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
    step.querySelector('.step-number').textContent = i < index ? '✓' : String(i + 1);
    step.querySelector('.step-state').textContent = i === index ? 'Current' : i < index ? 'Done' : `After step ${i}`;
  });
}
function resetCaptionLog() {
  $('#transcript').replaceChildren();
  $('#previous').textContent = 'Your first control is next.';
  $('#caption').textContent = 'Your first control is next.';
}
function start() {
  if (!fragments) return;
  flow.start();
  resetCaptionLog();
  $('#intro-status').textContent = '';
  renderStage();
}
function exit() {
  speaker.stop();
  flow = new PracticeFlow();
  challenge.replaceChildren();
  challenge.hidden = true;
  $('#exercise').hidden = true;
  $('#comparison').hidden = true;
  $('#intro').hidden = false;
  $('#intro-status').textContent = 'Exercise ended. Start again when you’re ready.';
  progress(0);
  $('#start').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function renderStage() {
  const stage = flow.stage;
  $('#intro').hidden = true;
  $('#exercise').hidden = stage === 'comparison';
  $('#comparison').hidden = stage !== 'comparison';
  $('#fail').hidden = stage !== 'broken';
  challenge.classList.toggle('dark', ['broken', 'fixed'].includes(stage));
  progress(stage === 'broken' ? 0 : stage === 'fixed' ? 1 : 2);
  if (stage === 'comparison') {
    challenge.hidden = true;
    renderComparison();
    $('#comparison-title').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
    speak('Order complete. Compare the changed HTML and the two reading orders.');
    return;
  }
  const fixed = stage === 'fixed';
  $('#exercise-title').textContent = fixed ? 'Fixed version' : 'Broken version';
  $('#stage').textContent = fixed ? 'Step 2 of 3' : 'Step 1 of 3';
  $('#stage-hint').textContent = fixed
    ? 'Aim for about 25 seconds. Take the time you need.'
    : 'If you get stuck, choose “I can’t finish”. This attempt ends after 60 seconds.';
  $('#transition-note').hidden = !fixed;
  if (fixed) {
    const record = flow.records[0];
    $('#transition-note').textContent = record.outcome === 'failed'
      ? `${record.reason === 'time-limit' ? 'Time is up.' : 'Broken version: not completed.'} Product and Place order were outside the Tab order. Try the named controls now.`
      : 'Broken version completed. Now try the named controls.';
    resetCaptionLog();
  }
  challenge.hidden = false;
  // Only the trusted, unchanged bundled fixtures enter the live document.
  challenge.innerHTML = fragments[stage];
  challenge.dataset.variant = stage;
  $('#order-feedback').textContent = '';
  $('#order-form').addEventListener('submit', event => {
    event.preventDefault();
    if (flow.stage === 'fixed') submitOrder();
  });
  if (!fixed) $('#place-order').addEventListener('click', submitOrder);
  lastControl = tabOrder(challenge)[0];
  lastControl?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function submitOrder() {
  if (!['broken', 'fixed'].includes(flow.stage)) return;
  const wrong = orderValues.find(([id, value]) => $(`#${id}`).value.trim() !== value);
  if (wrong) {
    const message = 'Order not complete. Choose Notebook, enter quantity 2 and customer name Alex, then place the order.';
    $(`#${wrong[0]}`).focus({ preventScroll: true });
    $('#order-feedback').textContent = message;
    speak(message);
    return;
  }
  flow.complete();
  renderStage();
}
function appendText(parent, tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}
function renderComparison() {
  $('#outcomes').replaceChildren();
  for (const record of flow.snapshot().records) {
    const article = appendText($('#outcomes'), 'div', '', 'outcome');
    appendText(article, 'h3', `${record.outcome === 'completed' ? '✓' : '×'} ${record.stage === 'broken' ? 'Broken' : 'Fixed'}: ${record.outcome === 'completed' ? 'completed' : 'not completed'}`);
    appendText(article, 'p', `${record.elapsedSeconds.toFixed(1)} seconds / ${record.keyPresses} key presses`);
  }
  $('#diff').replaceChildren();
  for (const pair of changedLines(fragments.broken, fragments.fixed)) {
    const row = document.createElement('tr');
    for (const side of ['before', 'after']) {
      const cell = document.createElement('td');
      const code = document.createElement('code');
      if (pair[side]) {
        appendText(code, 'span', String(pair[side].line).padStart(2, '0'), 'line-number');
        code.append(document.createTextNode(pair[side].text.trim()));
      } else code.textContent = 'No matching line';
      cell.append(code);
      row.append(cell);
    }
    $('#diff').append(row);
  }
  for (const stage of ['broken', 'fixed']) {
    const list = $(`#${stage}-reading`);
    list.replaceChildren();
    for (const stop of reports[stage].sequence) appendText(list, 'li', stop.utterance);
  }
  $('#unreachable-note').textContent = `${reports.broken.unreachable.length} controls missing from Tab: Product and Place order.`;
  clearSnippet();
  $('#html-input').value = '';
  updatePasteHelp();
}

$('#start').addEventListener('click', start);
$('#restart').addEventListener('click', start);
$('#exit').addEventListener('click', exit);
$('#fail').addEventListener('click', () => { flow.failBroken(); renderStage(); });
$('#return').addEventListener('click', () => lastControl?.focus({ preventScroll: true }));
$('#repeat').addEventListener('click', () => speak($('#caption').textContent));
$('#rate').addEventListener('change', event => speaker.setRate(event.target.value));
$('#sound').addEventListener('click', () => {
  soundOn = !soundOn;
  speaker.stop();
  speaker.active = soundOn;
  $('#sound').setAttribute('aria-pressed', String(soundOn));
  $('#sound').textContent = soundOn ? 'Sound on' : 'Sound off';
  $('#start').firstChild.textContent = `Start the broken version (${soundOn ? 'sound on' : 'captions only'}) `;
  $('#speech-status').textContent = soundOn ? 'Sound on. Only local voices are used.' : 'Sound off. Captions only.';
});
// Preserve the core's real key counts, including the action that ends a stage.
document.addEventListener('keydown', event => {
  flow.keydown();
  if (event.key === 'Escape' && ['broken', 'fixed'].includes(flow.stage)) {
    event.preventDefault(); exit();
  }
}, true);
challenge.addEventListener('focusin', event => {
  lastControl = event.target;
  speak(describeElement(event.target).utterance);
});
challenge.addEventListener('change', event => speak(describeElement(event.target).utterance));
challenge.addEventListener('input', event => speak(describeElement(event.target).utterance));
function reflectFocus() {
  const inside = challenge.contains(document.activeElement);
  $('#exercise').classList.toggle('control-focused', inside);
  $('#focus-note').textContent = inside ? 'Keyboard focus is in the order form.' : 'Keyboard focus is on the exercise controls below.';
}
document.addEventListener('focusin', reflectFocus);
setInterval(() => { if (flow.tick()) renderStage(); }, 250);

function clearSnippet() {
  speaker.stop();
  analysis = null;
  readIndex = 0;
  $('#snippet-results').hidden = true;
  $('#reading-order').replaceChildren();
  $('#analysis-output').textContent = '';
  $('#analysis-status').textContent = '';
  $('#snippet-caption').textContent = '';
  $('#next').disabled = true;
  $('#previous-stop').disabled = true;
}
function updatePasteHelp() {
  const empty = !$('#html-input').value.trim();
  $('#analyze').disabled = empty;
  $('#paste-help').textContent = empty ? 'Paste HTML to enable this button.' : 'Read the controls in their Tab order.';
}
$('#html-input').addEventListener('input', () => {
  clearSnippet();
  updatePasteHelp();
});
function readStop(index) {
  if (!analysis?.sequence.length) return;
  readIndex = index;
  speak(analysis.sequence[index].utterance, { snippet: true });
  $('#reading-order').querySelectorAll('button').forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  // Wrap in both directions so keyboard focus is never disabled beneath the user.
  $('#navigation-help').textContent = `Control ${index + 1} of ${analysis.sequence.length}. Navigation wraps at each end.`;
}
$('#analyze').addEventListener('click', () => {
  clearSnippet();
  try {
    const { root, warnings } = parseSafeFragment($('#html-input').value, document);
    analysis = { ...analyze(root, { fromMarkup: true }), warnings };
    $('#analysis-output').textContent = JSON.stringify(analysis, null, 2);
    $('#analysis-status').textContent = analysis.sequence.length
      ? `${analysis.sequence.length} keyboard ${analysis.sequence.length === 1 ? 'stop' : 'stops'} found. ${analysis.unnamed.length} unnamed ${analysis.unnamed.length === 1 ? 'control' : 'controls'}. ${analysis.unreachable.length} controls outside the Tab order.`
      : 'No keyboard stops found. Add a native button or input, then try again.';
    $('#snippet-results').hidden = false;
    $('#next').disabled = !analysis.sequence.length;
    $('#previous-stop').disabled = !analysis.sequence.length;
    $('#navigation-help').textContent = analysis.sequence.length ? '' : 'Add a keyboard control and analyze again to enable navigation.';
    for (const [index, stop] of analysis.sequence.entries()) {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = stop.utterance;
      button.addEventListener('focus', () => readStop(index));
      button.addEventListener('click', () => readStop(index));
      li.append(button);
      $('#reading-order').append(li);
    }
    $('#warning-list').replaceChildren();
    const notes = [...warnings, ...analysis.unnamed.map(item => `Unnamed ${item.role}: ${item.suggestion}`), ...analysis.unreachable.map(item => `Outside Tab order: ${item.role}. ${item.suggestion}`)];
    for (const warning of notes) appendText($('#warning-list'), 'li', warning);
    $('#warnings').hidden = !notes.length;
    if (analysis.sequence.length) readStop(0);
    else speak($('#analysis-status').textContent, { snippet: true });
  } catch (error) {
    clearSnippet();
    $('#analysis-status').textContent = `${error.message} Shorten the snippet, then try again.`;
    $('#analysis-output').textContent = error.message;
    speak($('#analysis-status').textContent, { snippet: true });
  }
});
$('#next').addEventListener('click', () => {
  if (analysis?.sequence.length) readStop((readIndex + 1) % analysis.sequence.length);
});
$('#previous-stop').addEventListener('click', () => {
  if (analysis?.sequence.length) readStop((readIndex - 1 + analysis.sequence.length) % analysis.sequence.length);
});
function reportForForm(name, source) {
  const { root } = parseSafeFragment(source, document);
  const form = root.querySelector('#order-form');
  const order = root.querySelector('#place-order');
  const missingControls = () => new Error(`Missing controls in the ${name} form.`);
  if (form?.tagName !== 'FORM' || !order) throw missingControls();
  for (const [id, value] of orderValues) {
    const control = root.querySelector(`#${id}`);
    if (!control?.matches(id === 'product' ? 'select' : 'input, select, textarea')) throw missingControls();
    if (control.tagName === 'SELECT') {
      if (![...control.options].some(option => option.value.trim() === value)) throw missingControls();
      continue;
    }
    const copy = control.cloneNode(true);
    copy.value = value;
    if (copy.value !== value) throw missingControls();
  }
  const report = analyze(root, { fromMarkup: true });
  if (name === 'fixed') {
    const requiredIds = [...orderValues.map(([id]) => id), order.id];
    const stops = report.sequence.map(stop => stop.id);
    if (order.form !== form || !['submit', 'image'].includes(order.type) ||
        !requiredIds.every(id => stops.includes(id))) throw missingControls();
  }
  return report;
}
async function loadForms() {
  formLoad?.abort();
  const controller = new AbortController();
  formLoad = controller;
  const startButton = $('#start');
  const reloadButton = $('#reload');
  const help = $('#start-help');
  const status = $('#intro-status');
  const retryHadFocus = document.activeElement === reloadButton;
  const restoreFocus = target => {
    if (document.activeElement === reloadButton || (retryHadFocus && document.activeElement === document.body)) {
      target.focus();
    }
  };
  startButton.disabled = true;
  reloadButton.hidden = true;
  help.textContent = 'Loading the two local forms…';
  status.textContent = '';
  const timeout = setTimeout(() => {
    help.textContent = 'The local forms are taking longer than expected. Reload the local forms to try again.';
    status.textContent = 'Still loading the local forms.';
    reloadButton.hidden = false;
    restoreFocus(reloadButton);
  }, 10_000);
  try {
    const sources = await Promise.all(['broken', 'fixed'].map(async name => {
      const response = await fetch(new URL(`./fixtures/${name}.html`, import.meta.url), { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    }));
    if (controller.signal.aborted) return;
    const loaded = { broken: sources[0], fixed: sources[1] };
    const loadedReports = Object.fromEntries(Object.entries(loaded).map(([name, source]) => [name, reportForForm(name, source)]));
    fragments = loaded;
    reports = loadedReports;
    startButton.disabled = false;
    help.textContent = 'No local voice? The exercise still works. Captions show every line. You can change sound and speed below before starting.';
    status.textContent = '';
    restoreFocus(startButton);
    reloadButton.hidden = true;
  } catch {
    if (controller.signal.aborted) return;
    controller.abort();
    help.textContent = 'The local forms did not load. Start the local server, then reload the forms to enable Start.';
    status.textContent = 'The exercise is not ready. Reload the local forms to try again.';
    reloadButton.hidden = false;
    restoreFocus(reloadButton);
  } finally {
    clearTimeout(timeout);
  }
}
$('#reload').addEventListener('click', loadForms);
await loadForms();
// Read-only inspection; no storage, input injection, or external I/O.
Object.defineProperty(window, 'practiceSnapshot', { value: () => ({ ...flow.snapshot(), captions: [...speaker.history] }) });
