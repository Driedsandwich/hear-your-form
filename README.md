# Hear Your Form

Try a deliberately broken order form using the keyboard and captions, then
complete the fixed form and compare the HTML and Tab order. You can also
paste your own HTML to inspect its keyboard stops and control names.

For students learning how to make web forms work with a keyboard.

## Try it

Live demo: https://driedsandwich.github.io/hear-your-form/

Run this command from the repository root and open http://127.0.0.1:8000/.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

To publish, serve the repository root as static files. The app works at the
site root or a sub-path and needs no build step, Node server, or npm packages.
If either local form fails to load or is missing required controls, use
**Reload the local forms**. That button also appears after 10 seconds of
loading, while Start becomes available if the current load succeeds.

## Test

Use Node.js 24 or newer, Python 3, and Chromium.

```sh
npm ci
npm run browser:install
npm test
```

If Chromium is already installed, skip the browser install and set
`CHROMIUM_EXECUTABLE_PATH` to its executable when running the tests. Run
`npm run test:static` for the two Chromium walkthroughs served under a
repository sub-path by Python.

## Command-line interface

After `npm ci`, AI coding assistants and scripts can pipe a JSON object
with an `html` string to stdin. The CLI writes a JSON analysis to stdout.
On error it writes a JSON object with an `error` message to stderr and
exits with status 1. To read an HTML file directly, substitute its path
for `-`.

```sh
printf '%s\n' '{"html":"<button>Place order</button>"}' | node cli.mjs announce - --json
```

```json
{
  "schemaVersion": 1,
  "sequence": [
    {
      "order": 1,
      "key": "element-2",
      "tag": "button",
      "id": null,
      "tabIndex": 0,
      "name": "Place order",
      "role": "button",
      "description": "",
      "states": {},
      "utterance": "Place order, button"
    }
  ],
  "unnamed": [],
  "unreachable": [],
  "elements": [
    {
      "key": "element-2",
      "tag": "button",
      "id": null,
      "name": "Place order",
      "role": "button",
      "description": "",
      "states": {},
      "utterance": "Place order, button",
      "tabbable": true
    }
  ],
  "limitations": [
    "Educational subset, not a browser accessibility tree or a real screen reader.",
    "Only sequential Tab order in light DOM is modeled; composite widgets, Shadow DOM and iframes are unsupported.",
    "CSS-generated text, layout-driven visibility and all AccName edge cases are not implemented."
  ],
  "warnings": []
}
```

## What stays on your device

Practice order input, timings, captions, and pasted HTML stay in memory
and clear on reload. Pasted HTML is analyzed in a detached document and
its scripts and resource URLs are discarded. The app requests its static
files from the host and sends no exercise data. Speech uses the browser's
speech synthesis with voices that report themselves as local. The exercise
still works with complete captions if no local voice is available.

## Known limitations

- The reading model covers sequential Tab order in light DOM. It does not
  model composite widgets, Shadow DOM, iframes, CSS-generated text, or
  layout-driven visibility.
- This is a practice exercise. Use a real screen reader to test how other
  people will experience a production form.
- Snippets are limited to 100,000 characters, 4,000 nodes, and 80 levels of
  nesting. The CLI also caps JSON input at 1,000,000 bytes and HTML files
  at 400,000 bytes.
- Audible speech, real screen readers, and mobile software keyboards were
  unverified in the headless Chromium run.

## Built during LaunchPad Hacks (November 2026)

The exercise, source comparison, and snippet reader were built for the
student hackathon. See [third-party credits](THIRD_PARTY.md) for bundled
assets and tooling.
