# Plan: Real database (Level 2)

- Spec: specs/05-database/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Keep every rule in `lib/ration-desk.ts` untouched and pure, so all existing tests need no database. Add a server-only connection file that talks to Neon Postgres only inside functions, and a pure mapping file (rows to/from the app's own types) that is tested with no connection. Save through server actions: load the rows, call the existing rules, then write inside one transaction (row locks on the stock rows and the slip counter). Pages stop using localStorage and call the server actions instead.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| `specs/05-database/spec.md`, `plan.md`, `tasks.md` | New | Spec, plan and tasks |
| `db/schema.sql` | New | Makes the 4 tables, safe to run twice |
| `.env.example` | Changed | `DATABASE_URL=` placeholder with a short comment (no secret) |
| `lib/db-map.ts` | New | Pure rows <-> app types, slip value and the no-write refusal plan |
| `lib/db.ts` | New | Server-only Neon connection, queries and transactions |
| `app/actions.ts` | New | Server actions for families, stock, distribution and report |
| `app/families/page.tsx` | Changed | Families screen reads/writes the database |
| `app/stock/page.tsx` | Changed | Stock screen reads/writes the database |
| `app/distribution/page.tsx` | Changed | Distribution reads stock, rules result and slip number from the database |
| `app/report/page.tsx` | Changed | Report and CSV read families and rations from the database |
| `tests/05-database.test.ts` | New | Tests R27-c, R27-d, R28-c, R28-d (pure mapping, no database) |
| `AGENTS.md` | Changed | Section 10: database files and rules |
| `package.json`, `package-lock.json` | Changed | `@neondatabase/serverless` dependency |
| `README.md` | Changed | Level 2 ticked, database setup steps |

## 3. Data
Tables (each row is one record, never one big JSON text):
- `families`: `id` (auto, keeps registration order), `cnic` (unique key), `name`, `phone`, `area`, `members`, `income`, `status`
- `stock`: `item` (key: flour, rice, sugar, oil, daal), `amount`
- `rations`: `slip` (key), `cnic` (references families), `ration_date`, `month`, `size` (Small or Large), `flour`, `rice`, `sugar`, `oil`, `daal`; one row per family per month (`unique (cnic, month)`)
- `counters`: `name` (key), `value`; the row `('next_slip', 1)` means the next slip is R-0001

Example ration row: `('R-0001', '42101-1234567-1', '2026-12-14', '2026-12', 'Small', 10, 5, 2, 2, 2)`.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| `familyToRow` / `familyFromRow` | `Family` / database row | row / `Family` | R27 |
| `stockRowsToStock` / `stockToRows` | stock rows / stock | stock / rows | R27 |
| `rationToRow` | slip, cnic, date, package | ration row | R27 |
| `rowToRation` | ration row | cnic, date, slip, package | R27 |
| `deskDataFromRows` | family, stock and ration rows + next slip number | saved desk data (as `getData()`) | R27-c, R27-d |
| `nextSlipValue` | next counter value | formatted slip (`R-0001`) and next counter | R27-d, R28-d |
| `planDistribution` | rules result + stock + counter | writes, or refusal with 0 writes | R28-c |
| `isUniqueViolation` / `DB_DOWN_MESSAGE` | thrown error / nothing | duplicate check / safe message | R28-a, R28-b, R28-d |
| `withDatabase` / `withTransaction` | work function | result of the work, commit or rollback | R27, R28 |

## 5. Screens
No new buttons or fields. The same 4 screens keep their forms, tables, messages and CSV download, but Register/Add/Give/Report read and write the database through server actions. When the database is unreachable a clear message appears, the form stays filled and nothing is saved. The browser store is no longer read or written.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| `"R27-c: rules and mapping work with no database"` | R27-c | `tests/05-database.test.ts` |
| `"R27-d: empty rows give an empty report and slip R-0001"` | R27-d | `tests/05-database.test.ts` |
| `"R28-c: a refused distribution plans no writes"` | R28-c | `tests/05-database.test.ts` |
| `"R28-d: two rations take R-0001 then R-0002 from the counter"` | R28-d | `tests/05-database.test.ts` |
| `"Edge: row round trips keep the family, stock and ration the same"` | R27-a, R27-b | `tests/05-database.test.ts` |

## 7. Risks
- CI and Vercel preview builds have no `DATABASE_URL`: connect only inside functions, tests import only pure files, and the build must not touch the database.
- Importing the database file into a client page: pages stay client components that only call server actions from `app/actions.ts`; `lib/db.ts` is imported only by server actions.
- Two devices giving ration at the same time: row lock the counter and the stock rows inside one transaction, re-check the month inside that lock, and let the unique key on `(cnic, month)` be the last guard.
- Free database sleeps: first click after a pause is slower; tests do not use the live database.
- Secrets: only `.env.local` (git-ignored) and Vercel environment variables; `.env.example` holds an empty placeholder.
- Registration order: a new `id` column (added with `ADD COLUMN IF NOT EXISTS` so the SQL stays safe to run twice) keeps families in the order they were registered.
