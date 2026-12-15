# Spec: Real database (Level 2)

- Feature: 05 Real database (optional level 2, R27 and R28)
- Status: Checked

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
Right now the desk keeps families, stock and rations in the browser, so a cleared browser or a second laptop shows a different desk. The data must live in one shared database so every device sees the same families, stock, rations and next slip number. All the rules from Features 1 to 4 stay exactly the same.

## 2. User stories
- As a volunteer, I want the families, stock and rations saved on the server, so that clearing the browser does not lose the desk's work.
- As a supervisor, I want two devices to show the same data, so that the desk can work from more than one laptop.
- As a volunteer, I want a clear message when the database cannot be reached, so that I do not think the data was saved.

## 3. Rules
- R27: Families, stock, rations and the next slip number are saved in a real database, each kind of data in its own table and each record in its own row (never one big text field). The SQL that makes the tables is kept in the repo and is safe to run twice. All rules R1 to R26 stay the same and still live in the rules file; the rules file has no database code and can be tested without a database. The database code lives in its own server-only file. Screens read and write through the server, not through the browser store.
- R28: A save happens completely or not at all. When the database refuses or cannot be reached, the screen shows a clear message and nothing is half-saved: no family, no stock change, no ration, no slip number change. Two volunteers giving ration to the same family in the same month can never make two rations.

## 4. Acceptance criteria
- R27-a: Given a family is registered on one device, when the same live link is opened on a second device or after clearing the browser data, then that family is listed with the same name, masked CNIC, area, members and status.
- R27-b: Given stock was added and a ration was given, when the page is reloaded after clearing the browser data, then the stock numbers and the last slip number are the same as before.
- R27-c: Given the app is built and all tests are run with no database connection string at all, when the test suite runs, then every rule test still passes (the rules and the mapping need no database).
- R27-d: Given the database is empty, when the report for a month is read, then it shows 0 families served, every area 0, every item 0 and an empty not-served list, and the first ration gets slip number R-0001.
- R27-e: Given the schema SQL is run twice on the same database, when it finishes, then no table or data is lost and the app still works (the SQL can be repeated safely).
- R28-a: Given the database cannot be reached, when a volunteer tries to register a family, then the screen shows a clear database message and no family is saved.
- R28-b: Given the database cannot be reached, when a volunteer tries to give a ration, then the screen shows a clear database message, stock does not change and the slip number does not change.
- R28-c: Given a refused distribution (not registered, review, not eligible, bad date, already served this month, or not enough stock), when the save is finished, then nothing was written: stock numbers and the slip counter are exactly as before.
- R28-d: Given two volunteers give ration to the same family in the same month at the same time, when both saves finish, then exactly one ration exists, the family got one slip, and stock went down by one package only.

## 5. Edge cases
- The free database sleeps after a few minutes; the first click after that is slower but must still work.
- The database is down in the middle of a save; the save must roll back completely (no partial stock update, no ration row without the slip counter, or the other way round).
- A family with the same CNIC saved twice at the same time: the second save is refused by the existing rule and the database never holds two rows for one CNIC.
- A second ration for the same family in the same month is refused by the existing rule, and the database's unique key on family + month is the last guard.
- A browser that still has old data in the browser store: the desk starts fresh from the database and never mixes the two (client answer: no migration).
- The next slip number is kept in the database, so two devices never give the same slip number.
- Families are listed and reported in registration order (the not-served list follows the order the families were registered).

## 6. Not included
- Moving old browser data into the database (client answer: start fresh).
- Backups, restore screens, user accounts or permissions (Level 3).
- Database branching or more than one environment.
- Real people's data anywhere.

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| What happens to data already saved in the browser? | Nothing is moved; the desk starts fresh from the database. |
| Does the desk need more than one database? | No, one free Neon Postgres project is enough. |
| Must the old rules change? | No; R1 to R26 stay exactly the same. |
| Where is the connection string kept? | Only in `.env.local` on the laptop and in the Vercel settings. `.env.example` shows an empty placeholder and the repository never holds the real string. |
| Which slip format do we keep? | The same one as Feature 3: R-0001, R-0002, and so on. Refused tries do not use a number. |

## 8. Change log
- v1 (2026-12-15): first version
