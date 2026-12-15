import { describe, expect, it } from "vitest";
import {
  AREAS,
  ITEMS,
  createRationDesk,
  reportToCsv,
  type FamilyInput,
  type Item,
  type RationDesk,
} from "@/lib/ration-desk";

// Made-up data only.
const FULL_STOCK: Record<Item, number> = { flour: 500, rice: 500, sugar: 500, oil: 500, daal: 500 };

const CNIC_A = "42101-1111111-1";
const CNIC_B = "42101-2222222-2";
const CNIC_C = "42101-3333333-3";
const CNIC_D = "42101-4444444-4";

function makeDesk(): RationDesk {
  const desk = createRationDesk();
  for (const item of ITEMS) {
    expect(desk.addStock(item, FULL_STOCK[item]).ok).toBe(true);
  }
  return desk;
}

function register(desk: RationDesk, overrides: Partial<FamilyInput> = {}) {
  const result = desk.registerFamily({
    name: "Rashid Ali",
    cnic: CNIC_A,
    phone: "03001234567",
    area: "Orangi",
    members: 4,
    income: 32000, // 8,000 per person -> eligible
    ...overrides,
  });
  expect(result.ok).toBe(true);
}

function zeroAreas() {
  return { "Naya Nazimabad": 0, Orangi: 0, Korangi: 0, Lyari: 0, Malir: 0 };
}

function zeroItems() {
  return { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
}

describe("Feature 4: Monthly report", () => {
  describe("R22: families served", () => {
    it("R22-a: families served in a month", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A, area: "Orangi" });
      register(desk, { cnic: CNIC_B, name: "Salma Bibi", phone: "03111234567", area: "Lyari" });
      expect(desk.distribute(CNIC_A, "2026-12-05").ok).toBe(true);
      expect(desk.distribute(CNIC_B, "2026-12-10").ok).toBe(true);

      expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(2);
    });

    it("R22-b: last month's rations do not count", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A });
      register(desk, { cnic: CNIC_B, name: "Salma Bibi", phone: "03111234567" });
      expect(desk.distribute(CNIC_A, "2026-11-20").ok).toBe(true);
      expect(desk.distribute(CNIC_B, "2026-12-05").ok).toBe(true);

      expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(1);
    });

    it("R22-c: a month with no rations has 0 families served", () => {
      const desk = makeDesk();
      register(desk);
      expect(desk.distribute(CNIC_A, "2026-12-05").ok).toBe(true);

      expect(desk.getMonthlyReport("2026-10").familiesServed).toBe(0);
    });
  });

  describe("R23: families served by area", () => {
    it("R23-a: all five areas are shown with 0", () => {
      const desk = makeDesk();
      const report = desk.getMonthlyReport("2026-12");
      expect(report.byArea).toEqual(zeroAreas());
      expect(Object.keys(report.byArea).sort()).toEqual([...AREAS].sort());
    });

    it("R23-b: counts by area are correct", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A, area: "Orangi" });
      register(desk, { cnic: CNIC_B, name: "Salma Bibi", phone: "03111234567", area: "Orangi" });
      register(desk, { cnic: CNIC_C, name: "Bilal Khan", phone: "03211234567", area: "Lyari" });
      expect(desk.distribute(CNIC_A, "2026-12-01").ok).toBe(true);
      expect(desk.distribute(CNIC_B, "2026-12-02").ok).toBe(true);
      expect(desk.distribute(CNIC_C, "2026-12-03").ok).toBe(true);

      expect(desk.getMonthlyReport("2026-12").byArea).toEqual({
        "Naya Nazimabad": 0,
        Orangi: 2,
        Korangi: 0,
        Lyari: 1,
        Malir: 0,
      });
    });

    it("R23-c: another month's area is not counted", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A, area: "Malir" });
      expect(desk.distribute(CNIC_A, "2026-11-15").ok).toBe(true);

      const report = desk.getMonthlyReport("2026-12");
      expect(report.byArea.Malir).toBe(0);
      expect(report.byArea).toEqual(zeroAreas());
    });
  });

  describe("R24: stock used", () => {
    it("R24-a: stock used by a family of 4", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A, members: 4 });
      expect(desk.distribute(CNIC_A, "2026-12-05").ok).toBe(true);

      expect(desk.getMonthlyReport("2026-12").stockUsed).toEqual({
        flour: 10,
        rice: 5,
        sugar: 2,
        oil: 2,
        daal: 2,
      });
    });

    it("R24-b: stock used by a family of 4 and a family of 5", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A, members: 4 });
      register(desk, { cnic: CNIC_B, name: "Salma Bibi", phone: "03111234567", members: 5, income: 40000 });
      expect(desk.distribute(CNIC_A, "2026-12-05").ok).toBe(true);
      expect(desk.distribute(CNIC_B, "2026-12-06").ok).toBe(true);

      expect(desk.getMonthlyReport("2026-12").stockUsed).toEqual({
        flour: 30,
        rice: 15,
        sugar: 6,
        oil: 6,
        daal: 6,
      });
    });

    it("R24-c: another month's stock is not counted", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A, members: 4 });
      expect(desk.distribute(CNIC_A, "2026-11-30").ok).toBe(true);

      expect(desk.getMonthlyReport("2026-12").stockUsed).toEqual(zeroItems());
    });
  });

  describe("R25: eligible families not served", () => {
    it("R25-a: not served list is in registration order", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A });
      register(desk, { cnic: CNIC_B, name: "Salma Bibi", phone: "03111234567" });
      register(desk, { cnic: CNIC_C, name: "Bilal Khan", phone: "03211234567" });
      expect(desk.distribute(CNIC_B, "2026-12-05").ok).toBe(true);

      expect(desk.getMonthlyReport("2026-12").notServed).toEqual([CNIC_A, CNIC_C]);
    });

    it("R25-b: review and not eligible families are not listed", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A }); // eligible
      register(desk, { cnic: CNIC_B, name: "Salma Bibi", phone: "03111234567", members: 4, income: 48000 }); // review
      register(desk, { cnic: CNIC_C, name: "Bilal Khan", phone: "03211234567", members: 2, income: 50000 }); // not eligible
      expect(desk.getFamily(CNIC_B)?.status).toBe("review");
      expect(desk.getFamily(CNIC_C)?.status).toBe("not_eligible");

      expect(desk.getMonthlyReport("2026-12").notServed).toEqual([CNIC_A]);
    });

    it("R25-c: served in another month is still not served this month", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A });
      register(desk, { cnic: CNIC_B, name: "Salma Bibi", phone: "03111234567" });
      expect(desk.distribute(CNIC_A, "2026-11-28").ok).toBe(true);

      const report = desk.getMonthlyReport("2026-12");
      expect(report.familiesServed).toBe(0);
      expect(report.notServed).toEqual([CNIC_A, CNIC_B]);
    });

    it("R25-d: no eligible families gives an empty list", () => {
      const desk = createRationDesk();
      expect(desk.getMonthlyReport("2026-12").notServed).toEqual([]);
    });
  });

  describe("R26: CSV file", () => {
    it("R26-a: CSV contains the report rows and numbers", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A, area: "Orangi", members: 4 });
      register(desk, { cnic: CNIC_B, name: "Salma Bibi", phone: "03111234567", area: "Lyari", members: 5, income: 40000 });
      register(desk, { cnic: CNIC_C, name: "Bilal Khan", phone: "03211234567", area: "Orangi", members: 4 });
      expect(desk.distribute(CNIC_A, "2026-12-05").ok).toBe(true);
      expect(desk.distribute(CNIC_B, "2026-12-06").ok).toBe(true);

      const report = desk.getMonthlyReport("2026-12");
      const csv = reportToCsv("2026-12", report);
      const lines = csv.split(/\r?\n/);

      expect(lines).toContain("Ration Desk monthly report,2026-12");
      expect(lines).toContain("Families served,2");
      expect(lines).toContain("Families served by area");
      expect(lines).toContain("Area,Families");
      expect(lines).toContain("Naya Nazimabad,0");
      expect(lines).toContain("Orangi,1");
      expect(lines).toContain("Korangi,0");
      expect(lines).toContain("Lyari,1");
      expect(lines).toContain("Malir,0");
      expect(lines).toContain("Stock used");
      expect(lines).toContain("Item,Unit,Quantity used");
      expect(lines).toContain("flour,kg,30");
      expect(lines).toContain("rice,kg,15");
      expect(lines).toContain("sugar,kg,6");
      expect(lines).toContain("oil,litres,6");
      expect(lines).toContain("daal,kg,6");
      expect(lines).toContain("Eligible families not served");
      expect(lines).toContain("CNIC");
      expect(lines).toContain(CNIC_C);

      // The rows are in the order written in R26.
      const indexOf = (line: string) => lines.indexOf(line);
      expect(indexOf("Ration Desk monthly report,2026-12")).toBeLessThan(indexOf("Families served,2"));
      expect(indexOf("Families served,2")).toBeLessThan(indexOf("Area,Families"));
      expect(indexOf("Malir,0")).toBeLessThan(indexOf("Item,Unit,Quantity used"));
      expect(indexOf("daal,kg,6")).toBeLessThan(indexOf("Eligible families not served"));
      expect(indexOf("Eligible families not served")).toBeLessThan(indexOf(CNIC_C));
    });

    it("R26-b: CSV for a month with no rations", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A, area: "Orangi" });
      register(desk, { cnic: CNIC_B, name: "Salma Bibi", phone: "03111234567", area: "Malir" });
      expect(desk.distribute(CNIC_A, "2026-11-05").ok).toBe(true);
      expect(desk.distribute(CNIC_B, "2026-11-06").ok).toBe(true);

      const report = desk.getMonthlyReport("2026-12");
      const csv = reportToCsv("2026-12", report);
      const lines = csv.split(/\r?\n/);

      expect(lines).toContain("Ration Desk monthly report,2026-12");
      expect(lines).toContain("Families served,0");
      for (const area of AREAS) {
        expect(lines).toContain(`${area},0`);
      }
      expect(lines).toContain("flour,kg,0");
      expect(lines).toContain("rice,kg,0");
      expect(lines).toContain("sugar,kg,0");
      expect(lines).toContain("oil,litres,0");
      expect(lines).toContain("daal,kg,0");
      expect(lines).toContain(CNIC_A);
      expect(lines).toContain(CNIC_B);
    });
  });

  describe("Edge cases", () => {
    it("Edge: a ration on the last day of the month counts for that month", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A, area: "Korangi" });
      expect(desk.distribute(CNIC_A, "2026-12-31").ok).toBe(true);

      const december = desk.getMonthlyReport("2026-12");
      expect(december.familiesServed).toBe(1);
      expect(december.byArea.Korangi).toBe(1);
      expect(december.stockUsed).toEqual({ flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 });
      expect(december.notServed).toEqual([]);

      const january = desk.getMonthlyReport("2027-01");
      expect(january.familiesServed).toBe(0);
      expect(january.byArea.Korangi).toBe(0);
      expect(january.stockUsed).toEqual(zeroItems());
      expect(january.notServed).toEqual([CNIC_A]);
    });

    it("Edge: an invalid month gives an empty report and lists all eligible families", () => {
      const desk = makeDesk();
      register(desk, { cnic: CNIC_A });
      register(desk, { cnic: CNIC_D, name: "Nadia Khan", phone: "03411234567" });
      expect(desk.distribute(CNIC_A, "2026-12-05").ok).toBe(true);

      for (const bad of ["December 2026", "2026-13", "", "2026-1"]) {
        const report = desk.getMonthlyReport(bad);
        expect(report.familiesServed).toBe(0);
        expect(report.byArea).toEqual(zeroAreas());
        expect(report.stockUsed).toEqual(zeroItems());
        expect(report.notServed).toEqual([CNIC_A, CNIC_D]);
      }
    });
  });
});
