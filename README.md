# PromptLint

**Lint your AI agent prompts — before your agent does.**

PromptLint is a deterministic, offline linter for AI agent / system prompts.
Paste a prompt and get an instant score (0–100, grade A–F), a category
breakdown, and a list of findings — each with severity, line reference and a
concrete fix. One click inserts the missing sections; a before/after diff
shows exactly what changed.

No AI calls, no network, no dependencies, no build step. The same input
always produces the same score, and your prompt never leaves your browser —
which matters when the prompt *is* your product.

Built for **GenHacks** (Devpost), track **AI, Agentic Systems,
Cybersecurity, and Dev Tools**, by Fahrezi Galib (solo student, Indonesia).

- Try it: https://fahrezigalib-hue.github.io/promptlint/
- Repo: https://github.com/fahrezigalib-hue/promptlint

## Why

Everyone shipping an AI agent writes a system prompt, and almost nobody
reviews it like code. Missing roles, vague words ("make it good"), no output
format, no failure handling ("what if the data is missing?" → hallucination),
contradictory instructions, and even unsafe override phrasing slip in
constantly. Code has linters. Prompts — the actual source code of an agent —
didn't. PromptLint is ESLint for prompts.

## The 15 rules

| Rule | Severity | Category |
|---|---|---|
| Missing role | warning | Structure |
| Missing goal | error | Clarity |
| No output format | warning | Structure |
| No constraints | warning | Completeness |
| Vague words (3+) | warning | Clarity |
| No examples / few-shot | info | Completeness |
| No failure handling | warning | Completeness |
| Contradictory instructions | error | Clarity |
| Too short (< 25 words) | error | Structure |
| Too long (> 1200 words) | info | Structure |
| No audience | info | Clarity |
| No success criteria | warning | Completeness |
| Unsafe instruction patterns | error | Safety |
| No context / background | info | Completeness |
| Excessive emphasis (ALL CAPS / !!!) | info | Clarity |

Scoring: start at 100, deduct 12 per error, 7 per warning, 3 per info.
Category bars (Clarity, Structure, Completeness, Safety) show where the
points went.

## Features

- Instant linting as you type; findings sorted error → warning → info
- Score + grade, category breakdown bars, word/char/line stats
- One-click **Apply fix** per finding, or **Apply all fixes**
- Before/after line diff (LCS) of original vs improved prompt
- Three built-in samples: bad (25/F), okay (77/C), great (100/A)
- Export the improved prompt: copy to clipboard or download `.md`
- History of recently linted prompts in `localStorage` (this browser only)
- Deep links for demos: `?sample=bad|ok|great`, `?view=diff|fixed`
- Responsive, keyboard-accessible, `aria-live` findings count, no external
  fonts/images/assets — works fully offline from a single folder

## Run it

Open `index.html` in any browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Test it

The lint engine (`logic.js`) is pure and Node-testable:

```bash
node tests/logic.test.js
```

## Project structure

```
index.html          page shell
style.css           all styling (system fonts only)
logic.js            pure lint engine — browser + Node (module.exports guard)
app.js              UI wiring, history, export, diff view
tests/logic.test.js plain node:assert tests, no framework
screenshots/        UI screenshots
DEVPOST-DRAFT.md    Devpost submission draft
```

## AI disclosure

AI tools were used to build this project, as permitted by the hackathon
rules: **Muse** (AI agent) assisted with writing the code, tests and
documentation under the direction of the author. PromptLint itself contains
no AI — it is a deterministic rule engine, so its output is reproducible and
auditable, and it works with the network cable unplugged.

## License

MIT © 2026 Fahrezi Galib — see [LICENSE](LICENSE).
