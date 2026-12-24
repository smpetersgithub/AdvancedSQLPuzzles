# Advanced SQL Puzzles — interactive quiz

A browser-only quiz containing **212 reviewed questions across 17 topics**, based on Scott Peters's numbered question bank (id13–id224). It supports single-answer and select-all questions, practice/test modes, category selection, randomized question order, explanations, topic scores, review, retries, and optional progress saved in the visitor's browser.

No runtime server, Python installation, third-party scripts, account, or build step is needed for quiz takers. Python is used only by the author to maintain the JSON bank.

## Publish to your existing GitHub Pages site

Your configured source is **main / (root)**. Copy the **quiz folder**, including all its contents, to the root of `smpetersgithub/AdvancedSQLPuzzles`. The target structure is:

```text
AdvancedSQLPuzzles/
  readme.md                  # your existing repository file
  quiz/
    index.html
    app.js
    quiz-core.mjs
    styles.css
    favicon.svg
    data/
      questions.json
```

1. Open the repository's Code tab.
2. Select **Add file → Upload files**.
3. Drag the complete **quiz folder** from the extracted package into the upload area. Keep the folder structure.
4. Check that the file paths start with `quiz/`, then commit the upload to `main`.
5. Wait for the existing Pages deployment to finish (check Actions or Settings → Pages).
6. Open **https://smpetersgithub.github.io/AdvancedSQLPuzzles/quiz/**.

Do not replace the repository's existing `readme.md`, change your publishing source, or add a root `.nojekyll` file just for this quiz. These static files can coexist with the current Pages/Jekyll site. `tools/`, `tests/`, and this guide are optional authoring files; put the tools and tests at the repository root if you want to maintain and test them there.

This package does not itself upload or publish changes to GitHub.

## Link or embed in WordPress.com

The simplest option on any plan is a button or text link to:

```text
https://smpetersgithub.github.io/AdvancedSQLPuzzles/quiz/
```

If your WordPress.com plan and enabled hosting features permit custom iframes, insert a Custom HTML block with:

```html
<iframe
  src="https://smpetersgithub.github.io/AdvancedSQLPuzzles/quiz/?embed=1"
  title="Advanced SQL Puzzles interactive quiz"
  width="100%"
  height="1100"
  loading="lazy"
  style="border:0; display:block;">
</iframe>
<p><a href="https://smpetersgithub.github.io/AdvancedSQLPuzzles/quiz/"
      target="_blank" rel="noopener noreferrer">Open the quiz in a full page</a></p>
```

The embedded version has a more compact introduction. Long questions can scroll within the iframe. If WordPress removes the iframe, use the link/button instead. See [WordPress.com's code support](https://wordpress.com/support/code/).

## Preview locally

From this package/repository folder, run:

```sh
python -m http.server 8000
```

Open **http://localhost:8000/quiz/**. Opening `index.html` directly as a file will not reliably load the JSON because of browser fetch restrictions. This local command is only for the author; visitors use GitHub Pages.

## Maintain questions with Python

All question content lives in `quiz/data/questions.json`. Edit that file, then run:

```sh
python tools/manage_quiz.py refresh
python tools/manage_quiz.py validate
python tools/manage_quiz.py summary
```

`refresh` checks the edited questions and updates the bank revision, which prevents old browser sessions from being incorrectly restored after content changes. Then upload the updated JSON to the repository. Original text files and their filename answer letters are not read by the live quiz.

To add a question stored as one JSON object (or an array of objects):

```sh
python tools/manage_quiz.py add new-question.json
```

To export a spreadsheet-friendly copy for review:

```sh
python tools/manage_quiz.py export-csv quiz-review.csv
```

The tool checks structure and answer references; it cannot prove SQL correctness. Keep IDs stable, specify the DBMS/dialect, provide assumptions, and verify the intended answer when editing questions.

Example question:

```json
{
  "id": "sql-225",
  "legacyId": 225,
  "category": "NULL",
  "topic": "Row counting",
  "dialect": "SQL Server",
  "prompt": "Which aggregate counts every row?",
  "contexts": [],
  "tables": [],
  "choices": [
    {"id": "A", "text": "COUNT(*)"},
    {"id": "B", "text": "COUNT(NullableColumn)"}
  ],
  "correctAnswers": ["A"],
  "explanation": "COUNT(*) counts rows. COUNT(expression) ignores null expression values.",
  "source": "New authored question"
}
```

Put two or more IDs in `correctAnswers` for select-all questions. Full credit requires selecting exactly that set. One point is awarded per question, including multi-answer questions; skipped questions count as incorrect. Both questions and answer choices are shuffled. The choice order stays fixed throughout an attempt and its saved progress. On-screen letters are assigned to the shuffled order; internal JSON answer IDs remain stable for grading.

SQL/code contexts are literal text. Backticks within prompts, choices, and explanations display inline code. Structured tables use `caption`, `columns`, and `rows`; use JSON `null` for a null table cell. Do not put HTML into question fields.

## Content corrections and scope

The numbered bank has been converted to text/SQL contexts and newly authored choices using the review feedback. It corrects the superkey, 2NF/BCNF, normalization, NOT IN, UNION ALL, scalar-subquery, view-update, and running-total issues; fixes invalid SQL examples; and supplies explicit constraints and dialects where needed. Original filename answer letters are provenance only and may differ from the new JSON keys. The two id195 source versions become one question.

The unkeyed DP-300 file and Misc drafts are not included in the live quiz: the 212-question numbered bank is the starting scope. The original quiz text files and images have not been modified. Screenshots are not needed by the quiz.

## Privacy and limits

- No analytics, submissions, login, cookies, external font services, or tracking scripts are added by the quiz. GitHub's hosting has its own platform logging/policies.
- Quiz answers and progress are stored only in browser local storage when available. Progress is browser/device-specific; private browsing or iframe restrictions can disable persistence without preventing the quiz from working.
- This is a learning quiz. Its public JSON includes the answer key, so it is not a secure examination platform. Centrally recorded grades, accounts, certificates, or private answer keys require a separate backend.
- The Content Security Policy permits only local resources, blocks inline script and unsafe HTML execution, and allows the site to be embedded. Authored content is rendered using DOM text nodes.

## Run the automated checks

```sh
python tools/manage_quiz.py validate
node --test tests/quiz.test.mjs tests/quiz-ui.test.mjs
```

The checks cover bank integrity, topic filtering, exact-set scoring, skipped answers, score breakdowns, shuffled question/answer selection, and saved-state validation. In-memory DOM smoke tests exercise the actual app's practice, test, resume, results, retry, storage-failure, and loading-error paths without browser or network access. They do not verify live-browser visual layout or execute SQL in SQL Server, Oracle, or MySQL.
