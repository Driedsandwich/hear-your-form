import { analyze, describeElement, tabOrder } from './core/announce.mjs';
import { parseSafeFragment } from './core/sanitize.mjs';
import { Speaker } from './core/speech.mjs';
import { PracticeFlow } from './core/flow.mjs';
import { changedLines } from './core/diff.mjs';

const $ = selector => document.querySelector(selector);
const challenge = $('#challenge');
const flow = new PracticeFlow();
const speaker = new Speaker({ caption: $('#caption'), status: $('#speech-status') });
let fragments, analysis = null, readIndex = 0;

function renderStage() {
  const stage = flow.stage;
  $('#stage').textContent = `Stage: ${stage}`;
  $('#fail').hidden = stage !== 'broken';
  $('#comparison').hidden = stage !== 'comparison';
  challenge.classList.toggle('dark', ['broken', 'fixed'].includes(stage));
  if (stage === 'comparison') {
    $('#start').disabled = false;
    $('#start').textContent = 'Restart keyboard practice';
    $('#diff').replaceChildren();
    for (const pair of changedLines(fragments.broken, fragments.fixed)) {
      const row = document.createElement('tr');
      for (const side of ['before', 'after']) {
        const cell = document.createElement('td');
        const code = document.createElement('code');
        code.textContent = pair[side] ? `${pair[side].line}: ${pair[side].text}` : '—';
        cell.append(code); row.append(cell);
      }
      $('#diff').append(row);
    }
    $('#measurements').textContent = JSON.stringify(flow.snapshot(), null, 2);
    $('#comparison-title').tabIndex = -1;
    $('#comparison-title').focus();
    speaker.say('Order complete. The form is now visible. Compare the HTML lines and your local measurements.');
    return;
  }
  challenge.hidden = false;
  // Only bundled, authored fixtures enter the live document. Pasted HTML never does.
  challenge.innerHTML = fragments[stage];
  $('#order-feedback').textContent = '';
  const form = $('#order-form');
  form.addEventListener('submit', event => { event.preventDefault(); if (flow.stage === 'fixed') submitOrder(); });
  if (stage === 'broken') $('#place-order').addEventListener('click', submitOrder);
  challenge.setAttribute('data-variant', stage);
  const first = tabOrder(challenge)[0];
  first?.focus();
}
function submitOrder() {
  if (!['broken', 'fixed'].includes(flow.stage)) return;
  const product = $('#product').value, quantity = $('#quantity').value.trim(), customer = $('#customer').value.trim();
  if (product !== 'notebook' || quantity !== '2' || customer !== 'Alex') {
    $('#order-feedback').textContent = 'Use Notebook, quantity 2, and customer name Alex.';
    speaker.say($('#order-feedback').textContent);
    return;
  }
  flow.complete();
  renderStage();
}
$('#start').addEventListener('click', () => {
  speaker.activate();
  $('#start').disabled = true;
  flow.start();
  renderStage();
});
$('#fail').addEventListener('click', () => { flow.failBroken(); renderStage(); });
$('#repeat').addEventListener('click', () => { speaker.activate(); speaker.say($('#caption').textContent); });
$('#rate').addEventListener('change', event => speaker.setRate(event.target.value));
// Count actual keydown events during a stage, including text entry and repeat events.
// The Start activation is excluded; the fail/submit activation belongs to the stage it ends.
document.addEventListener('keydown', () => flow.keydown(), true);
challenge.addEventListener('focusin', event => { if (event.target.matches('input, select, textarea, button, [role], a[href], [tabindex]')) speaker.say(describeElement(event.target).utterance); });
challenge.addEventListener('change', event => speaker.say(describeElement(event.target).utterance));
challenge.addEventListener('input', event => speaker.say(describeElement(event.target).utterance));
setInterval(() => { if (flow.tick()) renderStage(); }, 250);

$('#analyze').addEventListener('click', () => {
  speaker.activate();
  try {
    const { root, warnings } = parseSafeFragment($('#html-input').value, document);
    analysis = { ...analyze(root), warnings };
    readIndex = 0;
    $('#analysis-output').textContent = JSON.stringify(analysis, null, 2);
    $('#next').disabled = !analysis.sequence.length;
    speaker.say(analysis.sequence[0]?.utterance || 'No sequential keyboard stops found.');
  } catch (error) {
    analysis = null;
    $('#next').disabled = true;
    $('#analysis-output').textContent = error.message;
    speaker.say(error.message);
  }
});
$('#next').addEventListener('click', () => {
  if (!analysis?.sequence.length) return;
  readIndex = (readIndex + 1) % analysis.sequence.length;
  speaker.say(analysis.sequence[readIndex].utterance);
});

try {
  const sources = await Promise.all(['broken', 'fixed'].map(async name => {
    const response = await fetch(`./fixtures/${name}.html`);
    if (!response.ok) throw new Error(`Fixture ${name}: HTTP ${response.status}`);
    return response.text();
  }));
  fragments = { broken: sources[0], fixed: sources[1] };
  $('#start').disabled = false;
  $('#stage').textContent = 'Stage: idle';
} catch (error) { $('#stage').textContent = `Could not load bundled fixtures: ${error.message}`; }

// Read-only inspection for automated tests. No input, storage, or external I/O API.
Object.defineProperty(window, 'practiceSnapshot', { value: () => ({ ...flow.snapshot(), captions: [...speaker.history] }) });
