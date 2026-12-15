# Plan: Families

- Spec: specs/01-families/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Build the family rules as small functions inside `createRationDesk()` in `lib/ration-desk.ts`, with no React or storage code there. `registerFamily()` checks every field first, and only when everything is valid saves the family with its status. A small helper `checkFamily()` validates the input and returns the first clear error message. The families page is a client component that keeps one desk in memory, loads saved data from `localStorage` inside `useEffect`, and saves again after every successful registration.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | Builds `maskCnic`, `createRationDesk`, `registerFamily`, `getFamily`, `getData` (inside data shape for later features) |
| tests/01-families.test.ts | new | Tests for R1 to R10 |
| app/families/page.tsx | new | Families screen: form, status message, families list |
| app/page.tsx | changed | Home page with menu link to Families |
| app/globals.css | changed | Simple styles for the menu, form, table and messages |

## 3. Data
```
{
  families: [
    { name: "Rashid Ali", cnic: "42101-1234567-1", phone: "03001234567",
      area: "Orangi", members: 5, income: 40000, status: "eligible" }
  ],
  stock: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 },
  rations: [],
  lastSlip: 0
}
```
`getData()` returns this object (a copy). `createRationDesk(saved)` loads from it, or starts with empty families, zero stock, no rations and `lastSlip: 0`. Each desk keeps its own data.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| maskCnic(cnic) | CNIC string | masked string like "42101-*******-1" | R9 |
| createRationDesk(saved?) | saved data or nothing | a RationDesk with its own data | all |
| registerFamily(input) | FamilyInput | `{ ok: true, status }` or `{ ok: false, error }` | R1, R2, R3, R4, R5, R6, R7, R8, R10 |
| getFamily(cnic) | CNIC string | the saved Family or `undefined` | R7, R10 |
| getData() | nothing | DeskData with all saved data | all |
| addStock, getStock, getLowStockItems, distribute, getMonthlyReport | contract inputs | Contract outputs | kept as "Not built yet" until their feature |

## 5. Screens
- `app/families/page.tsx` ("/families"): a small menu, then a form with name, CNIC, phone, area (list of the 5 areas), members, monthly income and a Register button.
- After Register: the status (eligible, review or not eligible) in a clear message, or the clear error message when refused.
- A list (table) of registered families: name, masked CNIC, area, members, status.
- Data is saved in `localStorage` after every successful registration and loaded on page open, so it stays after refresh.
- Home page `/` shows the app name and a menu with links to the pages.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R1-a: empty name is refused and nothing is saved | R1-a | tests/01-families.test.ts |
| R1-b: name with only spaces is refused | R1-b | tests/01-families.test.ts |
| R1-c: valid family is saved with status eligible | R1-c | tests/01-families.test.ts |
| R2-a: CNIC 42101-1234567-1 is accepted | R2-a | tests/01-families.test.ts |
| R2-b: CNIC without dashes is refused | R2-b | tests/01-families.test.ts |
| R2-c: CNIC with 4 digits in first part is refused | R2-c | tests/01-families.test.ts |
| R2-d: CNIC with 6 digits in middle part is refused | R2-d | tests/01-families.test.ts |
| R2-e: CNIC with spaces instead of dashes is refused | R2-e | tests/01-families.test.ts |
| R3-a: phone with 10 digits is refused | R3-a | tests/01-families.test.ts |
| R3-b: phone with 12 digits is refused | R3-b | tests/01-families.test.ts |
| R3-c: phone not starting with 03 is refused | R3-c | tests/01-families.test.ts |
| R3-d: valid phone 03001234567 is accepted | R3-d | tests/01-families.test.ts |
| R3-e: phone with a letter is refused | R3-e | tests/01-families.test.ts |
| R4-a: unknown area is refused | R4-a | tests/01-families.test.ts |
| R4-b: all five areas are accepted | R4-b | tests/01-families.test.ts |
| R5-a: 1 member is accepted | R5-a | tests/01-families.test.ts |
| R5-b: 20 members is accepted | R5-b | tests/01-families.test.ts |
| R5-c: 0 members is refused | R5-c | tests/01-families.test.ts |
| R5-d: 21 members is refused | R5-d | tests/01-families.test.ts |
| R5-e: 2.5 members is refused | R5-e | tests/01-families.test.ts |
| R6-a: income 0 is accepted as eligible | R6-a | tests/01-families.test.ts |
| R6-b: negative income is refused | R6-b | tests/01-families.test.ts |
| R6-c: income 25000.5 is refused | R6-c | tests/01-families.test.ts |
| R7-a: same CNIC cannot be registered twice | R7-a | tests/01-families.test.ts |
| R8-a: exactly 8000 per person is eligible | R8-a | tests/01-families.test.ts |
| R8-b: 8000.25 per person is review | R8-b | tests/01-families.test.ts |
| R8-c: exactly 12000 per person is review | R8-c | tests/01-families.test.ts |
| R8-d: 12001 per person is not eligible | R8-d | tests/01-families.test.ts |
| R8-e: 32000 for 4 members is eligible | R8-e | tests/01-families.test.ts |
| R8-f: 25000 per person is not eligible | R8-f | tests/01-families.test.ts |
| R9-a: CNIC 42101-1234567-1 is masked | R9-a | tests/01-families.test.ts |
| R9-b: CNIC 35202-7654321-9 is masked | R9-b | tests/01-families.test.ts |
| R10-a: refused registration saves nothing | R10-a | tests/01-families.test.ts |
| R10-b: refusal does not change an existing family | R10-b | tests/01-families.test.ts |
| R10-c: refusal returns a clear error message | R10-c | tests/01-families.test.ts |

## 7. Risks
- Per-person income with fractions: use `income <= 8000 * members` and `income <= 12000 * members` instead of dividing, so there is no rounding problem.
- Spaces around input: trim name, CNIC and phone before checking and saving, and use the trimmed CNIC for duplicate checks.
- Shared data between desks: keep all data inside each `createRationDesk()` closure and return copies from `getData()` and `getStock()`.
- Hydration error: `localStorage` is only read inside `useEffect` in a `"use client"` page.
