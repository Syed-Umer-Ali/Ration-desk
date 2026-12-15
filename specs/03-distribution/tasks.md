# Tasks: Distribution day

- Plan: specs/03-distribution/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [ ] 1 (R13, R16 to R21): Write tests for distribution in tests/03-distribution.test.ts from the test plan | Files: tests/03-distribution.test.ts | Done when: `npm test` runs and all new distribution tests fail with "Not built yet"
- [ ] 2 (R16 to R21): Build distribute() with the check order, date check, package check, stock reduction, ration record and slip numbers | Files: lib/ration-desk.ts | Done when: all tests in tests/03-distribution.test.ts pass and old tests stay green
- [ ] 3 (R9, R16 to R21): Build the distribution screen with CNIC, date (today by default), Give ration button, slip, refusal reason, current stock and low-stock warning; add Distribution links to the menu on every page | Files: app/distribution/page.tsx, app/page.tsx, app/families/page.tsx, app/stock/page.tsx | Done when: registering a made-up family, adding stock and giving ration works by hand, the slip shows masked CNIC and amounts, refusals show the reason, stock and warning update after each ration, and data stays after refresh
- [ ] Last: run `npm test` and `npm run build`, set the spec status to Done | Files: specs/03-distribution/spec.md | Done when: both are green
