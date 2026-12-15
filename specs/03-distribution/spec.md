# Spec: Distribution day

- Feature: 03 Distribution (R16 to R21)
- Status: Checked

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
On distribution day volunteers give one ration package per eligible family per month. Today some families take ration twice and stock goes wrong. The desk must check the family, hand out the right package only when enough stock is there, reduce the stock and give every ration a slip number.

## 2. User stories
- As a volunteer, I want to enter a CNIC and a date and press "Give ration", so that an eligible family gets its monthly package.
- As a volunteer, I want a clear reason when a family cannot get ration, so that I can explain it to the family.
- As a volunteer, I want a slip with the slip number, family details, date, package size and amounts, so that the ration is recorded.
- As a volunteer, I want the stock and low-stock warning to update after every ration, so that I always see the real stock.

## 3. Rules
- R13 (package amounts, from Stock): a family of 1 to 4 members gets the Small package (flour 10, rice 5, sugar 2, oil 2, daal 2); a family of 5 or more members gets the Large package (flour 20, rice 10, sugar 4, oil 4, daal 4).
- R16: Only eligible families get ration. A "review" family and a "not eligible" family are refused with a clear message; a review family is told that a supervisor must check it first.
- R17: A CNIC that is not registered is refused with a clear message.
- R18: A family gets ration only once per calendar month. The month is taken from the date given for the ration (for example 2026-12-14 is in December 2026). A second try in the same month is refused with a clear message, even with a different date. A new month is allowed.
- R19: The family gets the package for its size (R13). If the stock of any item in the package is less than the package needs, the ration is refused with a clear message that names the missing items, and nothing changes: stock stays the same and no slip number is used.
- R20: Giving ration reduces the stock of every item by the package amount. If stock is exactly enough, the ration is given and that item becomes 0.
- R21: Every ration that is given gets a slip number (like R-0001). Slip numbers go up by one for each ration and are never reused; a refused try does not use a slip number. The result also gives the slip number and the package amounts that were handed out.

The checks happen in this order, and the first problem is reported:
1. Is the CNIC registered? (R17)
2. Is the family eligible? (R16)
3. Has the family already received ration in this month? (R18)
4. Is there enough stock for the package? (R19)

## 4. Acceptance criteria
- R13-a: Given a family of 1 member is eligible and stock is enough, when it gets ration, then its package is flour 10, rice 5, sugar 2, oil 2, daal 2 (Small).
- R13-b: Given a family of 4 members is eligible and stock is enough, when it gets ration, then its package is flour 10, rice 5, sugar 2, oil 2, daal 2 (Small).
- R13-c: Given a family of 5 members is eligible and stock is enough, when it gets ration, then its package is flour 20, rice 10, sugar 4, oil 4, daal 4 (Large).
- R13-d: Given a family of 20 members is eligible and stock is enough, when it gets ration, then its package is flour 20, rice 10, sugar 4, oil 4, daal 4 (Large).
- R16-a: Given a registered family with status "review" (4 members, income 48,000) and enough stock, when it asks for ration, then it is refused with a message about a supervisor, the stock does not change and no slip is given.
- R16-b: Given a registered family with status "not eligible" (2 members, income 50,000) and enough stock, when it asks for ration, then it is refused with a clear message, the stock does not change and no slip is given.
- R17-a: Given a new desk with enough stock, when an unregistered CNIC is used to ask for ration, then it is refused with a clear message, the stock does not change and no slip is given.
- R18-a: Given an eligible family got ration on 2026-12-05, when it asks again on 2026-12-20, then it is refused with a clear message, the stock stays the same as after the first ration and no new slip is used.
- R18-b: Given an eligible family got ration on 2026-12-31, when it asks on 2027-01-01, then it gets ration again (a new month) with a new slip number.
- R18-c: Given an eligible family got ration on 2026-12-05, when it asks on 2026-11-30 (an earlier month), then it is allowed because November is a different month.
- R19-a: Given a family of 4 is eligible and the stock of every item is exactly the Small package or more, when it gets ration, then the package handed out is flour 10, rice 5, sugar 2, oil 2, daal 2.
- R19-b: Given a family of 5 is eligible and enough stock, when it gets ration, then the package handed out is flour 20, rice 10, sugar 4, oil 4, daal 4.
- R19-c: Given a family of 4 is eligible and the stock is flour 9, rice 100, sugar 100, oil 100, daal 100 (flour is one short), when it asks for ration, then it is refused with a message that names flour, and the stock of every item is unchanged.
- R19-d: Given a family of 4 is eligible and the stock is exactly flour 10, rice 5, sugar 2, oil 2, daal 2, when it gets ration, then it is accepted and the stock of every item becomes 0.
- R19-e: Given a family of 5 is eligible and only rice is short (rice 9, all other items 100), when it asks for ration, then it is refused and no item is reduced (the other items stay 100) and no slip number is used.
- R20-a: Given a family of 4 is eligible and the stock is flour 30, rice 20, sugar 10, oil 10, daal 10, when it gets ration, then the stock becomes flour 20, rice 15, sugar 8, oil 8, daal 8.
- R20-b: Given a family of 5 is eligible and the stock is flour 30, rice 20, sugar 10, oil 10, daal 10, when it gets ration, then the stock becomes flour 10, rice 10, sugar 6, oil 6, daal 6.
- R21-a: Given a family of 4 is eligible and enough stock, when it gets ration, then the result has `ok: true`, a non-empty slip number and the package amounts.
- R21-b: Given two different eligible families and enough stock, when both get ration, then their slip numbers are different and both are non-empty.
- R21-c: Given a family of 4 is eligible, when a refused try (not enough stock) is followed by enough stock and a successful ration, then the slip number is the same as the slip number a fresh desk gives for its very first ration (refused tries do not use a slip number).
- R21-d: Given a family of 4 got ration once, when another eligible family gets ration in the same month, then its slip number is different from the first family's slip number.

## 5. Edge cases
- Month limits: 31 December and 1 January are different months, so the family can get ration on both days.
- An earlier date in a different month is allowed; only the same month as an earlier ration is blocked.
- Stock exactly equal to the package is enough and leaves 0; one less of any one item refuses the whole ration and changes nothing.
- A refused ration never reduces stock and never uses a slip number.
- CNIC spaces before or after are ignored, the same as when registering.
- A date that is not a real date in the form YYYY-MM-DD (for example 2026-13-40 or "14-12-2026") is refused with a clear message and changes nothing.
- If several checks would fail (for example an unregistered CNIC with no stock), the first check in the order above is reported.

## 6. Not included
- Deleting or undoing a ration
- Printing the slip (the slip is shown on the screen)
- Sending the slip by SMS or WhatsApp
- Supervisor approval of a review family (not in this version)

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| What does "once a month" mean exactly? | Once per calendar month (for example December 2026). 31 December and 1 January are different months, so both are allowed. |
| Which check comes first if several things are wrong? | 1. Not registered, 2. Not eligible (review or not eligible), 3. Already received this month, 4. Not enough stock. The first problem is reported. |
| What does a slip number look like? | A letter R, a dash and a number that goes up by one for each ration: R-0001, R-0002, and so on. |
| Does a refused try use a slip number? | No. Only a ration that is actually given gets the next slip number. |
| What message does a "review" family get? | That the family is under review and a supervisor must check it before ration can be given. |

## 8. Change log
- v1 (2026-12-15): first version
