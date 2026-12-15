import { describe, expect, it } from "vitest";
import {
  ITEMS,
  createRationDesk,
  type FamilyInput,
  type Item,
  type RationDesk,
} from "@/lib/ration-desk";

// Made-up data only.
const SMALL: Record<Item, number> = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
const LARGE: Record<Item, number> = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };
const FULL_STOCK: Record<Item, number> = { flour: 100, rice: 100, sugar: 100, oil: 100, daal: 100 };

function makeDesk(stock: Record<Item, number> = FULL_STOCK): RationDesk {
  const desk = createRationDesk();
  for (const item of ITEMS) {
    if (stock[item] > 0) {
      expect(desk.addStock(item, stock[item]).ok).toBe(true);
    }
  }
  return desk;
}

function register(desk: RationDesk, overrides: Partial<FamilyInput> = {}) {
  const result = desk.registerFamily({
    name: "Rashid Ali",
    cnic: "42101-1111111-1",
    phone: "03001234567",
    area: "Orangi",
    members: 4,
    income: 32000, // 8,000 per person -> eligible
    ...overrides,
  });
  expect(result.ok).toBe(true);
}

function rationCount(desk: RationDesk): number {
  const data = desk.getData() as { rations?: unknown[] };
  return Array.isArray(data.rations) ? data.rations.length : 0;
}

describe("Feature 3: Distribution day", () => {
  describe("R13: package by family size", () => {
    it("R13-a: family of 1 gets the Small package", () => {
      const desk = makeDesk();
      register(desk, { members: 1, income: 5000 });
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result).toMatchObject({ ok: true, package: SMALL });
    });

    it("R13-b: family of 4 gets the Small package", () => {
      const desk = makeDesk();
      register(desk, { members: 4, income: 32000 });
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result).toMatchObject({ ok: true, package: SMALL });
    });

    it("R13-c: family of 5 gets the Large package", () => {
      const desk = makeDesk();
      register(desk, { members: 5, income: 40000 });
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result).toMatchObject({ ok: true, package: LARGE });
    });

    it("R13-d: family of 20 gets the Large package", () => {
      const desk = makeDesk();
      register(desk, { members: 20, income: 100000 });
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result).toMatchObject({ ok: true, package: LARGE });
    });
  });

  describe("R16: only eligible families get ration", () => {
    it("R16-a: review family is refused with a supervisor message and nothing changes", () => {
      const desk = makeDesk();
      register(desk, { members: 4, income: 48000 }); // review
      expect(desk.getFamily("42101-1111111-1")?.status).toBe("review");
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatch(/supervisor/i);
      expect(desk.getStock()).toEqual(FULL_STOCK);
      expect(rationCount(desk)).toBe(0);
    });

    it("R16-b: not eligible family is refused and nothing changes", () => {
      const desk = makeDesk();
      register(desk, { members: 2, income: 50000 }); // not eligible
      expect(desk.getFamily("42101-1111111-1")?.status).toBe("not_eligible");
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.trim().length).toBeGreaterThan(0);
      expect(desk.getStock()).toEqual(FULL_STOCK);
      expect(rationCount(desk)).toBe(0);
    });
  });

  describe("R17: unregistered CNIC", () => {
    it("R17-a: unregistered CNIC is refused and nothing changes", () => {
      const desk = makeDesk();
      register(desk);
      const result = desk.distribute("42101-9999999-9", "2026-12-10");
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatch(/not registered/i);
      expect(desk.getStock()).toEqual(FULL_STOCK);
      expect(rationCount(desk)).toBe(0);
    });
  });

  describe("R18: once a month", () => {
    it("R18-a: second ration in the same month is refused and changes nothing", () => {
      const desk = makeDesk();
      register(desk);
      expect(desk.distribute("42101-1111111-1", "2026-12-05").ok).toBe(true);
      const afterFirst = desk.getStock();

      const second = desk.distribute("42101-1111111-1", "2026-12-20");
      expect(second.ok).toBe(false);
      if (!second.ok) expect(second.error).toMatch(/already/i);
      expect(desk.getStock()).toEqual(afterFirst);
      expect(rationCount(desk)).toBe(1);
    });

    it("R18-b: 31 December then 1 January is allowed with a new slip", () => {
      const desk = makeDesk();
      register(desk);
      const first = desk.distribute("42101-1111111-1", "2026-12-31");
      const second = desk.distribute("42101-1111111-1", "2027-01-01");
      expect(first.ok).toBe(true);
      expect(second.ok).toBe(true);
      if (first.ok && second.ok) {
        expect(second.slip).not.toBe(first.slip);
      }
      expect(rationCount(desk)).toBe(2);
    });

    it("R18-c: an earlier date in a different month is allowed", () => {
      const desk = makeDesk();
      register(desk);
      expect(desk.distribute("42101-1111111-1", "2026-12-05").ok).toBe(true);
      expect(desk.distribute("42101-1111111-1", "2026-11-30").ok).toBe(true);
      expect(rationCount(desk)).toBe(2);
    });
  });

  describe("R19: package and enough stock", () => {
    it("R19-a: family of 4 gets the Small package", () => {
      const desk = makeDesk();
      register(desk, { members: 4 });
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result).toMatchObject({ ok: true, package: SMALL });
    });

    it("R19-b: family of 5 gets the Large package", () => {
      const desk = makeDesk();
      register(desk, { members: 5, income: 40000 });
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result).toMatchObject({ ok: true, package: LARGE });
    });

    it("R19-c: one item short refuses, names the item, and changes nothing", () => {
      const stock = { flour: 9, rice: 100, sugar: 100, oil: 100, daal: 100 };
      const desk = makeDesk(stock);
      register(desk, { members: 4 });
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatch(/flour/i);
      expect(desk.getStock()).toEqual(stock);
      expect(rationCount(desk)).toBe(0);
    });

    it("R19-d: stock exactly enough is accepted and becomes 0", () => {
      const desk = makeDesk({ flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 });
      register(desk, { members: 4 });
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result.ok).toBe(true);
      expect(desk.getStock()).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
    });

    it("R19-e: short rice refuses the Large package, reduces no item and uses no slip", () => {
      const stock = { flour: 100, rice: 9, sugar: 100, oil: 100, daal: 100 };
      const desk = makeDesk(stock);
      register(desk, { members: 5, income: 40000 });
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatch(/rice/i);
      expect(desk.getStock()).toEqual(stock);
      expect(rationCount(desk)).toBe(0);
    });
  });

  describe("R20: giving ration reduces stock", () => {
    it("R20-a: stock is reduced by the Small package", () => {
      const desk = makeDesk({ flour: 30, rice: 20, sugar: 10, oil: 10, daal: 10 });
      register(desk, { members: 4 });
      expect(desk.distribute("42101-1111111-1", "2026-12-10").ok).toBe(true);
      expect(desk.getStock()).toEqual({ flour: 20, rice: 15, sugar: 8, oil: 8, daal: 8 });
    });

    it("R20-b: stock is reduced by the Large package", () => {
      const desk = makeDesk({ flour: 30, rice: 20, sugar: 10, oil: 10, daal: 10 });
      register(desk, { members: 5, income: 40000 });
      expect(desk.distribute("42101-1111111-1", "2026-12-10").ok).toBe(true);
      expect(desk.getStock()).toEqual({ flour: 10, rice: 10, sugar: 6, oil: 6, daal: 6 });
    });
  });

  describe("R21: slip number", () => {
    it("R21-a: a successful ration returns a slip and the package", () => {
      const desk = makeDesk();
      register(desk);
      const result = desk.distribute("42101-1111111-1", "2026-12-10");
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(typeof result.slip).toBe("string");
        expect(result.slip.trim().length).toBeGreaterThan(0);
        expect(result.package).toEqual(SMALL);
      }
    });

    it("R21-b: two families get different slip numbers", () => {
      const desk = makeDesk();
      register(desk, { cnic: "42101-1111111-1" });
      register(desk, { cnic: "42101-2222222-2", name: "Salma Bibi", phone: "03111234567" });
      const first = desk.distribute("42101-1111111-1", "2026-12-10");
      const second = desk.distribute("42101-2222222-2", "2026-12-10");
      expect(first.ok).toBe(true);
      expect(second.ok).toBe(true);
      if (first.ok && second.ok) {
        expect(first.slip.trim().length).toBeGreaterThan(0);
        expect(second.slip.trim().length).toBeGreaterThan(0);
        expect(second.slip).not.toBe(first.slip);
      }
    });

    it("R21-c: refused tries do not use a slip number", () => {
      const desk = makeDesk({ flour: 9, rice: 100, sugar: 100, oil: 100, daal: 100 });
      register(desk);
      expect(desk.distribute("42101-1111111-1", "2026-12-10").ok).toBe(false);
      expect(desk.addStock("flour", 10).ok).toBe(true);
      const afterRefusal = desk.distribute("42101-1111111-1", "2026-12-10");

      const freshDesk = makeDesk({ flour: 19, rice: 100, sugar: 100, oil: 100, daal: 100 });
      register(freshDesk);
      const direct = freshDesk.distribute("42101-1111111-1", "2026-12-10");

      expect(afterRefusal.ok).toBe(true);
      expect(direct.ok).toBe(true);
      if (afterRefusal.ok && direct.ok) {
        expect(afterRefusal.slip).toBe(direct.slip);
      }
    });

    it("R21-d: the next family in the same month gets the next slip number", () => {
      const desk = makeDesk();
      register(desk, { cnic: "42101-1111111-1" });
      register(desk, { cnic: "42101-2222222-2", name: "Salma Bibi", phone: "03111234567" });
      const first = desk.distribute("42101-1111111-1", "2026-12-10");
      const second = desk.distribute("42101-2222222-2", "2026-12-10");
      expect(first.ok && second.ok).toBe(true);
      if (first.ok && second.ok) {
        const firstNumber = Number(first.slip.replace(/\D/g, ""));
        const secondNumber = Number(second.slip.replace(/\D/g, ""));
        expect(secondNumber).toBe(firstNumber + 1);
      }
    });
  });

  describe("Edge cases", () => {
    it("Edge: an invalid date is refused and changes nothing", () => {
      const desk = makeDesk();
      register(desk);
      for (const bad of ["2026-13-40", "14-12-2026", "2026-02-30", "2026-12-1", ""]) {
        const result = desk.distribute("42101-1111111-1", bad);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.trim().length).toBeGreaterThan(0);
      }
      expect(desk.getStock()).toEqual(FULL_STOCK);
      expect(rationCount(desk)).toBe(0);
    });

    it("Edge: the first failing check is reported (unregistered CNIC with no stock)", () => {
      const desk = createRationDesk();
      const result = desk.distribute("42101-9999999-9", "2026-12-10");
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatch(/not registered/i);
    });
  });
});
