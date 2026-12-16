# Tasks: Real database (Level 2)

- Plan: specs/05-database/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [x] 1 (R27-c, R27-d, R28-c, R28-d): Pure mapping and write-plan helpers, tests written first | Files: lib/db-map.ts, tests/05-database.test.ts | Done when: the new tests fail with "Not built yet" before the code, then pass and old tests stay green
- [x] 2 (R27, R27-e): Add the dependency, the schema SQL and the server-only connection with transactions; note the database files in AGENTS.md | Files: package.json, package-lock.json, db/schema.sql, .env.example, lib/db.ts, AGENTS.md | Done when: `npm run build` passes with no `DATABASE_URL` and the schema runs twice on Neon without errors
- [x] 3 (R27-a, R28-a): Server actions and the Families screen save to and load from the database, with a clear message when the database is down | Files: app/actions.ts, app/families/page.tsx | Done when: a family stays listed after clearing the browser data, and stopping the database shows the message with nothing saved
- [x] 4 (R27-b): Stock screen saves to and loads from the database | Files: app/actions.ts, app/stock/page.tsx | Done when: stock numbers stay after clearing the browser data
- [x] 5 (R27-b, R28-b, R28-c, R28-d): Distribution reads stock, rules and the slip counter from the database and writes in one transaction | Files: app/actions.ts, app/distribution/page.tsx, lib/db.ts | Done when: one ration and one slip per family per month, stock goes down by one package, a refusal writes nothing, and the slip is R-0001 for the first ration
- [x] 6 (R27-a, R27-d): Report screen and CSV load from the database | Files: app/actions.ts, app/report/page.tsx | Done when: the report matches the database by hand, another month shows 0, and an empty month shows an empty not-served list
- [x] 7 (R27, R28): Update README for Level 2 (setup steps and feature tick) | Files: README.md | Done when: the steps match how the app is actually run
- [x] Last: run `npm test` and `npm run build`, check the database by hand (data stays after clearing browser data, DB down message), set the spec status to Done | Files: specs/05-database/spec.md | Done when: both are green and both checks pass
