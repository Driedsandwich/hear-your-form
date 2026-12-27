> Supplied core documentation, retained as a historical reference.
> Its measurements describe the original minimal demo. See README.md and
> REPORT.md for the implemented prototype and current test results.

# Hear the form — headless practice core

A local educational tool for students learning how control names and keyboard access affect an order form. It has plain HTML and JavaScript ES modules, a reusable analysis engine, a JSON CLI, and a deliberately minimal test page. No designed product UI is included.

This is **not a screen reader**, an accessibility certification, or a substitute for testing with NVDA, VoiceOver, other assistive technology, and people who use them. It is a bounded authoring exercise. No competition pages, Devpost pages, web searches, or external reference pages were consulted. npm packages and an attempted browser-binary download were the only external installation resources. Full W3C conformance, competition eligibility, and real assistive-technology behavior are **unverified**.

## Run locally

Run commands from this `files/` directory. Node.js v26.13.0 and npm 11.20.0 were used in the recorded environment. Dependencies are pinned in `package-lock.json`.

```sh
npm ci
npm start
```

Open `http://127.0.0.1:4173`. The server binds only to loopback and serves an explicit allowlist of local demo files. Opening `index.html` directly with `file://` is not supported because ES modules and local fixture loading need HTTP. There is no build step, CDN, framework, backend order processing, account, analytics, or AI call.

For a usual Playwright installation:

```sh
npm run browser:install
npm test
```

Browser installation did **not** finish in the supplied environment; the actual fallback used here is documented below. On a machine with an existing Chromium binary, set `CHROMIUM_EXECUTABLE_PATH` to its executable when running browser tests.

CLI example:

```sh
node cli.mjs announce fixtures/snippets/labels.html --json
```

This returns `Quantity, edit text` followed by `Place order, button`. An error goes to stderr as JSON with exit code 1. Successful analysis exits 0 even if unnamed controls are found; inspect `unnamed` and `unreachable` to build your own checks.

## Modules and integration

The browser loads `.js` modules. The original browser and core `.mjs` paths forward to them.

- `core/announce.js`: shared DOM analysis for the browser and CLI. Exports `analyze(root)`, `tabOrder(root)`, `describeElement(element)`, `computeName(element)`, `computeDescription(element)`, and state/role helpers. The engine has no third-party runtime dependency. `dom-accessibility-api` is imported only by the comparison tests.
- `core/sanitize.js`: `parseSafeFragment(html, document)` returns a detached allowlisted tree and removal warnings. Both CLI input and pasted HTML go through this function. Trusted bundled fixtures are the only HTML inserted into the live challenge.
- `core/speech.js`: `Speaker` writes captions immediately, cancels earlier speech, and requests speech only after `activate()` is called by a user action. `setRate()` clamps the rate to 0.5–2.0 and restarts current speech at the new speed without logging a second caption. Only voices reporting `localService === true` are used; remote or unclassified voices are refused. Missing voices/API, exceptions, speech errors, or no start event leave readable captions. Muted speakers cannot be detected, so captions are always retained. The next reading checks the current voice list again.
- `core/flow.js`: `PracticeFlow` owns `idle → broken → fixed → comparison`, timings, key counts, failure reasons, and restart. It has an injectable monotonic clock for deterministic tests.
- `core/diff.js`: compares the actual fixture sources using a line-based longest common subsequence and returns changed lines with source line numbers.
- `fixtures/broken.html` and `fixtures/fixed.html`: the same four-field task. Broken product selection and order activation are excluded from sequential keyboard navigation. The broken order control is a custom click-only element, and the inputs lack labels. The fixed version uses labels and native controls.
- `demo.js` and `index.html`: minimal integration, captions, speed selection, dark challenge area, pasted-HTML analysis, and source-line comparison. Replace this presentation layer for the eventual product.
- `cli.mjs`: local HTML file or JSON stdin input using jsdom without script execution or a resource loader. No AI service is used; remediation messages are fixed rules.

Example embedding:

```js
import { analyze, describeElement } from './core/announce.js';
import { parseSafeFragment } from './core/sanitize.js';

const { root, warnings } = parseSafeFragment(htmlString, document);
const report = { ...analyze(root), warnings };
// Do not append root into the live page.
// For your own trusted live control:
const announcement = describeElement(control).utterance;
```

`analyze()` returns `schemaVersion`, `sequence`, `unnamed`, `unreachable`, `elements`, and `limitations`. Each sequence entry contains order, an element identity, tabindex, name, role, description, states, and the assembled utterance. Static headings, images, and fieldsets appear in `elements`; they do not become artificial Tab stops. A presentational image with `alt=""` is not flagged as unnamed. Suggestions do not edit source or guess missing text.

## Supported model

The bounded AccName-style precedence is valid `aria-labelledby` references, nonempty `aria-label`, native naming such as associated labels / alt / legend / button values, content for supported roles, then title. ID references preserve reference order and use cycle guards. Description references use `aria-describedby`, then `aria-description`, then title with the duplicate-title exception below.

Supported native semantics include headings, links with href, button, common input types and labels, select/options, textarea, image alt, and fieldset/legend. Explicit roles include button, link, textbox, searchbox, checkbox, radio, switch, combobox, listbox, slider, spinbutton, heading, img, group, radiogroup, menuitem variants, option, tab, treeitem, and several landmark/status roles. Recognizing a role does not implement its interaction pattern.

Sequential order sorts positive tabindex values first, then zero/native stops
in document order. Negative tabindex, disabled controls, hidden content and
inert content are excluded. A disabled fieldset disables its form controls
outside the first legend. Links and custom Tab stops still work, and the
fieldset itself can receive focus if it has tabindex. Editing hosts are
natural Tab stops. Nested editable elements require an explicit tabindex
to become separate stops. A named radio group uses the form owner and name
and contributes its checked member, or its first available member as an
approximation. When reading HTML source with explicit radio form owners, the
last checked attribute in each group supplies the initial selection.
`aria-hidden` alone does not remove a real keyboard stop. State text
includes required, disabled, readonly, checked/mixed, expanded, pressed,
selected, invalid, heading level and values. Password values are replaced by
`protected`.

## Exercise and measurements

Press Start with Enter. Use Tab and typing to attempt the target order: Notebook, quantity 2, customer name Alex. Captions and instructions stay visible while the form controls are darkened using opacity; the controls remain focusable. In the broken version, Tab reaches only quantity and customer, then the “Cannot finish” action. That action records `user-could-not-complete`; 60 seconds without completion records `time-limit`. The keyboard test checks the inaccessible controls and unsuccessful attempt before explicitly reporting failure. It does not claim an exhaustive proof against all browser/assistive-technology interaction modes.

In the fixed version, focus starts on Product; type `n`, Tab, `2`, Tab, `Alex`, Tab, Enter. The demo validates all three exact target values before declaring an order complete. It then reveals the fixed form and pairs the actual changed HTML lines. Measurements are in-memory only and reset on restart or page reload.

Elapsed time uses `performance.now()` and is reported in seconds to three decimals. Key counts are actual document `keydown` events during each challenge, including typing and repeated keys. Start activation is excluded; the fail/submit key belongs to the stage it ends. Keys used in other page controls during a challenge also count. The timings below measure automated input, **not student performance** or usability improvement.

## Recorded commands and results

The final aggregate command exited **0**. Its complete output (`results/all-tests.log`), `results/browser.json` and some of the earlier logs named below are not included in this repository; the structured reports kept here are [names.json](results/names.json) and [cli.json](results/cli.json). Earlier standalone logs retain their own run's timings. Environment versions are in [environment.json](results/environment.json).

```sh
CHROMIUM_EXECUTABLE_PATH=/path/to/chromium npm test
```

That path is specific to the supplied environment, not a portable dependency. Recorded browser: Chromium **156.0.8078.4**, headless, controlled by Playwright **1.58.2**. axe-core **4.11.0**, dom-accessibility-api **0.7.1**, jsdom **27.4.0**.

| Check / command | Measured result | Status |
| --- | --- | --- |
| `npm run test:names` | Names 55/56; descriptions 55/56; both match 54/56 | Ran; 2 documented differences |
| `npm run test:cli` | 7/7 HTML fixtures; missing file exits 1 | Passed |
| `npm run test:core` | 14 tests, 14 passed, 0 failed | Passed |
| `npm run test:browser` with the executable override above | Fixed axe violations 0, incomplete 0; broken 3 violation IDs / 4 affected elements | Passed |
| Same browser command, keyboard exercise | Fixed completes; broken does not; 6/6 focus captions match; 5 diff rows | Passed |
| Same browser command, hostile HTML paste | 0 new requests; 0 external page requests; 0 pasted controls in live DOM; script not executed | Passed for this fixture |
| Actual audible speech | Status: `Captions only — no local voice available` | No audible output verified |

The core tests cover ordering, radio/fieldset behavior, hidden versus inert, unnamed/unreachable detection, password redaction, hostile input/size limits, transition timing and timeout, speech activation/rate/fallback/stale callbacks, local-only voices, and source-line pairing. Speech error/start/timeout paths are tested with doubles, not actual audio hardware.

Final automated stage records from `browser.json`:

| Stage | Outcome | Seconds | Keydown events |
| --- | --- | ---: | ---: |
| Broken | Failed, user-could-not-complete | 0.057 | 9 |
| Fixed | Completed, valid-order | 0.046 | 10 |

The browser challenge uses only `keyboard.press` and `keyboard.type`, with Tab, Enter, and text keys. It does not use click, programmatic focus, fill, selectOption, or DOM value assignment to solve either form. The page itself moves focus when entering stages. The separate hostile-paste test uses fill/click; it is not part of the keyboard-only completion claim.

The six compared focus captions are recorded verbatim in `browser.json`, including `edit text, required` for each broken input and `Quantity, edit text, required`, `Customer name, edit text, required`, and `Place order, button` in the fixed version. Full caption history includes value changes.

### Name/description differences (not counted as matches)

| Fixture | This implementation | Installed oracle | Reason |
| --- | --- | --- | --- |
| `<input title="Email">` | Name `Email`, description empty | Name `Email`, description `Email` | Training model suppresses a duplicate title description. |
| Hidden reference containing a separately hidden inner span | Name `Outer inner` | Name `Outer` | Model includes the full subtree of a directly referenced hidden node; oracle omits the inner hidden span. |

All 56 exact HTML inputs, both outputs, and explanations are in `results/names.json` and `tests/name-cases.mjs`. The two exact known differences are allowed by the regression runner; new differences fail it. Exit code 0 does **not** mean 56/56 equivalence. No external standards text was retrieved to adjudicate these two differences; complete W3C conformance remains unverified.

### axe details

Both raw fixtures were tested in the same full document wrapper with lang, title, main, and h1. `axe.run()` used its default rules; no rules were disabled. This measures the visible fixtures, not every future product screen.

| Broken violation ID | Affected elements |
| --- | ---: |
| `aria-command-name` | 1: `#place-order` |
| `label` | 2: `#quantity`, `#customer` |
| `select-name` | 1: `#product` |

Broken also has **1 incomplete rule**, `color-contrast`, affecting 1 element; this is not counted as a violation or declared a pass. Fixed has **0 violations and 0 incomplete rules**. Full axe output, including targets and failure summaries, is in `results/axe-broken-full.json` and `results/axe-fixed-full.json`. Keyboard reachability is checked separately; zero axe violations alone does not prove accessibility.

### CLI fixture executions

`npm run test:cli` spawns each exact command below and saves its complete stdout under `results/cli-*.json`.

| Command | Tab stops | Unnamed | Unreachable | Exit |
| --- | ---: | ---: | ---: | ---: |
| `node cli.mjs announce fixtures/snippets/labels.html --json` | 2 | 0 | 0 | 0 |
| `node cli.mjs announce fixtures/snippets/unnamed.html --json` | 2 | 2 | 1 | 0 |
| `node cli.mjs announce fixtures/snippets/tabindex.html --json` | 3 | 1 | 1 | 0 |
| `node cli.mjs announce fixtures/snippets/references.html --json` | 1 | 0 | 0 | 0 |
| `node cli.mjs announce fixtures/snippets/states.html --json` | 3 | 0 | 0 | 0 |
| `node cli.mjs announce fixtures/snippets/static.html --json` | 2 | 0 | 0 | 0 |
| `node cli.mjs announce fixtures/snippets/unsafe.html --json` | 2 | 0 | 0 | 0 |

The unnamed entry in `tabindex.html` is a disabled unlabeled input: it remains a naming finding but is not a Tab stop. The negative-tabindex button is reported as unreachable from sequential Tab; this does not claim it is unreachable by every possible interaction method.

### Installation and failures retained

- `npm install --no-audit --no-fund` succeeded: output reports 49 packages added. See `results/npm-install.log`.
- `npm run browser:install` failed: unsupported platform `ubuntu26.04-x64`. See `results/browser-install.log`.
- `PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04 npm run browser:install` failed because the override omitted the architecture suffix. See `results/browser-install-retry.log`.
- `PLAYWRIGHT_BROWSERS_PATH=.cache/ms-playwright PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64 npm run browser:install` downloaded to 100% but did not produce a completed installation before being interrupted (exit 130). See `results/browser-install-retry-x64.log`. It is **not** counted as a successful install; the incomplete generated cache was removed.
- The first browser test could not launch because the expected newly installed executable did not exist. `results/browser-initial.*` retain that result. Using the existing executable enabled the real browser tests above.
- An initial core test failed because jsdom discarded an inline CSS declaration list containing a URL, losing `display:none`. The sanitizer now extracts only the two supported visibility declarations; the final regression passes. See `results/core-initial.log` and the final aggregate log.
- The first launched browser test exposed an unbound native timer method that left captions at `Ready.`. The timer callbacks now call through `globalThis`. See `results/browser-caption-failure.*`; the final 6 caption comparisons pass.
- The initial name comparison failed on the two differences documented above. They remain visible as known differences, not claimed matches. See `results/names-initial.log`.
- A one-off environment metadata command using `require('dom-accessibility-api/package.json')` failed because that subpath is not exported. `node tests/environment.mjs` instead reads installed metadata as files and succeeds; see `results/environment.log`.

## Privacy and boundaries

Analysis uses local DOM objects and keeps pasted HTML detached. Scripts, frames, event handlers, URL-bearing attributes, active/unsupported elements, and general CSS are removed. Links receive an inert local placeholder. Removal warnings are returned. There is no storage, upload, form submission, or logging of user input to a server. Demo fixture/module requests are local HTTP GETs. The observed browser privacy test made no external request; it is evidence for the tested case, not a formal security audit.

Web Speech only receives text when a voice reports itself as local. Voice implementation behavior beyond that browser flag is unverified. Output varies by browser, installed voice, language and platform. Actual audio, Safari, Firefox, mobile browsers, NVDA and VoiceOver were **not tested**.

Only the documented HTML subset is modeled. Unsupported areas include Shadow DOM, iframe navigation, virtual/browse cursors, CSS-generated content, SVG naming, full CSS layout/cascade, browser-specific radio navigation, full ARIA role conflict resolution, complex composite-widget arrow-key behavior, and all AccName edge cases. Sanitized input retains only simple `display`/`visibility` hiding declarations, not arbitrary stylesheet semantics. Hidden ancestors and visibility inheritance are approximated. Input types such as date/color/file and the password role are approximations; they are not an OS accessibility tree. Group context is exposed as an element rather than simulating every screen reader's group-entry announcement.

The app caps pasted input at 100,000 characters, 4,000 nodes, and nesting depth 80; CLI file input also has a 400,000-byte pre-read bound. The local rule-based suggestions need human wording and review. Labels and tabindex alone cannot supply missing keyboard behavior. No claim is made about acceptance by a hackathon or any inaccessible external requirements.

The core is ready to connect to a product UI. Remaining work before public release: build that UI, test actual local speech and real assistive technology, resolve or accept the documented model differences, and verify deployment/browser-installation behavior on the target machine.
