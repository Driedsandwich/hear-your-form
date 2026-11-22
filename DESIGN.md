# Blackout Form — design before implementation

## Reference structure

Keep proposal C's three ascending steps, one large working surface, and a
large “Now speaking” caption. The stepper describes progress; it is not a
shortcut. The first surface introduces the broken order, the second surface
is the dark keyboard exercise, and the last surface turns light to reveal
the actual source changes and two reading sequences. No order controls or
outlines are visible during either exercise. A visible frame around the
caption represents focus on a hidden control without revealing its shape.

## Palette (six named colors)

| Name | Hex | Use and reason |
| --- | --- | --- |
| Deep ink | `#142B3A` | Dark exercise and text on light surfaces; blue gives the exercise depth without pure black. |
| Slate | `#203F50` | Main dark surface and inactive steps; distinguishes the workspace from its surround. |
| Frost | `#EAF1F4` | Main text and the revealed result surface; the reveal visibly changes the learning mode. |
| Mist | `#B6C8D0` | Secondary text and borders; quiet but readable on dark surfaces. |
| Apricot | `#F2B66D` | Current step, primary action, and live caption; warm and restrained rather than fluorescent. |
| Deep teal | `#225D59` | Fixed source additions and completion marks on the light surface; paired with words and symbols. |

No cream/terracotta palette, neon-on-black scheme, repeated shadow cards,
uppercase microheadings, or dot-separated metadata. Flat borders and ruled
columns keep attention on language and code. No decorative photography.

## Type

Bundle unmodified DejaVu Sans regular/bold and DejaVu Sans Mono from the
available local fonts, with their redistribution license. No font service
or remote URL is used. Sans provides distinct, readable forms for short
instructions; Mono preserves source alignment and clearly marks code.

Desktop scale: brand 30px; hero 46px; caption 64–80px; section 26px; body
18px; support 14–16px. Mobile: brand 25px; hero 32px; caption 34–40px;
body 16px. Body line height 1.5, heading 1.12. Prose is capped at 64ch;
code wraps inside its column (maximum 76ch). Never truncate a caption.

## Space and grid

Use an 8px base with 4px half steps. Maximum page width 1376px. Desktop
side gutters 32px, panel inset 32px, section gaps 24/32px. At 680px and
below use 16px gutters/insets and 16/24px gaps. The stepper remains a
three-column stair on mobile with compact labels and an accessible full
name. The result uses two equal columns on desktop; on mobile each pair
of changed lines remains together, with explicit Broken/Fixed labels.
Natural vertical scrolling is allowed; no horizontally scrolling page.

## Components and placement

- Brand and local-only indicator in the header; descending visual weight.
- Three numbered steps with rising top edges. Current: filled marker,
  strong border, “Current”; completed: check and “Done”; future: “Next”.
- One main surface with a squared top and softly rounded bottom corners.
- Primary apricot button, outlined secondary button, explicit disabled
  reason next to every unavailable action. Focus: double-space outline.
- Caption stage: previous utterance, large current utterance, task text,
  visible focus frame and persistent key guide. “Return to the form”
  restores focus after using the exercise controls. No extra order field
  is drawn. Mobile viewport tests use keyboard events; a phone keyboard
  and native mobile assistive technology remain unverified.
- Disclaimer band before the first action. Privacy sentence immediately
  beside the primary action. A short approximation limit remains visible.
- Sound and speed controls in a separate ruled footer, available at every
  stage. Captions never turn off. Speech uses local voices only.
- Revealed source table, measured outcome strip, paired reading lists,
  paste area, and ordered caption navigator. Sanitizer notices are readable.

## One signature moment

The same apricot block that holds the current step becomes the huge live
caption. After a successful fixed order the workspace becomes frost and
the label lines appear in teal, next to the words they make available.
This change of surface connects the experience to its HTML cause.
No animation is required; honor reduced-motion preferences explicitly.

## Honest content and implementation boundaries

The supplied fixture says Product and Customer name, not Choose item and
Name. Keep those names and show the real changed lines. The fixed button
already has visible text, so its accessible name does not need aria-label.
Explain aria-label with a separately labeled editable snippet. Do not
pretend it was a change to the fixture. “About 25 seconds” is a practice
aim in stage 2, never a measured result; results show actual recorded time.
The broken input's exact announcement is “edit text, required”, not the
reference's illustrative “edit text, blank”. Preserve the engine output.

## Implementation review

The initial desktop heading is 46px. Narrow layouts use 30px for the hero,
36px for the current caption, 15–16px for main instructions, and 11–14px
for supporting labels and source. This keeps the explicit Start action
and privacy sentence within the tested 390×844 initial viewport. Code
remains selectable and wraps; zoom is not disabled. The result is longer
than the reference because it includes the actual five changed-line pairs,
all keyboard stops, and real measurements. It scrolls vertically instead
of shrinking or omitting those details. All selected fonts are bundled
unmodified with the Bitstream Vera / DejaVu redistribution notice.
