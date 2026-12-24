# Advanced SQL Puzzles — SQL Quiz

An interactive quiz for exploring SQL, relational theory, database design, and SQL Server concepts. The question bank contains **212 questions across 17 topics**, with explanations to help you understand the reasoning behind each answer.

## Take the quiz

**[Start the SQL Quiz](https://smpetersgithub.github.io/AdvancedSQLPuzzles/Quiz/)**

The quiz runs in your browser. No account, Python installation, or database connection is required.

## How it works

1. Select the topics you want to practice.
2. Choose 10, 20, 50, 100, or all available questions. If your selected topics contain fewer questions, the quiz uses the available questions.
3. Choose a mode:
   - **Practice:** Check each answer and read its explanation as you go.
   - **Test yourself:** Answer the questions first, then review your results and explanations at the end.
4. Review your overall score and results by topic. Retry missed questions or start another quiz.

Questions and answer choices are randomized. Some questions have one correct answer; others ask you to select all that apply. Each question is worth one point. Multiple-answer questions require every correct choice and no incorrect choices for credit. Unanswered questions count as incorrect.

When browser storage is available, your progress is saved so you can return to the same attempt on that browser and device.

## Topics

| Topic | Coverage |
|---|---|
| Transactions and ACID | Atomicity, consistency, isolation, durability, concurrency, and savepoints |
| Database architecture | Conceptual and logical modeling, domains, entities, and relationships |
| Cursors | Cursor operations, lifecycle, and dialect-specific behavior |
| Dependencies | Functional, partial, trivial, and multivalued dependencies |
| Data warehousing | Star and snowflake schemas, dimensions, integration, and analytical processing |
| Joins | Matching and preserved rows, self-joins, semi-joins, anti-joins, and subqueries |
| Keys | Candidate, primary, composite, natural, surrogate, and superkeys |
| Logic | Three-valued logic, De Morgan's laws, relational division, and gaps and islands |
| Normal forms | Normalization, dependencies, and data anomalies |
| NULL | Comparisons, aggregates, set operations, and existence tests |
| Optimization | Indexes, join algorithms, parallelism, and query processing |
| Database fundamentals | Storage structures, collations, and relational DBMS concepts |
| Referential integrity | Foreign keys, cascading actions, and self-referencing relationships |
| Relational model | Relations, tuples, attributes, relational operations, and SQL history |
| Routines | Functions, stored procedures, parameters, ranking functions, and triggers |
| SQL syntax | Expressions, logical processing, views, and window functions |
| Table types | Table expressions, temporary tables, table variables, and related objects |

## SQL dialects and assumptions

Many examples use Microsoft SQL Server. Other questions cover general SQL concepts, relational theory, Oracle PL/SQL, MySQL, or IBM Db2. Each question identifies its applicable context where implementation differences matter.

Read the stated keys, dependencies, nullability, and other assumptions carefully. A property that happens to hold in a small sample is not necessarily a rule for every valid database state. Unless a query specifies an output order, focus on its returned rows and duplicates rather than their displayed order.

The SQL examples are presented for interpretation; the quiz does not execute them against a database.

## Files

The published quiz uses this layout inside the repository's capitalized `Quiz` folder:

```text
Quiz/
├── README.md
├── index.html
├── app.js
├── quiz-core.mjs
├── styles.css
├── favicon.svg
├── data/
│   └── questions.json
├── tools/
│   └── manage_quiz.py
└── tests/
```

The HTML, JavaScript, CSS, and JSON files power the quiz. The `tools` and `tests` folders are authoring resources and are not required by visitors.

## Question bank

All questions are stored in **[data/questions.json](data/questions.json)**. Each question includes a stable ID, category, topic, dialect, prompt, answer choices, correct answer IDs, and explanation. Questions can also include SQL contexts and data tables.

The application assigns display letters after shuffling the choices. The IDs in the JSON remain stable for grading, so the correct answer's displayed letter can change between attempts.

To update a question, edit the JSON and verify its wording, assumptions, answer choices, and explanation together. From inside the `Quiz` directory, the optional Python tool can validate the bank and refresh its content revision:

```sh
python tools/manage_quiz.py --bank data/questions.json refresh
python tools/manage_quiz.py --bank data/questions.json validate
python tools/manage_quiz.py --bank data/questions.json summary
```

Refreshing the revision prevents an older saved attempt from being restored against changed question content. The validator checks the file structure and answer references; SQL accuracy still requires review. Commit the updated JSON to the GitHub Pages publishing branch to publish the changes.

## Privacy and use

The quiz does not require a login or send answers and scores to an application server. Progress is kept in browser storage when available and is not synchronized across devices. GitHub Pages hosts the website and has its own platform policies.

This is a learning and self-assessment tool. Its answer key is included in the public JSON, and scores are not a certification or a remotely proctored assessment.

## Feedback

Found an incorrect answer, unclear question, or SQL issue? Open an **[issue](https://github.com/smpetersgithub/AdvancedSQLPuzzles/issues)** or start a **[discussion](https://github.com/smpetersgithub/AdvancedSQLPuzzles/discussions)**. Include the question ID, applicable database system, and a short explanation or reproducible example.

## About

Created by **Scott Peters** as part of [Advanced SQL Puzzles](https://advancedsqlpuzzles.com/).

Explore the [main repository](https://github.com/smpetersgithub/AdvancedSQLPuzzles) for more SQL puzzles and database articles.
