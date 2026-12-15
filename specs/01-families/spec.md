# Spec: Families

- Feature: 01 Families (R1 to R10)
- Status: Checked

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
The welfare desk writes family details in a paper register, so the same family can be registered twice and nobody knows who should get ration. Volunteers need one place to register a family, check its details and see whether the family is eligible, needs a supervisor's review, or is not eligible.

## 2. User stories
- As a volunteer, I want to register a family with its name, CNIC, phone, area, members and income, so that the desk has a correct record of the family.
- As a volunteer, I want the desk to tell me the family's status (eligible, review or not eligible), so that I know whether the family can get ration.
- As a volunteer, I want wrong or duplicate entries to be refused with a clear message, so that no bad record is saved.
- As a volunteer, I want to see the list of registered families with a masked CNIC, so that I can identify a family without showing the full CNIC on screen.

## 3. Rules
- R1: Every family must have the name of the head of the family. The name cannot be empty or only spaces.
- R2: CNIC must look like 42101-1234567-1: exactly 5 digits, a dash, 7 digits, a dash, 1 digit.
- R3: Phone must be exactly 11 digits and must start with 03, like 03001234567.
- R4: Area must be one of: Naya Nazimabad, Orangi, Korangi, Lyari, Malir.
- R5: Family members must be a whole number from 1 to 20.
- R6: Monthly income of the whole family must be a whole number of rupees and cannot be negative. Zero is allowed.
- R7: The same CNIC cannot be registered twice.
- R8: Status is decided by income per person (monthly income divided by members):
  - up to Rs 8,000 per person (including exactly 8,000): eligible;
  - more than Rs 8,000 and up to Rs 12,000 per person (including exactly 12,000): review;
  - more than Rs 12,000 per person: not eligible.
- R9: The full CNIC is never shown on the screen. It is shown masked like 42101-*******-1.
- R10: If any detail is wrong, nothing is saved and a clear message says what is wrong.

## 4. Acceptance criteria
- R1-a: Given a new desk, when a family is registered with an empty name, then it is refused and nothing is saved.
- R1-b: Given a new desk, when a family is registered with a name made only of spaces, then it is refused and nothing is saved.
- R1-c: Given a new desk, when a family is registered with name "Rashid Ali" and all other details valid, then it is saved with status "eligible".
- R2-a: Given a new desk, when a family is registered with CNIC "42101-1234567-1" and all other details valid, then it is accepted.
- R2-b: Given a new desk, when a family is registered with CNIC "4210112345671" (no dashes), then it is refused and nothing is saved.
- R2-c: Given a new desk, when a family is registered with CNIC "4210-1234567-1" (4 digits in the first part), then it is refused and nothing is saved.
- R2-d: Given a new desk, when a family is registered with CNIC "42101-123456-1" (6 digits in the middle part), then it is refused and nothing is saved.
- R2-e: Given a new desk, when a family is registered with CNIC "42101 1234567 1" (spaces instead of dashes), then it is refused and nothing is saved.
- R3-a: Given a new desk, when a family is registered with phone "0300123456" (10 digits), then it is refused and nothing is saved.
- R3-b: Given a new desk, when a family is registered with phone "030012345678" (12 digits), then it is refused and nothing is saved.
- R3-c: Given a new desk, when a family is registered with phone "04001234567" (starts with 04, not 03), then it is refused and nothing is saved.
- R3-d: Given a new desk, when a family is registered with phone "03001234567" and all other details valid, then it is accepted.
- R3-e: Given a new desk, when a family is registered with phone "0300123456a" (contains a letter), then it is refused and nothing is saved.
- R4-a: Given a new desk, when a family is registered with area "Saddar" (not in the list), then it is refused and nothing is saved.
- R4-b: Given a new desk and five different CNICs, when one family is registered in each of Naya Nazimabad, Orangi, Korangi, Lyari and Malir with all other details valid, then all five are accepted.
- R5-a: Given a new desk, when a family is registered with 1 member and all other details valid, then it is accepted.
- R5-b: Given a new desk, when a family is registered with 20 members and all other details valid, then it is accepted.
- R5-c: Given a new desk, when a family is registered with 0 members, then it is refused and nothing is saved.
- R5-d: Given a new desk, when a family is registered with 21 members, then it is refused and nothing is saved.
- R5-e: Given a new desk, when a family is registered with 2.5 members, then it is refused and nothing is saved.
- R6-a: Given a new desk, when a family is registered with income 0 and all other details valid, then it is accepted with status "eligible".
- R6-b: Given a new desk, when a family is registered with income -5000, then it is refused and nothing is saved.
- R6-c: Given a new desk, when a family is registered with income 25000.5 (not a whole number), then it is refused and nothing is saved.
- R7-a: Given a family with CNIC "42101-1234567-1" is already registered, when another family is registered with the same CNIC (even with a different name), then it is refused with a clear message and the first family stays unchanged.
- R8-a: Given a family of 5 members with income 40,000 (exactly 8,000 per person), when it is registered, then its status is "eligible".
- R8-b: Given a family of 4 members with income 32,001 (8,000.25 per person, just above 8,000), when it is registered, then its status is "review".
- R8-c: Given a family of 4 members with income 48,000 (exactly 12,000 per person), when it is registered, then its status is "review".
- R8-d: Given a family of 4 members with income 48,004 (12,001 per person, just above 12,000), when it is registered, then its status is "not eligible".
- R8-e: Given a family of 4 members with income 32,000 (exactly 8,000 per person), when it is registered, then its status is "eligible".
- R8-f: Given a family of 2 members with income 50,000 (25,000 per person), when it is registered, then its status is "not eligible".
- R9-a: Given CNIC "42101-1234567-1", when it is masked, then the result is "42101-*******-1".
- R9-b: Given CNIC "35202-7654321-9", when it is masked, then the result is "35202-*******-9".
- R10-a: Given a new desk, when a registration is refused for a wrong detail (for example a 10-digit phone), then the family can still be found by nothing (it is not saved), and registering the same CNIC afterwards with correct details is accepted.
- R10-b: Given one valid family is already registered, when a second registration is refused, then the first family is still there unchanged and the refused family is not saved.
- R10-c: Given a new desk, when a registration is refused, then the result contains a non-empty error message that says what is wrong.

## 5. Edge cases
- Spaces before or after the name, CNIC or phone are ignored (trimmed).
- Spaces inside a CNIC or phone make it invalid.
- Income of 0 is allowed and gives status "eligible" (0 per person is not more than 8,000).
- Members or income with decimals (for example 2.5 or 25000.5) are refused because both must be whole numbers.
- Per-person income can be a fraction (for example 32,001 / 4 = 8,000.25). Exactly 8,000 is eligible; 8,000.25 is review. The check is done without rounding: income is compared with 8,000 × members and 12,000 × members.
- A CNIC that is already registered is refused even if every other detail is different.
- Every refused registration saves nothing: no family is added or changed.

## 6. Not included
- Editing or deleting a family
- Approving or changing the status of a "review" family (a supervisor does this later; not in this feature)
- Sending SMS or WhatsApp messages
- Printing

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Are spaces before or after the name, CNIC and phone allowed? | Spaces at the start or end are ignored. Spaces inside the CNIC or phone are not allowed. |
| Is income 0 allowed? | Yes. A whole number of rupees includes 0, and the family is eligible. |
| Are members or income with decimals allowed? | No. Both must be whole numbers. |
| How is income per person checked when it is not a whole number (like 8,000.25)? | Do not round. Up to 8,000 is eligible, above 8,000 up to 12,000 is review, above 12,000 is not eligible. |
| What happens to a "review" family now? | It is saved with status "review" and gets no ration. A supervisor checks it later. |

## 8. Change log
- v1 (2026-12-15): first version
