# Ration Desk

**Live app:** https://ration-desk-livid.vercel.app

## What it does
A web app for a welfare desk in Karachi. Volunteers register families and the desk decides if a family is eligible, add stock for five ration items with a low-stock warning, give each eligible family its monthly ration with a slip number, and see a monthly report that can be downloaded as CSV. Families, stock and rations are saved in a Neon Postgres database, so every device sees the same desk and clearing the browser changes nothing.

## Features
- [x] Feature 1: Families (R1 to R10)
- [x] Feature 2: Stock (R11 to R15)
- [x] Feature 3: Distribution day (R16 to R21)
- [x] Feature 4: Monthly report (R22 to R26)
- [x] Optional level 2: database (R27, R28)
- [ ] Change 1
- [ ] Change 2
- [ ] Optional level 3: login

## Pages
- `/` home with the menu
- `/families` register a family and see its status
- `/stock` add stock, see low-stock warnings and the two ration packages
- `/distribution` give ration and see the slip
- `/report` monthly report and Download CSV

## How to run it
```
npm install
npm run dev
```
Then open http://localhost:3000

## Database (optional level 2)
1. Make a free Neon Postgres project and copy its connection string.
2. Open the Neon SQL editor, paste `db/schema.sql` and run it. It is safe to run more than once.
3. Copy `.env.example` to `.env.local` and put the connection string after `DATABASE_URL=`.
   `.env.local` is git-ignored and never goes to GitHub.
4. Run `npm run dev`. The first click may be slow while the free database wakes up.

On Vercel, add the same `DATABASE_URL` in the project's Environment Variables, then redeploy.

If the database cannot be reached, every screen shows a clear message and nothing is half-saved.

## How to run the tests
```
npm test
```

The tests do not need a database. Check the build with `npm run build`.

## Made by
Syed Umer Ali, SMIT BootCamp 8.0
