# Tasks: Monthly report

- Plan: specs/04-report/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [ ] 1 (R22 to R26): Write tests for the monthly report and CSV in tests/04-report.test.ts from the test plan | Files: tests/04-report.test.ts | Done when: `npm test` runs and all new report tests fail with "Not built yet"
- [ ] 2 (R22 to R25): Build getMonthlyReport() with familiesServed, byArea, stockUsed and notServed (only the chosen month, eligible families in registration order) | Files: lib/ration-desk.ts | Done when: tests R22-a to R25-d pass and old tests stay green
- [ ] 3 (R26): Build reportToCsv(month, report) with the exact rows from R26 and add it to AGENTS.md section 10 | Files: lib/ration-desk.ts, AGENTS.md | Done when: tests R26-a, R26-b and the edge-case tests pass
- [ ] 4 (R22 to R26): Build the report screen with a month picker, families served, by-area table, stock used table, not-served list with masked CNIC and Download CSV button; add Report link to the menu on every page | Files: app/report/page.tsx, app/page.tsx, app/families/page.tsx, app/stock/page.tsx, app/distribution/page.tsx | Done when: the report works by hand for a made-up month, another month shows 0, the list shows name and masked CNIC, and the downloaded CSV opens in Excel with the same numbers
- [ ] Last: run `npm test` and `npm run build`, set the spec status to Done | Files: specs/04-report/spec.md | Done when: both are green
