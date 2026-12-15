# Spec: Monthly report

- Feature: 04 Report (R22 to R26)
- Status: Checked

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
At the end of the month the desk does not know how many families it helped. A supervisor needs a monthly report: how many families got ration, which areas they came from, how much of each item was used, which eligible families did not get ration, and a CSV file that opens in Excel.

## 2. User stories
- As a supervisor, I want to pick a month and see how many families got ration, so that I know how many families we helped.
- As a supervisor, I want a table by area and a table of stock used, so that I can see where the help went and how much stock was spent.
- As a supervisor, I want the list of eligible families that did not get ration this month, so that we can follow up with them.
- As a supervisor, I want to download the report as a CSV file, so that I can open it in Excel and keep a copy.

## 3. Rules
- R22: The report shows how many families got ration in the chosen month.
- R23: The report shows how many families got ration in each of the 5 areas (Naya Nazimabad, Orangi, Korangi, Lyari, Malir). Every area is shown, even when its number is 0.
- R24: The report shows how much of each of the 5 items (flour, rice, sugar, oil, daal) was used in the chosen month. Every item is shown, even when it was 0.
- R25: The report lists the eligible families that did not get ration in the chosen month, in the order they were registered. Families with status "review" or "not eligible" are never in this list, and families that got ration in that month are not in it either.
- R26: The report can be downloaded as a CSV file that opens in Excel with the same numbers.

Only rations whose date is in the chosen month count. Rations from other months never count, for any part of the report. A month is written like "2026-12".

## 4. Acceptance criteria
- R22-a: Given two families of different areas got ration in 2026-12, when the report for 2026-12 is checked, then familiesServed is 2.
- R22-b: Given one family got ration in 2026-11 and another in 2026-12, when the report for 2026-12 is checked, then familiesServed is 1 (last month's ration does not count).
- R22-c: Given no ration was given in 2026-10, when the report for 2026-10 is checked, then familiesServed is 0.
- R23-a: Given no ration was given in a month, when the report is checked, then byArea has all five areas with 0: Naya Nazimabad, Orangi, Korangi, Lyari, Malir.
- R23-b: Given two families from Orangi, one from Lyari and none from the other areas got ration in 2026-12, when the report is checked, then byArea is Naya Nazimabad 0, Orangi 2, Korangi 0, Lyari 1, Malir 0.
- R23-c: Given one family got ration in 2026-11 in Malir and no family in 2026-12, when the report for 2026-12 is checked, then byArea has Malir 0.
- R24-a: Given a family of 4 got ration in 2026-12, when the report for 2026-12 is checked, then stockUsed is flour 10, rice 5, sugar 2, oil 2, daal 2.
- R24-b: Given a family of 4 and a family of 5 got ration in 2026-12, when the report for 2026-12 is checked, then stockUsed is flour 30, rice 15, sugar 6, oil 6, daal 6.
- R24-c: Given one family of 4 got ration in 2026-11 and none in 2026-12, when the report for 2026-12 is checked, then stockUsed is 0 for all five items.
- R25-a: Given eligible families A, B and C are registered in that order, only B got ration in 2026-12, when the report for 2026-12 is checked, then notServed is [A's CNIC, C's CNIC] in that order.
- R25-b: Given an eligible family, a review family and a not eligible family are registered and none got ration, when the report is checked, then notServed has only the eligible family's CNIC (review and not eligible are not listed).
- R25-c: Given an eligible family got ration in 2026-11 but not in 2026-12, when the report for 2026-12 is checked, then its CNIC is in notServed (not served this month).
- R25-d: Given no eligible family was registered, when the report is checked, then notServed is an empty list.
- R26-a: Given a report for 2026-12 with 2 families served (Orangi 1, Lyari 1), stock used and one family not served, when the CSV is made, then the CSV text contains "Ration Desk monthly report,2026-12", "Families served,2", every area row with its number (including Korangi,0), every item row with its unit and amount, and the not-served CNIC.
- R26-b: Given a month with no rations, when the CSV is made, then it shows Families served,0, every area with 0, every item with 0 and the CNICs of all eligible families not served.

The CSV file has these rows, separated by commas, one row per line:
1. `Ration Desk monthly report,<month>`
2. `Families served,<number>`
3. an empty line
4. `Families served by area`, then `Area,Families`, then one row for each of the five areas in the fixed order: `<area>,<number>`
5. an empty line
6. `Stock used`, then `Item,Unit,Quantity used`, then one row for each of the five items in the fixed order: `<item>,<unit>,<number>` (unit is kg for flour, rice, sugar and daal, and litres for oil)
7. an empty line
8. `Eligible families not served`, then `CNIC`, then one row for each CNIC in the same order as the report.

## 5. Edge cases
- A month with no rations at all: familiesServed 0, every area 0, every item 0, and all eligible families are in notServed.
- Rations from last month or next month are never counted.
- A family whose CNIC appears twice in the ration list (which the rules do not allow) would still be counted once in families served and not listed in notServed; by area it is counted once per ration record.
- Money and stock amounts are plain numbers without currency signs.
- The not-served list on the screen shows the family name and the masked CNIC only, never the full CNIC.
- An empty not-served list shows a friendly "every eligible family got ration" message on the screen.
- A month value that is not in the form YYYY-MM gives an empty report (0 families, all areas 0, all items 0) and all eligible families not served.

## 6. Not included
- Charts or graphs
- Yearly reports
- Sending the report by email or WhatsApp
- Editing ration records

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| What should the CSV contain? | The same numbers as the screen: families served, a row for every area (0 too), a row for every item with its unit and amount used, and a row for every eligible CNIC not served. The row order is fixed as written in R26. |
| How are rows separated in the CSV? | One row per line, commas between values, Windows line endings so Excel opens it cleanly. |
| What about a month with no rations? | Show 0 for families, every area and every item; all eligible families are listed as not served. |
| Which month does a ration belong to? | The month of the ration date. 2026-12-31 belongs to 2026-12. |

## 8. Change log
- v1 (2026-12-15): first version
