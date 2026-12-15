/**
 * Ration Desk: the business rules.
 *
 * This file is the "contract". The lead's hidden tests call these exact names,
 * so keep every name, input and output below. You build the insides.
 *
 * Rules for this file:
 * - Only rules and data here. No React, no page code, no localStorage, no database.
 * - Every function returns a result. It never shows anything on the screen.
 */

export const AREAS = ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"] as const;
export const ITEMS = ["flour", "rice", "sugar", "oil", "daal"] as const;

export type Area = (typeof AREAS)[number];
export type Item = (typeof ITEMS)[number];
export type Status = "eligible" | "review" | "not_eligible";

/** What the volunteer types when registering a family. */
export type FamilyInput = {
  name: string;
  cnic: string; // like "42101-1234567-1"
  phone: string; // like "03001234567"
  area: string;
  members: number;
  income: number; // monthly income of the whole family, in rupees
};

export type Family = FamilyInput & { status: Status };

/** Every action returns { ok: true, ... } or { ok: false, error: "clear message" }. */
export type Fail = { ok: false; error: string };
export type Result<T = object> = ({ ok: true } & T) | Fail;

export type MonthlyReport = {
  familiesServed: number;
  byArea: Record<Area, number>; // every area, 0 if nobody was served there
  stockUsed: Record<Item, number>; // every item, 0 if none was used
  notServed: string[]; // CNICs of eligible families not served in this month, in the order they were registered
};

/** All saved data. The page saves this (for example in localStorage) and gives it back next time. */
export type DeskData = unknown;

export type RationDesk = {
  registerFamily(input: FamilyInput): Result<{ status: Status }>;
  getFamily(cnic: string): Family | undefined;
  addStock(item: string, quantity: number): Result;
  getStock(): Record<Item, number>;
  getLowStockItems(): Item[];
  distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }>; // date like "2026-12-14"
  getMonthlyReport(month: string): MonthlyReport; // month like "2026-12"
  getData(): DeskData;
};

/** Hides the middle of a CNIC: "42101-1234567-1" becomes "42101-*******-1". */
export function maskCnic(cnic: string): string {
  const match = /^(\d{5})-\d{7}-(\d)$/.exec(cnic.trim());
  if (match) {
    return `${match[1]}-*******-${match[2]}`;
  }
  return "*******";
}

// ---------------------------------------------------------------------------
// Internal data (not exported: the page only uses getData() and saved data)
// ---------------------------------------------------------------------------

type RationRecord = {
  slip: string;
  cnic: string;
  date: string;
  package: Record<Item, number>;
};

type StoredData = {
  families: Family[];
  stock: Record<Item, number>;
  rations: RationRecord[];
  lastSlip: number;
};

const CNIC_PATTERN = /^\d{5}-\d{7}-\d$/;
const PHONE_PATTERN = /^03\d{9}$/;

const FAMILY_ERRORS = {
  name: "Please enter the name of the head of the family.",
  cnic: "CNIC must look like 42101-1234567-1 (5 digits, dash, 7 digits, dash, 1 digit).",
  phone: "Phone must be 11 digits and start with 03, like 03001234567.",
  area: "Area must be one of: Naya Nazimabad, Orangi, Korangi, Lyari, Malir.",
  members: "Family members must be a whole number from 1 to 20.",
  income: "Monthly income must be a whole number of rupees (0 or more).",
  duplicate: "This CNIC is already registered.",
};

const STOCK_ERRORS = {
  item: "Item must be one of: flour, rice, sugar, oil, daal.",
  quantity: "Quantity must be a whole number above 0.",
};

/** R14: an item is running low when its stock is 10 or less. */
const LOW_STOCK_LEVEL = 10;

/** R13: the two ration packages. */
const PACKAGES: Record<"Small" | "Large", Record<Item, number>> = {
  Small: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
  Large: { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 },
};

/** R13: families of 1 to 4 members get Small, 5 or more get Large. */
function getPackage(members: number): Record<Item, number> {
  return { ...(members <= 4 ? PACKAGES.Small : PACKAGES.Large) };
}

function emptyStock(): Record<Item, number> {
  return { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
}

function emptyData(): StoredData {
  return { families: [], stock: emptyStock(), rations: [], lastSlip: 0 };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isArea(value: unknown): value is Area {
  return typeof value === "string" && (AREAS as readonly string[]).includes(value);
}

function isItem(value: unknown): value is Item {
  return typeof value === "string" && (ITEMS as readonly string[]).includes(value);
}

/** Copies saved data into the internal shape, ignoring anything that is missing or wrong. */
function loadData(saved: DeskData): StoredData {
  const data = emptyData();
  if (!isRecord(saved)) {
    return data;
  }

  if (Array.isArray(saved.families)) {
    data.families = saved.families
      .filter(isRecord)
      .map((family) => ({ ...(family as unknown as Family) }));
  }

  if (isRecord(saved.stock)) {
    for (const item of ITEMS) {
      const amount = saved.stock[item];
      data.stock[item] = typeof amount === "number" && Number.isFinite(amount) && amount >= 0 ? amount : 0;
    }
  }

  if (Array.isArray(saved.rations)) {
    data.rations = saved.rations
      .filter(isRecord)
      .map((ration) => ({
        ...(ration as unknown as RationRecord),
        package: { ...((ration.package as Record<Item, number>) ?? emptyStock()) },
      }));
  }

  if (typeof saved.lastSlip === "number" && Number.isInteger(saved.lastSlip) && saved.lastSlip >= 0) {
    data.lastSlip = saved.lastSlip;
  }

  return data;
}

/** Returns the first thing that is wrong with a new family, or undefined when it is valid. */
function checkFamily(input: FamilyInput, families: Family[]): string | undefined {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const cnic = typeof input.cnic === "string" ? input.cnic.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";

  if (name.length === 0) return FAMILY_ERRORS.name;
  if (!CNIC_PATTERN.test(cnic)) return FAMILY_ERRORS.cnic;
  if (!PHONE_PATTERN.test(phone)) return FAMILY_ERRORS.phone;
  if (!isArea(input.area)) return FAMILY_ERRORS.area;
  if (!Number.isInteger(input.members) || input.members < 1 || input.members > 20) {
    return FAMILY_ERRORS.members;
  }
  if (!Number.isInteger(input.income) || input.income < 0) return FAMILY_ERRORS.income;
  if (families.some((family) => family.cnic === cnic)) return FAMILY_ERRORS.duplicate;

  return undefined;
}

/** R8: decides the status from income per person, without rounding. */
function decideStatus(members: number, income: number): Status {
  if (income <= 8000 * members) return "eligible";
  if (income <= 12000 * members) return "review";
  return "not_eligible";
}

/**
 * Makes a desk. With saved data (from getData), it continues from that data.
 * Each desk keeps its own data: two desks never share families, stock or slips.
 */
export function createRationDesk(saved?: DeskData): RationDesk {
  const data: StoredData = loadData(saved);

  return {
    registerFamily(input: FamilyInput): Result<{ status: Status }> {
      const problem = checkFamily(input, data.families);
      if (problem) {
        return { ok: false, error: problem };
      }

      const members = input.members;
      const income = input.income;
      const status = decideStatus(members, income);

      data.families.push({
        name: input.name.trim(),
        cnic: input.cnic.trim(),
        phone: input.phone.trim(),
        area: input.area,
        members,
        income,
        status,
      });

      return { ok: true, status };
    },

    getFamily(cnic: string): Family | undefined {
      const wanted = typeof cnic === "string" ? cnic.trim() : "";
      const family = data.families.find((item) => item.cnic === wanted);
      return family ? { ...family } : undefined;
    },

    addStock(item: string, quantity: number): Result {
      if (!isItem(item)) {
        return { ok: false, error: STOCK_ERRORS.item };
      }
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return { ok: false, error: STOCK_ERRORS.quantity };
      }

      data.stock[item] += quantity;
      return { ok: true };
    },

    getStock(): Record<Item, number> {
      return { ...data.stock };
    },

    getLowStockItems(): Item[] {
      return ITEMS.filter((item) => data.stock[item] <= LOW_STOCK_LEVEL);
    },

    distribute(_cnic: string, _date: string): Result<{ slip: string; package: Record<Item, number> }> {
      throw new Error("Not built yet");
    },

    getMonthlyReport(_month: string): MonthlyReport {
      throw new Error("Not built yet");
    },

    getData(): DeskData {
      return {
        families: data.families.map((family) => ({ ...family })),
        stock: { ...data.stock },
        rations: data.rations.map((ration) => ({
          ...ration,
          package: { ...ration.package },
        })),
        lastSlip: data.lastSlip,
      };
    },
  };
}
