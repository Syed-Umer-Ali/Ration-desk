import { describe, expect, it } from "vitest";
import { createRationDesk, type Family, type FamilyInput } from "@/lib/ration-desk";
import {
  DB_DOWN_MESSAGE,
  deskDataFromRows,
  familyFromRow,
  familyToRow,
  isUniqueViolation,
  nextSlipValue,
  planDistribution,
  rationToRow,
  rowToRation,
  stockRowsToStock,
  stockToRows,
  type FamilyRow,
  type StockRow,
} from "@/lib/db-map";

// Made-up data only. These tests are pure mapping tests: no database is needed.

const FAMILY_INPUT: FamilyInput = {
  name: "  Rashid Ali ",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Orangi",
  members: 4,
  income: 32000,
};

const ELIGIBLE_ROW: FamilyRow = {
  cnic: "42101-1234567-1",
  name: "Rashid Ali",
  phone: "03001234567",
  area: "Orangi",
  members: 4,
  income: 32000,
  status: "eligible",
};

const REVIEW_ROW: FamilyRow = {
  cnic: "42101-7654321-2",
  name: "Sara Bibi",
  phone: "03007654321",
  area: "Lyari",
  members: 2,
  income: 30000,
  status: "review",
};

const FULL_STOCK_ROWS: StockRow[] = [
  { item: "flour", amount: 100 },
  { item: "rice", amount: 100 },
  { item: "sugar", amount: 100 },
  { item: "oil", amount: 100 },
  { item: "daal", amount: 100 },
];

describe("Real database mapping (R27, R28)", () => {
  it("R27-c: rules and mapping work with no database", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(FAMILY_INPUT)).toEqual({ ok: true, status: "eligible" });

    const saved = desk.getFamily(FAMILY_INPUT.cnic);
    expect(saved).toBeDefined();
    if (!saved) return;

    const row = familyToRow(saved);
    expect(row).toEqual({
      cnic: "42101-1234567-1",
      name: "Rashid Ali",
      phone: "03001234567",
      area: "Orangi",
      members: 4,
      income: 32000,
      status: "eligible",
    });
    expect(familyFromRow(row)).toEqual(saved);
  });

  it("R27-d: empty rows give an empty report and slip R-0001", () => {
    const desk = createRationDesk(deskDataFromRows([], [], [], 1));
    expect(desk.getMonthlyReport("2026-12")).toEqual({
      familiesServed: 0,
      byArea: { "Naya Nazimabad": 0, Orangi: 0, Korangi: 0, Lyari: 0, Malir: 0 },
      stockUsed: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 },
      notServed: [],
    });
    expect(nextSlipValue(1)).toEqual({ slip: "R-0001", next: 2 });

    // An empty database with one eligible family gives slip R-0001 to the first ration.
    const deskWithFamily = createRationDesk(
      deskDataFromRows([ELIGIBLE_ROW], FULL_STOCK_ROWS, [], 1),
    );
    expect(deskWithFamily.distribute(ELIGIBLE_ROW.cnic, "2026-12-14")).toEqual({
      ok: true,
      slip: "R-0001",
      package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
    });
  });

  it("R28-c: a refused distribution plans no writes", () => {
    const desk = createRationDesk(deskDataFromRows([REVIEW_ROW], FULL_STOCK_ROWS, [], 1));
    const stockBefore = desk.getStock();

    const result = desk.distribute(REVIEW_ROW.cnic, "2026-12-14");
    expect(result).toEqual({
      ok: false,
      error: "This family is under review. A supervisor must check it before ration can be given.",
    });

    const plan = planDistribution(result, REVIEW_ROW.cnic, "2026-12-14", stockBefore, 1);
    expect(plan).toEqual({
      ok: false,
      error: "This family is under review. A supervisor must check it before ration can be given.",
      writes: [],
    });
    expect(desk.getStock()).toEqual(stockBefore);
    expect(desk.distribute(REVIEW_ROW.cnic, "2026-12-14").ok).toBe(false);
  });

  it("R28-d: two rations take R-0001 then R-0002 from the counter", () => {
    const first = nextSlipValue(1);
    expect(first).toEqual({ slip: "R-0001", next: 2 });
    const second = nextSlipValue(first.next);
    expect(second).toEqual({ slip: "R-0002", next: 3 });
  });

  it("Edge: row round trips keep the family, stock and ration the same", () => {
    const family: Family = {
      name: "Rashid Ali",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Orangi",
      members: 4,
      income: 32000,
      status: "eligible",
    };
    expect(familyFromRow(familyToRow(family))).toEqual(family);

    const stock = { flour: 40, rice: 12, sugar: 3, oil: 0, daal: 9 };
    expect(stockRowsToStock(stockToRows(stock))).toEqual(stock);
    expect(stockRowsToStock([])).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });

    const pack = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
    const rationRow = rationToRow("R-0007", family.cnic, "2026-12-31", pack);
    expect(rationRow).toEqual({
      slip: "R-0007",
      cnic: family.cnic,
      ration_date: "2026-12-31",
      month: "2026-12",
      size: "Small",
      flour: 10,
      rice: 5,
      sugar: 2,
      oil: 2,
      daal: 2,
    });
    expect(rowToRation(rationRow)).toEqual({
      slip: "R-0007",
      cnic: family.cnic,
      date: "2026-12-31",
      package: pack,
    });

    // Some Postgres drivers hand back a DATE column as a Date at local midnight.
    const dateRow = { ...rationRow, ration_date: new Date(2026, 11, 31) as unknown as string };
    expect(rowToRation(dateRow).date).toBe("2026-12-31");

    const large = rationToRow("R-0008", family.cnic, "2027-01-01", {
      flour: 20,
      rice: 10,
      sugar: 4,
      oil: 4,
      daal: 4,
    });
    expect(large.size).toBe("Large");
    expect(large.month).toBe("2027-01");
  });

  it("Edge: rows build a desk that continues from the database counter and stock", () => {
    const savedRation = rationToRow("R-0003", ELIGIBLE_ROW.cnic, "2026-11-20", {
      flour: 10,
      rice: 5,
      sugar: 2,
      oil: 2,
      daal: 2,
    });
    const desk = createRationDesk(
      deskDataFromRows([ELIGIBLE_ROW], FULL_STOCK_ROWS, [savedRation], 4),
    );

    // November's ration is already used, December is still open and the next slip is R-0004.
    expect(desk.distribute(ELIGIBLE_ROW.cnic, "2026-11-30").ok).toBe(false);
    const december = desk.distribute(ELIGIBLE_ROW.cnic, "2026-12-01");
    expect(december.ok).toBe(true);
    if (december.ok) {
      expect(december.slip).toBe("R-0004");
    }
    // The stock rows are the current stock (after November's ration), so only December's package is taken.
    expect(desk.getStock().flour).toBe(90);
    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(1);
    expect(desk.getMonthlyReport("2026-11").familiesServed).toBe(1);
  });

  it("Edge: a unique violation is recognised directly and inside a cause chain", () => {
    const direct = Object.assign(new Error("duplicate key"), { code: "23505" });
    const wrapped = new Error("query failed", { cause: direct });
    expect(isUniqueViolation(direct)).toBe(true);
    expect(isUniqueViolation(wrapped)).toBe(true);
    expect(isUniqueViolation(new Error("connection refused"))).toBe(false);
    expect(isUniqueViolation(undefined)).toBe(false);
    expect(DB_DOWN_MESSAGE.length).toBeGreaterThan(10);
  });
});
