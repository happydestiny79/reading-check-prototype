# Reading Check — Pilot Prototype

A parent-run, 10-minute reading check for ages 8–13, with a plain-language report and a sample practice flow.

**This is a prototype, not a validated clinical or educational assessment.** It does not diagnose dyslexia or any other condition. The report pattern uses a simple pilot rule, not a validated cutoff.

## Run

```bash
cd reading-check-prototype
npm start
```

Open http://127.0.0.1:8765/ (or http://localhost:8765/).

A static server is recommended so `localStorage` and the demo hooks behave predictably. Opening `index.html` directly may also work in some browsers.

## Deploy (GitHub Pages)

There is no build step: this is static HTML/CSS/JS. Push to `main`, then in the repo use **Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)`**. The site is served at `https://<owner>.github.io/<repo>/`.

A GitHub Actions workflow runs `npm ci` and `npm test` on pushes to `main`.

Demo URLs are not written to the main localStorage key, so demo data cannot leak into a real session.

## Test

```bash
npm install
npm test
```

The suite covers both grade-band forms, the full flow, report states, the practice sample, the waitlist, and the inconclusive path.

## What is implemented

- **Two forms:** Grades 3–4 and Grades 5–8.
- **Five parts:** sound awareness (3 items), word reading (8 items, real + nonsense), common words (6), one-minute fluency passage, and spelling (6 dictated words).
- **Parent-assisted scoring:** the child reads/types; the parent records correct/incorrect. This is deliberate for the prototype: speech recognition is not built.
- **Fluency:** 60-second timer, words-correct and miscue entries.
- **Report states:** track, moderate, more noticeable, and inconclusive, with descriptive item counts and a pilot-only pattern rule.
- **Report:** what we saw, what it may mean, what it does not mean, next steps, a copyable school paragraph, home routine, progress guidance, and a note to the child.
- **Practice:** a three-item sample and a waitlist form (no payment or backend).
- **Print:** print/save as PDF styling.
- **Start over**, localStorage persistence, and debug URLs:
  - `?demo=pass`
  - `?demo=fail`
  - `?demo=moderate`
  - `?demo=inconclusive`

## What is not built

- Speech recognition or automatic scoring.
- Norms, cut scores, or clinical validation.
- Accounts, payments, a backend, or teacher/district dashboards.
- Audio instructions (instructions are text; a real product should add audio).
- Legal/IEP/504 workflow automation.
- Full 5–8 form content review; Form B is a draft for specialist review.

## Before any real use

Have a reading specialist review the items, administration rules, scoring, and report language. Add audio instructions and a proper consent/data-flow review. Then run the parent pilot and revise based on comprehension and follow-through, not just completion.
