# Blackout Form

A local practice tool for students building their first web forms. Try a
hidden, broken order form using your keyboard and full captions. Report
that you cannot finish, complete the fixed form, then reveal the actual
HTML changes and compare the two reading orders. Finally, paste your own
HTML to explore its sequential keyboard order.

**This is a developer testing exercise, not a simulation of blindness.**
It is an educational approximation, not a real screen reader or a substitute
for testing with one. No account, payment, real order, upload, analytics,
external font service, or remote speech service is involved.

## Open the prototype

No build or dependency installation is needed to use the app.

```sh
cd <this repository folder>
npm run serve
```

Open `http://127.0.0.1:4173`. If that port is occupied:

```sh
PORT=4183 npm run serve
```

Open `http://127.0.0.1:4183`. This second command was verified here; the
first attempt at port 4173 failed because another process already used it.
The Node server binds to loopback and serves only the app's allowlisted
sources, fixtures, and fonts.

Alternatively, from the same directory:

```sh
python3 -m http.server 4174 --bind 127.0.0.1
```

Open `http://127.0.0.1:4174`. This path was also verified. Python serves the
whole working directory, so use it locally. Do not open `index.html` using
`file://`: ES modules and the two local HTML loads need an HTTP server.

## Keyboard walkthrough

1. Tab to **Start the broken version (sound on)** and press Enter.
2. The broken form starts at its unnamed quantity input. Type `2`, Tab,
   then type `Alex`. Product and Place order cannot be reached with Tab.
3. Tab to **I can't finish — try the fixed version**, then press Enter.
   The failed attempt is recorded. A 60-second limit also records failure.
4. Focus starts on Product in the fixed form. Press `N` for Notebook,
   Tab, `2`, Tab, `Alex`, Tab, Enter. Arrow keys also select native options.
5. The surface turns light. Compare the real source lines, actual elapsed
   time and key counts, and the initial reading orders for both fixtures.
6. Tab to the snippet editor, type or paste HTML, Tab, Enter. Tab through
   the generated reading buttons; Shift + Tab goes back. Previous/Next
   buttons also navigate and wrap at the ends.

Escape exits either exercise and returns focus to Start. Tab can leave
the form for exercise controls and settings; there is no focus trap.
**Return to the form** restores focus to the last order control. The
caption frame indicates focus inside the hidden form, without revealing
any field boundaries. All captions in the active attempt remain available
under **All captions from this attempt**.

Sound and reading speed are available in the footer. Turn sound off for
captions only. Speech uses only voices reporting `localService === true`.
Missing or failed local speech leaves full captions available. The tested
headless Chromium had no local voice: **actual audible output is unverified**.
Use of real screen readers and mobile software keyboards is also unverified.

## Implementation

- Plain `index.html`, `styles.css`, and `demo.mjs` ES module. No bundler.
- **Unchanged core:** `core/flow.mjs`, `announce.mjs`, `speech.mjs`,
  `sanitize.mjs`, `diff.mjs`, and both order fixtures are preserved.
- `PracticeFlow` remains responsible for timing, key counts, outcomes and
  order. `Speaker` still owns caption-first, local-only speech. The page
  adds the sound toggle, presentation, focus management and snippet UI.
- `changedLines()` compares the actual fixture sources; no example diff
  or invented completion time is substituted. The 25-second text is only
  an aim in step 2. Results always use this session's recorded time.
- The fixed fixture uses native labels and visible button text, not
  `aria-label`. A clearly separate snippet example shows `aria-label`.
- Pasted markup goes through the supplied inert sanitizer and is never
  inserted into the live page. Names, warnings and readings use text nodes.
- UI state and measurements are in memory only. Reloading clears them.
- Three DejaVu font files and their redistribution notice are bundled in
  `assets/fonts/`. No font requests leave the local server.
- A Content Security Policy is present both in HTML (for Python serving)
  and in the Node server response. No service worker or storage is used.

## Design and verification

[DESIGN.md](DESIGN.md) was written before implementation. [FLOW.md](FLOW.md)
records the per-stage content/action table and the first-use checklist.
[REPORT.md](REPORT.md) is the delivery report in Japanese, with commands,
counts, changes, deliberate reference differences, and limitations.
[Screenshot index](files/screens/INDEX.md) lists all 13 PNGs.

The original tests are retained. The browser test's initial focus path was
updated for the primary Start button; its six focus/caption comparisons,
fixture audits, failure/completion checks, source comparison, and hostile
paste/privacy assertions remain. `tests/ui.mjs` adds nine end-to-end
scenarios, including keyboard-only full paths at both requested widths.

```sh
npm test
# Individual suites:
npm run test:names
npm run test:cli
npm run test:core
npm run test:browser
npm run test:ui
```

The provided local dependencies were used. An offline `npm ci` attempt
failed on an uncached `xmlchars` package; no network installation was
made. The matching existing local dependencies were copied instead. A
fresh development checkout needs the packages in `package-lock.json`.
Runtime serving needs none of these test dependencies.

Tests use an installed Playwright Chromium when available, then look for
an existing local Chromium cache. They never download a browser. To select
an installed executable explicitly:

```sh
CHROMIUM_EXECUTABLE_PATH=/path/to/chromium npm test
```

The recorded environment used Node 26.13.0, Playwright 1.58.2 and Chromium
156.0.8078.4. See `results/environment.json`, `results/all-tests.log`,
`results/browser.json`, `results/ui.json`, and `results/serve.json`.

| Check | Current result |
| --- | --- |
| Name/description comparisons | 56 cases; 54 complete matches; 2 existing documented differences; no new mismatch |
| CLI | 7/7 fixtures passed; missing input exits 1 as expected |
| Core | 14/14 tests passed |
| Existing browser integration | 6/6 focus/caption comparisons; fixed completed; broken failed; 5 diff rows |
| New UI scenarios | 9/9 passed at the final run |
| UI axe audits | 10 states audited; no unexpected violations; intentional broken fields retain 3 violation IDs |
| UI privacy observation | 0 external requests; hostile paste triggers 0 requests |
| Screenshots | 13 PNGs; eight exact viewport captures plus five full-page captures |

axe leaves decorative symbol contrast for review. The tests record actual
foreground/background contrast for those symbols (minimum 6.19:1 in the
recorded run). This does not constitute an accessibility certification.
Screenshots show measured automated input times, not student performance.

The bounded name model still has its original documented limits: no full
browser accessibility tree, composite widget navigation, Shadow DOM or
iframe model. See [CORE_REFERENCE.md](CORE_REFERENCE.md) for the supplied
core documentation. Its old result tables are historical, not current
prototype claims. No web search, competition page, Devpost page or external
application was accessed for this implementation.
