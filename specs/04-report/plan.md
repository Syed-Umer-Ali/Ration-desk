# Plan: Monthly report

- Spec: specs/04-report/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Build `getMonthlyReport(month)` inside `createRationDesk()` in `lib/ration-desk.ts`. It filters the saved rations by the first 7 characters of the ration date (`"2026-12"`), then calculates the four parts of the report: count of families served, counts by area (all 5 areas, starting at 0), stock used (all 5 items, starting at 0) and the CNICs of eligible families that are not in this month's rations, in registration order. Add a pure `reportToCsv(month, report)` function in the same file that turns a report into the CSV text from R26, so it can be tested. The report page is a client component: month picker, the four parts of the report, a Download CSV button that makes a file in the browser, and masked CNICs with family names.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | Builds `getMonthlyReport()`; adds exported `reportToCsv(month, report)` |
| tests/04-report.test.ts | new | Tests for R22 to R26 |
| app/report/page.tsx | new | Report screen: month picker, families served, by area table, stock used table, not-served list, Download CSV button |
| app/page.tsx, app/families/page.tsx, app/stock/page.tsx, app/distribution/page.tsx | changed | Add Report link to the menu on every page |
| AGENTS.md | changed | Add `reportToCsv` to section 10 (function names) |

## 3. Data
Reads the saved desk data; no new stored fields.
```
families: [ { name, cnic, phone, area, members, income, status } ]
rations:  [ { slip: "R-0001", cnic: "42101-1111111-1", date: "2026-12-10",
              package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 } } ]
```
Report example for 2026-12:
```
{ familiesServed: 2,
  byArea: { "Naya Nazimabad": 0, Orangi: 1, Korangi: 0, Lyari: 1, Malir: 0 },
  stockUsed: { flour: 30, rice: 15, sugar: 6, oil: 6, daal: 6 },
  notServed: ["42101-3333333-3"] }
```

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| getMonthlyReport(month) | month "YYYY-MM" | MonthlyReport: familiesServed, byArea, stockUsed, notServed | R22, R23, R24, R25 |
| reportToCsv(month, report) | month and MonthlyReport | CSV text for the file download | R26 |

## 5. Screens
- `app/report/page.tsx` ("/report"): a menu, then a month picker (defaults to the current month).
- "Families served" as a big number.
- A table by area with all 5 areas, even 0.
- A table of stock used with all 5 items, their unit and amount used, even 0.
- A list of eligible families not served this month: name and masked CNIC only. If nobody is missing, a friendly message says every eligible family got ration.
- A "Download CSV" button that downloads `ration-report-YYYY-MM.csv` with the same numbers, made with `reportToCsv()`.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R22-a: families served in a month | R22-a | tests/04-report.test.ts |
| R22-b: last month's rations do not count | R22-b | tests/04-report.test.ts |
| R22-c: a month with no rations has 0 families served | R22-c | tests/04-report.test.ts |
| R23-a: all five areas are shown with 0 | R23-a | tests/04-report.test.ts |
| R23-b: counts by area are correct | R23-b | tests/04-report.test.ts |
| R23-c: another month's area is not counted | R23-c | tests/04-report.test.ts |
| R24-a: stock used by a family of 4 | R24-a | tests/04-report.test.ts |
| R24-b: stock used by a family of 4 and a family of 5 | R24-b | tests/04-report.test.ts |
| R24-c: another month's stock is not counted | R24-c | tests/04-report.test.ts |
| R25-a: not served list in registration order | R25-a | tests/04-report.test.ts |
| R25-b: review and not eligible families are not listed | R25-b | tests/04-report.test.ts |
| R25-c: served in another month is still not served this month | R25-c | tests/04-report.test.ts |
| R25-d: no eligible families gives an empty list | R25-d | tests/04-report.test.ts |
| R26-a: CSV contains the report rows and numbers | R26-a | tests/04-report.test.ts |
| R26-b: CSV for a month with no rations | R26-b | tests/04-report.test.ts |
| Edge: a ration on the last day of the month counts for that month | Edge cases | tests/04-report.test.ts |
| Edge: an invalid month gives an empty report | Edge cases | tests/04-report.test.ts |

## 7. Risks
- Month matching must use the date string (`ration.date.slice(0, 7) === month`), not local dates, so time zones cannot move a ration to another month.
- Do not count last month's rations in any of the four parts.
- CNICs in the report data are full CNICs (the contract asks for them); the screen must mask them with `maskCnic` and never print the full CNIC.
- CSV: use `\r\n` line endings and escape values that contain commas or quotes, so Excel opens the file cleanly.
- The month picker and download use browser APIs (`URL.createObjectURL`), so they run only inside the `"use client"` page, never during the build.
