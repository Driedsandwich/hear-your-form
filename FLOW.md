# Screen and interaction check — before implementation

All screen copy is English. No action creates a real order, charge,
account, submission, or external request. Settings and records are in memory.

| Screen | Visible content | Keyboard order / action | Outcome and next step | Money / data disclosure |
| --- | --- | --- | --- | --- |
| First screen | Brand, 3-step stair (1 current), Broken version, exact target order, short instructions, exercise disclaimer, approximation limit | Main “Start the broken version (sound on)” first; sound and speed after | Start loads bundled broken fixture, focuses its first reachable input, shows full caption | “Free to use. Nothing is sent. No account needed.” next to Start |
| First screen loading/error | Loading status or clear file-load failure | Start disabled with nearby reason; reload available on load failure | Start enables only after both local fixtures load; error says reload using local server | Same privacy line stays visible |
| Broken in progress | Step 1, In progress, previous + current captions, exact target, hidden order controls, focus marker, keyboard help, exit, failure action | Type 2; Tab; type Alex; Tab to “I can't finish — try the fixed version”; Enter. Shift+Tab goes back. Esc exits | Unreachable product/order prevents a valid keyboard order; user's report or 60s limit records failure. Show failure reason at start of step 2 | “Practice only. No order or data is sent.” visible |
| Fixed in progress | Step 2, real broken outcome, exact task, “Aim for about 25 seconds. Take the time you need.”, full captions | Product: N; Tab; 2; Tab; Alex; Tab; Enter | Validate target. If wrong, explain what to enter and return focus to first wrong control. If valid, record measured completion and reveal result | Same practice-only disclosure |
| Exit | Return to start, “Exercise ended. Start again when you’re ready.” | Focus Start; Enter restarts from step 1 | Clear active timer, no completion fabricated | Same initial privacy line |
| Result | Step 3, actual HTML changes with line numbers, actual outcomes/times/key counts, two reading-order columns, aria naming explanation | Heading receives focus, then snippet editor → Analyze → ordered readings → restart → settings | Compare real source and actual engine text; revisit via restart only | No real order; nothing sent stated near snippet action |
| Empty snippet | Text area and “Hear reading order” disabled | Enter HTML; button enables; explanation says paste HTML first | No invented output; no keyboard stops explains adding a native control | Local processing disclosure |
| Valid snippet | Ordered stop names, current caption, previous/next controls, removed-content notices | Analyze; then Tab through named reading buttons or use previous/next | Each stop reads in the engine's Tab order; full text always visible | Never insert pasted elements into the live document |
| Invalid/oversize snippet | Specific size/complexity error and corrective instruction, aria-live notice | Edit snippet then analyze again | Clear stale results and disable navigator with reason | No transmission on error |

## Check against every requested first-use correction

- [x] One visually dominant initial action; explicitly starts the broken version.
- [x] Sound-on/captions-only label reflects the chosen setting.
- [x] About 25 seconds appears only with the fixed exercise, as an aim.
- [x] Free / nothing sent / no account sentence adjacent to Start.
- [x] Loading, empty, and unavailable buttons each explain how to enable them.
- [x] Disclaimer kept verbatim; brief real-screen-reader limitation also shown.
- [x] No field boundaries in the blackout; caption has a visible focus frame.
- [x] Stepper uses numbers, current/done words and check marks, not color alone.
- [x] Caption, errors, transitions and results use live regions; native UI controls have names.
- [x] Actual broken fixture intentionally retains missing names for the lesson.
- [x] Mobile stacks content and wraps full captions without hiding words.
- [x] Sound toggle and rate remain available; missing local voice falls back to captions.
