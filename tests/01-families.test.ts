import { describe, expect, it } from "vitest";
import {
  AREAS,
  createRationDesk,
  maskCnic,
  type FamilyInput,
} from "@/lib/ration-desk";

// Made-up data only.
function valid(overrides: Partial<FamilyInput> = {}): FamilyInput {
  return {
    name: "Rashid Ali",
    cnic: "42101-1234567-1",
    phone: "03001234567",
    area: "Orangi",
    members: 5,
    income: 40000, // exactly 8,000 per person -> eligible
    ...overrides,
  };
}

describe("Feature 1: Families", () => {
  describe("R1: name of the head of the family", () => {
    it("R1-a: empty name is refused and nothing is saved", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ name: "" }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });

    it("R1-b: name with only spaces is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ name: "   " }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });

    it("R1-c: valid family is saved with status eligible", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid());
      expect(result).toMatchObject({ ok: true, status: "eligible" });
      expect(desk.getFamily("42101-1234567-1")).toMatchObject({
        name: "Rashid Ali",
        cnic: "42101-1234567-1",
        area: "Orangi",
        members: 5,
        income: 40000,
        status: "eligible",
      });
    });
  });

  describe("R2: CNIC format", () => {
    it("R2-a: CNIC 42101-1234567-1 is accepted", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ cnic: "42101-1234567-1" }));
      expect(result.ok).toBe(true);
    });

    it("R2-b: CNIC without dashes is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ cnic: "4210112345671" }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("4210112345671")).toBeUndefined();
    });

    it("R2-c: CNIC with 4 digits in first part is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ cnic: "4210-1234567-1" }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("4210-1234567-1")).toBeUndefined();
    });

    it("R2-d: CNIC with 6 digits in middle part is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ cnic: "42101-123456-1" }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-123456-1")).toBeUndefined();
    });

    it("R2-e: CNIC with spaces instead of dashes is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ cnic: "42101 1234567 1" }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101 1234567 1")).toBeUndefined();
    });
  });

  describe("R3: phone", () => {
    it("R3-a: phone with 10 digits is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ phone: "0300123456" }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });

    it("R3-b: phone with 12 digits is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ phone: "030012345678" }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });

    it("R3-c: phone not starting with 03 is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ phone: "04001234567" }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });

    it("R3-d: valid phone 03001234567 is accepted", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ phone: "03001234567" }));
      expect(result.ok).toBe(true);
    });

    it("R3-e: phone with a letter is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ phone: "0300123456a" }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });
  });

  describe("R4: area", () => {
    it("R4-a: unknown area is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ area: "Saddar" }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });

    it("R4-b: all five areas are accepted", () => {
      const desk = createRationDesk();
      AREAS.forEach((area, index) => {
        const cnic = `42101-123456${index}-1`;
        const result = desk.registerFamily(valid({ area, cnic }));
        expect(result.ok).toBe(true);
        expect(desk.getFamily(cnic)?.area).toBe(area);
      });
    });
  });

  describe("R5: family members", () => {
    it("R5-a: 1 member is accepted", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 1, income: 5000 }));
      expect(result.ok).toBe(true);
      expect(desk.getFamily("42101-1234567-1")?.members).toBe(1);
    });

    it("R5-b: 20 members is accepted", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 20, income: 100000 }));
      expect(result.ok).toBe(true);
      expect(desk.getFamily("42101-1234567-1")?.members).toBe(20);
    });

    it("R5-c: 0 members is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 0 }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });

    it("R5-d: 21 members is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 21 }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });

    it("R5-e: 2.5 members is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 2.5 }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });
  });

  describe("R6: monthly income", () => {
    it("R6-a: income 0 is accepted as eligible", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ income: 0 }));
      expect(result).toMatchObject({ ok: true, status: "eligible" });
      expect(desk.getFamily("42101-1234567-1")?.income).toBe(0);
    });

    it("R6-b: negative income is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ income: -5000 }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });

    it("R6-c: income 25000.5 is refused", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ income: 25000.5 }));
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    });
  });

  describe("R7: same CNIC cannot be registered twice", () => {
    it("R7-a: a second family with the same CNIC is refused and the first stays", () => {
      const desk = createRationDesk();
      expect(desk.registerFamily(valid()).ok).toBe(true);
      const result = desk.registerFamily(
        valid({ name: "Salma Bibi", phone: "03111234567", area: "Lyari", members: 2, income: 10000 }),
      );
      expect(result.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toMatchObject({
        name: "Rashid Ali",
        area: "Orangi",
        members: 5,
        income: 40000,
        status: "eligible",
      });
    });
  });

  describe("R8: status by income per person", () => {
    it("R8-a: exactly 8000 per person is eligible", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 5, income: 40000 }));
      expect(result).toMatchObject({ ok: true, status: "eligible" });
    });

    it("R8-b: 8000.25 per person is review", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 4, income: 32001 }));
      expect(result).toMatchObject({ ok: true, status: "review" });
      expect(desk.getFamily("42101-1234567-1")?.status).toBe("review");
    });

    it("R8-c: exactly 12000 per person is review", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 4, income: 48000 }));
      expect(result).toMatchObject({ ok: true, status: "review" });
    });

    it("R8-d: 12001 per person is not eligible", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 4, income: 48004 }));
      expect(result).toMatchObject({ ok: true, status: "not_eligible" });
      expect(desk.getFamily("42101-1234567-1")?.status).toBe("not_eligible");
    });

    it("R8-e: 32000 for 4 members is eligible", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 4, income: 32000 }));
      expect(result).toMatchObject({ ok: true, status: "eligible" });
    });

    it("R8-f: 25000 per person is not eligible", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ members: 2, income: 50000 }));
      expect(result).toMatchObject({ ok: true, status: "not_eligible" });
    });
  });

  describe("R9: CNIC is masked", () => {
    it("R9-a: CNIC 42101-1234567-1 is masked", () => {
      expect(maskCnic("42101-1234567-1")).toBe("42101-*******-1");
    });

    it("R9-b: CNIC 35202-7654321-9 is masked", () => {
      expect(maskCnic("35202-7654321-9")).toBe("35202-*******-9");
    });
  });

  describe("R10: wrong input saves nothing and shows a clear message", () => {
    it("R10-a: a refused CNIC is not saved and can later be registered correctly", () => {
      const desk = createRationDesk();
      const refused = desk.registerFamily(valid({ phone: "0300123456" }));
      expect(refused.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toBeUndefined();

      const accepted = desk.registerFamily(valid({ phone: "03001234567" }));
      expect(accepted.ok).toBe(true);
      expect(desk.getFamily("42101-1234567-1")?.phone).toBe("03001234567");
    });

    it("R10-b: a refusal does not change an existing family", () => {
      const desk = createRationDesk();
      expect(desk.registerFamily(valid()).ok).toBe(true);
      const refused = desk.registerFamily(
        valid({ cnic: "42101-7654321-9", name: "", phone: "123" }),
      );
      expect(refused.ok).toBe(false);
      expect(desk.getFamily("42101-1234567-1")).toMatchObject({
        name: "Rashid Ali",
        status: "eligible",
      });
      expect(desk.getFamily("42101-7654321-9")).toBeUndefined();
    });

    it("R10-c: a refusal returns a non-empty error message", () => {
      const desk = createRationDesk();
      const result = desk.registerFamily(valid({ phone: "0300123456" }));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.trim().length).toBeGreaterThan(0);
      }
    });
  });
});
