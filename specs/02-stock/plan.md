# Plan: Stock

- Spec: specs/02-stock/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Build `addStock()`, `getStock()` and `getLowStockItems()` inside `createRationDesk()` in `lib/ration-desk.ts`. `addStock()` checks the item and quantity first and only then changes the stock, so a refused entry changes nothing. Low stock is a constant level (10) and `getLowStockItems()` returns the items in the fixed item order. The package amounts for R13 are kept as internal constants and one small helper in the same file, ready for `distribute()` in Feature 3; the R13 tests are written in Feature 3 because that is where a package is handed out. The stock page is a client component that loads the desk from `localStorage` and saves after every accepted stock entry.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | Builds `addStock`, `getStock`, `getLowStockItems`; adds the internal package table and package helper for R13 |
| tests/02-stock.test.ts | new | Tests for R11, R12, R14, R15 |
| app/stock/page.tsx | new | Stock screen: add stock form, stock table with units, low stock warning, package table |
| app/page.tsx | changed | Home menu link to Stock |
| app/globals.css | changed | Styles for the stock form, tables and warning if needed |

## 3. Data
```
stock: { flour: 0, rice: 50, sugar: 0, oil: 0, daal: 0 }
```
The stock lives in the same saved desk data (`getData()` / `createRationDesk(saved)`) as the families. When a stock entry is accepted, the new amount is saved in `localStorage` with the rest of the desk.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| addStock(item, quantity) | item name, quantity | `{ ok: true }` or `{ ok: false, error }` | R12, R15 |
| getStock() | nothing | a copy of `{ flour, rice, sugar, oil, daal }` | R11, R15 |
| getLowStockItems() | nothing | items with stock 10 or less, in item order | R14 |
| getPackage(members) (internal) | family members | Small or Large package amounts | R13 |

## 5. Screens
- `app/stock/page.tsx` ("/stock"): a menu, then a form with an item list (the 5 items) and quantity, and an "Add stock" button.
- After adding: a clear success message, or the clear error message when refused.
- A table with the current amount of each item and its unit: flour (kg), rice (kg), sugar (kg), oil (litres), daal (kg).
- A clear warning box that names every item that is running low (for example "Running low: flour, oil").
- The two packages shown in a table: Small (1 to 4 members) and Large (5 or more members) with the 5 amounts.
- Data is loaded from `localStorage` on page open and saved after every accepted entry, so it stays after refresh.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R11-a: a new desk has 0 of every item | R11-a | tests/02-stock.test.ts |
| R12-a: adding 50 of rice is accepted | R12-a | tests/02-stock.test.ts |
| R12-b: adding 0 is refused and changes nothing | R12-b | tests/02-stock.test.ts |
| R12-c: adding -5 is refused and changes nothing | R12-c | tests/02-stock.test.ts |
| R12-d: adding 2.5 is refused and changes nothing | R12-d | tests/02-stock.test.ts |
| R12-e: unknown item "ghee" is refused and changes nothing | R12-e | tests/02-stock.test.ts |
| R12-f: adding stock adds to the existing amount | R12-f | tests/02-stock.test.ts |
| R12-g: each of the five items can receive stock | R12-g | tests/02-stock.test.ts |
| R13-a: family of 1 gets the Small package | R13-a | tests/03-distribution.test.ts (Feature 3) |
| R13-b: family of 4 gets the Small package | R13-b | tests/03-distribution.test.ts (Feature 3) |
| R13-c: family of 5 gets the Large package | R13-c | tests/03-distribution.test.ts (Feature 3) |
| R13-d: family of 20 gets the Large package | R13-d | tests/03-distribution.test.ts (Feature 3) |
| R14-a: empty stock shows all five items low | R14-a | tests/02-stock.test.ts |
| R14-b: exactly 10 is low | R14-b | tests/02-stock.test.ts |
| R14-c: 11 is not low | R14-c | tests/02-stock.test.ts |
| R14-d: only the low items are listed, in item order | R14-d | tests/02-stock.test.ts |
| R14-e: adding stock above 10 removes the item from the low list | R14-e | tests/02-stock.test.ts |
| R15-a: refused entries leave stock at 0, never negative | R15-a | tests/02-stock.test.ts |
| R15-b: stock is never negative after a refused entry | R15-b | tests/02-stock.test.ts |

## 7. Risks
- Off-by-one at the low level: the check is `stock <= 10`, so 10 is low and 11 is not.
- Item names are case sensitive and must be one of the five exact names; use the existing `isItem` helper.
- Decimals: use `Number.isInteger(quantity)` and `quantity > 0`, so 2.5, 0 and -5 are all refused.
- `getStock()` returns a copy so the page cannot change the desk's stock by mistake.
