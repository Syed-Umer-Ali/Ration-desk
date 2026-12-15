# Tasks: Stock

- Plan: specs/02-stock/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [ ] 1 (R11, R12, R14, R15): Write tests for stock in tests/02-stock.test.ts from the test plan (R13 tests come with Feature 3) | Files: tests/02-stock.test.ts | Done when: `npm test` runs and all new stock tests fail with "Not built yet"
- [ ] 2 (R11, R12, R13, R14, R15): Build addStock(), getStock(), getLowStockItems() and the internal package table and helper in createRationDesk() | Files: lib/ration-desk.ts | Done when: all tests in tests/02-stock.test.ts pass and old tests stay green
- [ ] 3 (R11 to R15): Build the stock screen with add stock form, stock table with units, low stock warning and package table; add Stock link to the home menu | Files: app/stock/page.tsx, app/page.tsx, app/globals.css | Done when: adding stock works by hand with made-up data, wrong quantities show a clear message, the warning names the low items and hides when stock is above 10, and stock stays after refresh
- [ ] Last: run `npm test` and `npm run build`, set the spec status to Done | Files: specs/02-stock/spec.md | Done when: both are green
