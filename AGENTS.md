# AGENTS.md: rules for AI in this project

## 1. About the project
Ration Desk is a web app for a welfare desk in Karachi. Volunteers register families, add stock, give monthly ration and see a monthly report. A supervisor checks the "review" cases.

## 2. Tech and folders
- Next.js (App Router) with TypeScript. Tests with Vitest.
- `app/`: pages and screens only. One folder per page.
- `lib/ration-desk.ts`: business rules only (checks, calculations, data). No React, no localStorage, no database code.
- `tests/`: one test file per feature, plus `setup.test.ts`.
- `specs/`: for each feature a folder with `spec.md`, `plan.md` and `tasks.md`.

## 3. Commands
- Install: `npm install`
- Run the app: `npm run dev`, then open http://localhost:3000
- Run tests: `npm test`
- Check the build: `npm run build`

## 4. How we work
- Read `AGENTS.md`, `CLIENT-BRIEF.md` and the feature's `spec.md`, `plan.md`, `tasks.md` before every task.
- Do one task at a time, then stop and tell the user how to check it.
- Files first, then tests, then code. Never write feature code before its spec, plan and tasks are committed.
- If a rule is missing or unclear, ask. Do not guess.
- Do not add anything the client did not ask for.

## 5. Code rules
- Keep all business rules in `lib/ration-desk.ts`. Pages in `app/` only call those functions and show results.
- Never change the function names, inputs or outputs in `lib/ration-desk.ts`. Build the insides only.
- Keep functions small with clear names. No new libraries without asking the user.
- Every action returns `{ ok: true, ... }` or `{ ok: false, error: "clear message" }`. Error messages are short and in simple words.
- Each desk created by `createRationDesk()` keeps its own data. No shared global variables.

## 6. Testing rules
- Every acceptance criterion in the spec has a test named with its ID, like `R8-a: ...`.
- Write tests before the code and run them first. New tests must fail until the code is built.
- Never delete a test, add `.skip` or `.only`, or change the expected answer just to make a test pass.
- Every rule gets tests for the normal case and for the limits (at, just below, just above).
- Refusals must be tested to show that nothing changed.

## 7. Git rules
- Never commit straight to `main`. One branch per feature: `feature/01-families`, `feature/02-stock`, `feature/03-distribution`, `feature/04-report`.
- Everything goes into `main` through a pull request.
- Commit after every task with a short clear message.
- Run `npm test` and `npm run build` before pushing. Never push when they fail.

## 8. Safety and data
- Made-up names, CNICs and phone numbers only. Never use real people's details.
- Never show a full CNIC on the screen. Always show it masked with `maskCnic`.
- No secrets, passwords or `.env.local` in the repository. Secrets go only in `.env.local` and Vercel settings.
- Ask the user before installing a package or deleting a file.
- Save data in the browser only through `getData()` and `createRationDesk(saved)`.

## 9. A task is done when
- `npm test` passes and `npm run build` succeeds.
- The task is ticked in `tasks.md`.
- The spec, plan, tasks and code still agree with each other.

## 10. Function names (do not change)
The lead's tests use these. They are written in `lib/ration-desk.ts`.
- Keep every name, input and output in `lib/ration-desk.ts`. Build the insides only.
- `lib/ration-desk.ts` holds the rules only. No React, no localStorage, no database code in it.
- If a change card adds a new input, add it to `lib/ration-desk.ts` and to this list.
- Added in Feature 4: `reportToCsv(month, report)` turns a `MonthlyReport` into CSV text (R26).
- Added in Level 2 (Feature 5, R27 and R28): `lib/ration-desk.ts` still holds rules only and has no database code. `db/schema.sql` holds the tables (safe to run twice), `lib/db-map.ts` maps database rows to the rules' data, `lib/db.ts` is the server-only Neon connection with transactions, and `app/actions.ts` holds the server actions the screens call. Screens never use localStorage any more; the real `DATABASE_URL` lives only in `.env.local` and Vercel settings.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
