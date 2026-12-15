import { describe, expect, it } from "vitest";
import { createRationDesk, ITEMS, type Item } from "@/lib/ration-desk";

const ZERO_STOCK: Record<Item, number> = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };

describe("Feature 2: Stock", () => {
  describe("R11: five items, stock starts at 0", () => {
    it("R11-a: a new desk has 0 of every item", () => {
      const desk = createRationDesk();
      expect(desk.getStock()).toEqual(ZERO_STOCK);
    });
  });

  describe("R12: adding stock", () => {
    it("R12-a: adding 50 of rice is accepted", () => {
      const desk = createRationDesk();
      const result = desk.addStock("rice", 50);
      expect(result.ok).toBe(true);
      expect(desk.getStock()).toEqual({ ...ZERO_STOCK, rice: 50 });
    });

    it("R12-b: adding 0 is refused and changes nothing", () => {
      const desk = createRationDesk();
      expect(desk.addStock("rice", 50).ok).toBe(true);
      const result = desk.addStock("rice", 0);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.trim().length).toBeGreaterThan(0);
      expect(desk.getStock()).toEqual({ ...ZERO_STOCK, rice: 50 });
    });

    it("R12-c: adding -5 is refused and changes nothing", () => {
      const desk = createRationDesk();
      expect(desk.addStock("rice", 50).ok).toBe(true);
      const result = desk.addStock("rice", -5);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.trim().length).toBeGreaterThan(0);
      expect(desk.getStock()).toEqual({ ...ZERO_STOCK, rice: 50 });
    });

    it("R12-d: adding 2.5 is refused and changes nothing", () => {
      const desk = createRationDesk();
      expect(desk.addStock("rice", 50).ok).toBe(true);
      const result = desk.addStock("rice", 2.5);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.trim().length).toBeGreaterThan(0);
      expect(desk.getStock()).toEqual({ ...ZERO_STOCK, rice: 50 });
    });

    it("R12-e: unknown item ghee is refused and changes nothing", () => {
      const desk = createRationDesk();
      const result = desk.addStock("ghee", 10);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.trim().length).toBeGreaterThan(0);
      expect(desk.getStock()).toEqual(ZERO_STOCK);
    });

    it("R12-f: adding stock adds to the existing amount and nothing else changes", () => {
      const desk = createRationDesk();
      expect(desk.addStock("rice", 50).ok).toBe(true);
      expect(desk.addStock("rice", 25).ok).toBe(true);
      expect(desk.getStock()).toEqual({ ...ZERO_STOCK, rice: 75 });
    });

    it("R12-g: each of the five items can receive stock", () => {
      const desk = createRationDesk();
      for (const item of ITEMS) {
        expect(desk.addStock(item, 5).ok).toBe(true);
      }
      expect(desk.getStock()).toEqual({ flour: 5, rice: 5, sugar: 5, oil: 5, daal: 5 });
    });
  });

  describe("R14: low stock warning", () => {
    it("R14-a: empty stock shows all five items low", () => {
      const desk = createRationDesk();
      expect(desk.getLowStockItems()).toEqual(["flour", "rice", "sugar", "oil", "daal"]);
    });

    it("R14-b: exactly 10 is low", () => {
      const desk = createRationDesk();
      expect(desk.addStock("flour", 10).ok).toBe(true);
      expect(desk.getLowStockItems()).toContain("flour");
    });

    it("R14-c: 11 is not low", () => {
      const desk = createRationDesk();
      expect(desk.addStock("flour", 11).ok).toBe(true);
      expect(desk.getLowStockItems()).not.toContain("flour");
    });

    it("R14-d: only the low items are listed, in item order", () => {
      const desk = createRationDesk();
      expect(desk.addStock("rice", 50).ok).toBe(true);
      expect(desk.addStock("flour", 10).ok).toBe(true);
      expect(desk.getLowStockItems()).toEqual(["flour", "sugar", "oil", "daal"]);
    });

    it("R14-e: adding stock above 10 removes the item from the low list", () => {
      const desk = createRationDesk();
      expect(desk.getLowStockItems()).toEqual(["flour", "rice", "sugar", "oil", "daal"]);
      expect(desk.addStock("flour", 11).ok).toBe(true);
      expect(desk.getLowStockItems()).toEqual(["rice", "sugar", "oil", "daal"]);
    });
  });

  describe("R15: stock can never go below 0", () => {
    it("R15-a: refused entries leave stock at 0, never negative", () => {
      const desk = createRationDesk();
      expect(desk.addStock("rice", -5).ok).toBe(false);
      expect(desk.addStock("flour", 0).ok).toBe(false);
      expect(desk.getStock()).toEqual(ZERO_STOCK);
      for (const item of ITEMS) {
        expect(desk.getStock()[item]).toBeGreaterThanOrEqual(0);
      }
    });

    it("R15-b: stock stays 0 or more after a refused entry and a valid one", () => {
      const desk = createRationDesk();
      expect(desk.addStock("rice", 50).ok).toBe(true);
      expect(desk.addStock("rice", -100).ok).toBe(false);
      expect(desk.addStock("flour", 3.5).ok).toBe(false);
      const stock = desk.getStock();
      expect(stock).toEqual({ ...ZERO_STOCK, rice: 50 });
      for (const item of ITEMS) {
        expect(stock[item]).toBeGreaterThanOrEqual(0);
      }
    });
  });
});
