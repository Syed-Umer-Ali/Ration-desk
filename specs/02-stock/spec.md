# Spec: Stock

- Feature: 02 Stock (R11 to R15)
- Status: Checked

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
The desk stores five ration items and adds stock when it arrives. Today stock runs out without warning. Volunteers need to add stock, see how much of each item is left, and get a clear warning when an item is running low. They also need to see the two ration packages.

## 2. User stories
- As a volunteer, I want to add stock for an item when it arrives, so that the desk knows how much we have.
- As a volunteer, I want to see the current amount and unit of all five items, so that I know what is available.
- As a volunteer, I want a clear warning that names every item that is running low, so that we can arrange more stock in time.
- As a volunteer, I want to see the Small and Large packages, so that I know what each family will get.

## 3. Rules
- R11: The desk keeps 5 items: flour (kg), rice (kg), sugar (kg), oil (litres), daal (kg). Stock starts at 0 for every item.
- R12: Volunteers add stock when it arrives. The item must be one of the 5 items and the quantity must be a whole number above 0 (1 or more). Zero, negative numbers, decimals and unknown items are refused with a clear message and change nothing.
- R13: Each family gets a package based on its size:
  - Small (1 to 4 members): flour 10, rice 5, sugar 2, oil 2, daal 2.
  - Large (5 or more members): flour 20, rice 10, sugar 4, oil 4, daal 4.
- R14: An item is running low when its stock is 10 or less. The desk shows a warning that names every item that is running low. When the stock goes above 10, the item is no longer in the warning.
- R15: Stock can never go below 0. A refused stock entry changes nothing, and no item can ever have a negative amount.

## 4. Acceptance criteria
- R11-a: Given a new desk, when the stock is checked, then it is flour 0, rice 0, sugar 0, oil 0 and daal 0.
- R12-a: Given a new desk, when 50 of rice is added, then it is accepted and the stock of rice is 50.
- R12-b: Given rice has 50, when 0 of rice is added, then it is refused with a clear message and rice is still 50.
- R12-c: Given rice has 50, when -5 of rice is added, then it is refused with a clear message and rice is still 50.
- R12-d: Given rice has 50, when 2.5 of rice is added, then it is refused with a clear message and rice is still 50.
- R12-e: Given a new desk, when 10 of "ghee" (not one of the 5 items) is added, then it is refused with a clear message and every item is still 0.
- R12-f: Given rice has 50, when 25 of rice is added, then it is accepted and rice is 75 while the other items do not change.
- R12-g: Given a new desk, when 5 is added for each of flour, rice, sugar, oil and daal, then all five items have 5.
- R13-a: Given a family of 1 member, when it gets its package, then it gets the Small package: flour 10, rice 5, sugar 2, oil 2, daal 2. (Checked with the package tests in Feature 3, because the package is handed out there.)
- R13-b: Given a family of 4 members, when it gets its package, then it gets the Small package: flour 10, rice 5, sugar 2, oil 2, daal 2. (Feature 3 tests)
- R13-c: Given a family of 5 members, when it gets its package, then it gets the Large package: flour 20, rice 10, sugar 4, oil 4, daal 4. (Feature 3 tests)
- R13-d: Given a family of 20 members, when it gets its package, then it gets the Large package: flour 20, rice 10, sugar 4, oil 4, daal 4. (Feature 3 tests)
- R14-a: Given a new desk where every item is 0, when low stock items are checked, then all five items are low: flour, rice, sugar, oil, daal.
- R14-b: Given flour has exactly 10, when low stock items are checked, then flour is low (exactly at the low level counts as low).
- R14-c: Given flour has 11, when low stock items are checked, then flour is not low.
- R14-d: Given rice has 50, flour has 10, and sugar, oil and daal have 0, when low stock items are checked, then the low items are flour, sugar, oil and daal (rice is not low).
- R14-e: Given every item is low, when 11 of flour is added, then flour is no longer in the low stock list and the other four items are still low.
- R15-a: Given a new desk, when -5 of rice and 0 of flour are added, then both are refused and the stock stays at 0 for every item (never negative).
- R15-b: Given rice has 50, when an invalid stock entry is refused, then every item's stock is still 0 or more and only the valid entries changed stock.

## 5. Edge cases
- Exactly 10 in stock counts as running low; 11 does not.
- A new desk with empty stock shows every item as running low, because 0 is 10 or less.
- Quantity with decimals (for example 2.5) is refused even if it looks like a whole number when rounded.
- An unknown item name (for example "ghee" or "Flour" with a capital letter) is refused.
- There is no upper limit on stock; a large whole number like 10000 is accepted.
- Adding stock to one item never changes another item.

## 6. Not included
- Removing or reducing stock by hand (stock only goes down when ration is given, in Feature 3)
- Editing item names, units or the package amounts
- Expiry dates or batches
- Warnings sent by SMS or WhatsApp

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| When exactly is an item running low? | When its stock is 10 or less. Exactly 10 counts as running low. |
| Is there a maximum stock quantity? | No. Any whole number of 1 or more is accepted. |
| Are item names case sensitive? | Yes. Only the five exact names are accepted. |

## 8. Change log
- v1 (2026-12-15): first version
