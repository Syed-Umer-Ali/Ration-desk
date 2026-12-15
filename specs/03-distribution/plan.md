# Plan: Distribution day

- Spec: specs/03-distribution/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Build `distribute(cnic, date)` inside `createRationDesk()` in `lib/ration-desk.ts`. It checks in the spec's order: registered, eligible, not already served this month, valid date, enough stock for every item. Only after every check passes does it take the stock, increase the slip counter and save a ration record. Refusals return before any of that, so stock and slip numbers do not change. The package table and helper built in Feature 2 are used here. The distribution page is a client component that loads the desk from `localStorage`, calls `distribute()`, saves after success, and shows the slip or the error plus the current stock and low-stock warning.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | Builds `distribute()` and small date/slip helpers; leaves `getMonthlyReport()` as "Not built yet" |
| tests/03-distribution.test.ts | new | Tests for R13-a to R13-d and R16 to R21 |
| app/distribution/page.tsx | new | Distribution screen: CNIC, date, Give ration button, slip, refusal message, stock and low-stock warning |
| app/page.tsx | changed | Home menu link to Distribution |
| app/families/page.tsx, app/stock/page.tsx | changed | Add Distribution link to the menu |

## 3. Data
```
rations: [
  { slip: "R-0001", cnic: "42101-1234567-1", date: "2026-12-14",
    package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 } }
],
lastSlip: 1
```
`rations` and `lastSlip` are already part of the saved desk data (`getData()` / `createRationDesk(saved)`), so they stay after refresh.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| distribute(cnic, date) | CNIC and date "YYYY-MM-DD" | `{ ok: true, slip, package }` or `{ ok: false, error }` | R13, R16, R17, R18, R19, R20, R21 |
| isValidDate(date) (helper) | date string | true when it is a real YYYY-MM-DD date | edge case |
| formatSlip(number) (helper) | slip counter | "R-0001" style slip number | R21 |
| getPackage(members) (built in Feature 2) | members | copy of the Small or Large package | R13, R19 |

## 5. Screens
- `app/distribution/page.tsx` ("/distribution"): a menu, then a CNIC box, a date box (today by default) and a "Give ration" button.
- On success: a slip showing slip number, family name, masked CNIC (R9), area, date, package size (Small or Large) and the 5 amounts.
- On refusal: the reason in simple words (not registered, not eligible, under review, already received this month, not enough stock, invalid date).
- Below: current stock table and the low-stock warning, both updated after every ration, and saved to `localStorage` so the next page sees the same stock.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R13-a: family of 1 gets the Small package | R13-a | tests/03-distribution.test.ts |
| R13-b: family of 4 gets the Small package | R13-b | tests/03-distribution.test.ts |
| R13-c: family of 5 gets the Large package | R13-c | tests/03-distribution.test.ts |
| R13-d: family of 20 gets the Large package | R13-d | tests/03-distribution.test.ts |
| R16-a: review family is refused and nothing changes | R16-a | tests/03-distribution.test.ts |
| R16-b: not eligible family is refused and nothing changes | R16-b | tests/03-distribution.test.ts |
| R17-a: unregistered CNIC is refused and nothing changes | R17-a | tests/03-distribution.test.ts |
| R18-a: second ration in the same month is refused | R18-a | tests/03-distribution.test.ts |
| R18-b: 31 December then 1 January is allowed | R18-b | tests/03-distribution.test.ts |
| R18-c: an earlier date in a different month is allowed | R18-c | tests/03-distribution.test.ts |
| R19-a: family of 4 gets the Small package | R19-a | tests/03-distribution.test.ts |
| R19-b: family of 5 gets the Large package | R19-b | tests/03-distribution.test.ts |
| R19-c: one item short refuses and changes nothing | R19-c | tests/03-distribution.test.ts |
| R19-d: stock exactly enough is accepted and becomes 0 | R19-d | tests/03-distribution.test.ts |
| R19-e: short rice refuses and no item or slip is used | R19-e | tests/03-distribution.test.ts |
| R20-a: giving ration reduces stock by the Small package | R20-a | tests/03-distribution.test.ts |
| R20-b: giving ration reduces stock by the Large package | R20-b | tests/03-distribution.test.ts |
| R21-a: a successful ration returns a slip and package | R21-a | tests/03-distribution.test.ts |
| R21-b: two families get different slip numbers | R21-b | tests/03-distribution.test.ts |
| R21-c: refused tries do not use a slip number | R21-c | tests/03-distribution.test.ts |
| R21-d: the next family in the same month gets the next slip number | R21-d | tests/03-distribution.test.ts |
| Edge: an invalid date like 2026-13-40 is refused and changes nothing | Edge cases | tests/03-distribution.test.ts |
| Edge: first failing check is reported (unregistered CNIC with no stock says not registered) | Edge cases | tests/03-distribution.test.ts |

## 7. Risks
- Month comparison: compare the first 7 characters of the date (`"2026-12"`) with the stored ration dates, so 2026-12-31 and 2027-01-01 are different months.
- Do not touch anything before all checks pass: gather the package, check each item, and only then subtract from stock, add the ration and increase `lastSlip`.
- Date validation: check the format and that the date is a real calendar date, not just `new Date(date)` which accepts some wrong strings.
- The slip shown on the page must use `maskCnic` for the CNIC, never the full CNIC.
