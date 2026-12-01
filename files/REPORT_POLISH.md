# Publication polish report

## Changes by file

| File | Change |
| --- | --- |
| `.nojekyll` | Added the empty marker for static publishing from the repository root. |
| `index.html` | Uses relative stylesheet and entry URLs. Explains when later steps open and when the sound and speed settings take effect. The heading supplies the product name for the browser title. |
| `demo.js` | Browser entry with module-relative fixture loading, the derived browser title, stage prerequisites, and the caption-only startup guidance. |
| `demo.mjs` | Forwards the original entry path to `demo.js`. |
| `core/announce.js` | Browser-compatible path for the accessible-name, role, and Tab-order analysis. |
| `core/announce.mjs` | Re-exports the analysis API from `announce.js`. |
| `core/diff.js` | Browser-compatible path for the source comparison. |
| `core/diff.mjs` | Re-exports the diff helper from `diff.js`. |
| `core/flow.js` | Browser-compatible path for the exercise stage and timing logic. |
| `core/flow.mjs` | Re-exports the flow API from `flow.js`. |
| `core/sanitize.js` | Browser-compatible path for detached HTML analysis. |
| `core/sanitize.mjs` | Re-exports the sanitizer from `sanitize.js`. |
| `core/speech.js` | Applies new speed to active audio by restarting the current line at the selected rate. Screen captions and history retain one entry for that line. Speech still requires a browser-provided local voice. |
| `core/speech.mjs` | Re-exports the speech API from `speech.js`. |
| `styles.css` | Allows the footer settings note to wrap. |
| `server.mjs` | Serves the new module paths alongside the original URLs for existing local commands and tests. |
| `cli.mjs` | Accepts a size-bounded JSON object with an `html` string on stdin via `announce - --json`. Keeps the HTML file input. |
| `package.json` | Updates the private package identifier and adds the static Chromium test to `npm test`. |
| `package-lock.json` | Updates the package identifier in both root entries. |
| `tests/cli.mjs` | Verifies JSON stdin output matches file input and covers malformed, incorrectly shaped, and oversized JSON. |
| `tests/core.test.mjs` | Checks immediate speed changes, caption history, and stale speech callbacks. |
| `tests/static.mjs` | Starts a Python static server from the repository's parent and runs two fresh Chromium sessions. Checks the exercise, captions, progress states, request statuses, and errors. |
| `CORE_REFERENCE.md` | Documents module paths, CLI input modes, and the speech speed behavior. |
| `README.md` | Public instructions for trying, serving, testing, and using the CLI. Includes actual JSON output, privacy and limitation notes, and the hackathon section. |
| `THIRD_PARTY.md` | Lists font files and locked CLI/test dependencies with versions, licenses, and available notice paths. |
| `files/NAME_PLACES.txt` | Indexes live name sources, package metadata, and archived references. |
| `files/REPORT_POLISH.md` | Records the work and verification. |
| `files/polish.diff` | Git patch against the starting commit, including new files. The patch omits its own contents. |

## Clean browser verification

Python 3.14.4 served the repository from its parent folder using
`python3 -u -m http.server 0 --bind 127.0.0.1`. The app URL for the
recorded run was `http://127.0.0.1:46743/work/`. Headless Chromium
156.0.8078.4 used a fresh browser context for each run. For this
repeat, the repository root had no `node_modules` directory. Playwright
loaded from the test tooling cache.

In both runs, Start focused the broken quantity input. Typing the quantity
and name, using Tab, and pressing Enter left the broken order unfinished.
**I can't finish — try the fixed version** moved focus to Product. Pressing
`N`, then using Tab to enter `2` and `Alex` and activate **Place order**
opened the comparison with both outcomes and five changed HTML rows.
Focus moved to the comparison heading.

The mixed-input session clicked Start and the transition button. The
keyboard-only session used Tab and Enter for both buttons.
The fixed form used only the keyboard in both sessions.

| Observation | Mixed input | Keyboard only |
| --- | ---: | ---: |
| Start ready from navigation | 428 ms | 303 ms |
| First caption from navigation | 617 ms | 441 ms |
| First caption from initiating the Start action | 111 ms | 71 ms |
| Comparison rendered from navigation | 1,117 ms | 809 ms |
| Console errors | 0 | 0 |
| Uncaught page errors | 0 | 0 |
| Failed or external requests | 0 | 0 |
| Captions in broken attempt | 9 | 9 |
| Captions in fixed attempt | 13 | 13 |
| Local voices detected | 0 | 0 |

The first meaningful result was the rendered caption “edit text,
required.” The navigation timings include test interaction and rendering.
Each attempt's transcript matched its captured captions. With no local
voice, Chromium reported “Captions only — no local voice available” and
both runs completed.

### HTTP requests

Every request was a GET. Each row was observed once per session.

| Path | Mixed input | Keyboard only |
| --- | ---: | ---: |
| `/work/` | 200 | 200 |
| `/work/styles.css` | 200 | 200 |
| `/work/demo.js` | 200 | 200 |
| `/work/core/announce.js` | 200 | 200 |
| `/work/core/diff.js` | 200 | 200 |
| `/work/core/flow.js` | 200 | 200 |
| `/work/core/sanitize.js` | 200 | 200 |
| `/work/core/speech.js` | 200 | 200 |
| `/work/fixtures/broken.html` | 200 | 200 |
| `/work/fixtures/fixed.html` | 200 | 200 |
| `/work/assets/fonts/DejaVuSans.ttf` | 200 | 200 |
| `/work/assets/fonts/DejaVuSans-Bold.ttf` | 200 | 200 |
| `/work/assets/fonts/DejaVuSansMono.ttf` | 200 | 200 |

Both sessions recorded 13 HTTP 200 responses, zero 404 responses, and
zero 413 responses.

## Tests

`npm test` exited 0 using Node.js 26.13.0 and locally available
dependencies checked against the lockfile. The table reports the suites
run by that command. The two static flows passed again with the
dependencies moved out of the repository root.

| Command | Result |
| --- | --- |
| `npm run test:names` | 56 cases accepted, with 54 full matches and two previously documented differences. |
| `npm run test:cli` | 7/7 fixture cases, the missing-file check, and 4/4 JSON stdin checks passed. |
| `npm run test:core` | 15/15 passed. |
| `npm run test:browser` | 6/6 focus and caption comparisons passed. Both fixture audits, order transitions, source comparison, and paste privacy checks passed. |
| `npm run test:ui` | 9/9 scenarios passed. Ten axe states had zero unexpected violations. |
| `npm run test:static` | 2/2 sub-path walkthroughs passed. |

The README's JSON example was executed and its stdout was used verbatim.
The patch was checked against the starting commit and the changes were
left in the working tree.

## Unverified

- Actual audible speech, real screen readers, mobile software keyboards,
  and a deployed public URL. The headless browser had no local speech
  voice. A speech double verified the live speed change.
- The exact license text locations for `saxes` and the optional macOS
  `fsevents` package. Their license identifiers are recorded from the
  lockfile. The font notice is referenced at the supplied publication path,
  `assets/fonts/LICENSE.txt`, which was omitted from this checkout.
