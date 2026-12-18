# Checks

Guards for the trainer library. They started inside individual modules, where
each one only ever saw the file it was written for; this directory is those
same guards pulled out and pointed at **every** trainer, which is the point —
a rule worth enforcing on the newest module is worth enforcing on the oldest.

```bash
node checks/run-all.js          # everything
node checks/run-all.js --fast   # content only, no browser
```

Non-zero exit if anything fails.

## What runs

| Script | Scope | Checks |
|---|---|---|
| `check-content.js` | all 25 trainers | structure (one key, index in range, prompt and explanation present), duplicate options, key-length tells, references to an option by position, trap tags present and reachable, American spelling |
| `check-runtime.js` | all 26 files | self-contained (no network, no external resources, no browser storage), no console or page errors, the series palette resolved live, shuffle on load, keyboard focus visible, the two required disclaimer lines, nothing drawn outside its panel |
| `check-hub.js` | `index.html` | every trainer linked exactly once, each card's claimed counts true, no sideways scroll at 390px |
| `modules/check-*.js` | one module each | the deep per-module guards: what is drawn matches the figures, nothing revealed before its step, the tally counts what was clicked, mode behavior |
| `modules/sens-*.js` | one module each | sensitivity probes — they break the page on purpose and confirm the matching guard notices |

## The rule these exist to enforce

**A guard that tests nothing passes everything.** That has been the recurring
failure in this library, not wrong answers:

- a set of ghost curves carried no class, so the direction check ran happily
  against an empty set;
- a wedge test went silent the day a single wedge became a list of wedges;
- a focus-ring check was satisfied by any `:focus` rule anywhere on the page;
- a blanket search-and-replace rewrote a spelling guard's own word list,
  turning a ban into its opposite.

So: `lib/extract.js` refuses to report a file it could not parse as clean, and
exits non-zero if any trainer yields no questions. `check-runtime.js` reports a
check that does not apply as `n/a` rather than as a pass. The spelling guard
builds its British word list from split strings (`'behavi' + 'our'`) so a
repo-wide replace cannot quietly rewrite it.

Measure what is painted, not what the source says. Two guards here were wrong
in exactly that way and had to be rewritten: `getBBox()` ignores an element's
transform, so a rotated y-axis label read as 31px outside a panel it renders
neatly inside; and "the source mentions `:focus`" says nothing, because most of
the library defines no focus rule and is fine — the browser's own ring applies.
The real question is whether focusing a button changes anything on screen, and
only the live page can answer it.

## Data shapes

`lib/extract.js` normalizes the four shapes the library grew into:

| Shape | Used by | Form |
|---|---|---|
| `classic` | most of Units 1–3 | `options: ["a","b"], correct: 1, explain` |
| `objects` | `unit3-profit-max-traps` | `options: [{text, trap, why}]`, `trap: null` marks the key |
| `keywrong` | the Unit 4 step-throughs | `key: "...", wrong: [{text, trap, why}]` |
| `cards` | `shift-or-slide` | `CARDS: [{text, category, direction}]`, options are global |

Run it directly to see what it reads from each file:

```bash
node checks/lib/extract.js
```
