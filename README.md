# Ration Desk

**Live app:** (add your Vercel link here)

## What it does
A web app for a welfare desk in Karachi. Volunteers register families and the desk decides if a family is eligible, add stock for five ration items with a low-stock warning, give each eligible family its monthly ration with a slip number, and see a monthly report that can be downloaded as CSV. Data is saved in the browser with `localStorage`, so it stays after refresh.

## Features
- [x] Feature 1: Families (R1 to R10)
- [x] Feature 2: Stock (R11 to R15)
- [x] Feature 3: Distribution day (R16 to R21)
- [x] Feature 4: Monthly report (R22 to R26)
- [ ] Change 1
- [ ] Change 2
- [ ] Optional level 2: database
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

## How to run the tests
```
npm test
```

Check the build with `npm run build`.

## Made by
Syed Umer Ali, SMIT BootCamp 8.0
