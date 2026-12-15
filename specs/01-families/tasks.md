# Tasks: Families

- Plan: specs/01-families/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [x] 1 (R1 to R10): Write all tests from the test plan in tests/01-families.test.ts, named with their IDs | Files: tests/01-families.test.ts | Done when: `npm test` runs and all new tests fail with "Not built yet"
- [x] 2 (R1, R2, R3, R4, R10): Build maskCnic(), createRationDesk(), getFamily(), getData() and the name, CNIC, phone and area checks in registerFamily() | Files: lib/ration-desk.ts | Done when: tests R1-a to R4-b and R9-a to R9-b pass
- [x] 3 (R5, R6, R7, R8, R10): Build the members, income, duplicate CNIC and status checks in registerFamily() | Files: lib/ration-desk.ts | Done when: all tests in tests/01-families.test.ts pass
- [x] 4 (R9, R10): Build the families screen with the form, status and error messages, the list with masked CNIC, and saving to localStorage | Files: app/families/page.tsx, app/page.tsx, app/globals.css | Done when: registering works by hand with made-up data, wrong input shows a clear message, and the list stays after refresh
- [x] Last: run `npm test` and `npm run build`, set the spec status to Done | Files: specs/01-families/spec.md | Done when: both are green
