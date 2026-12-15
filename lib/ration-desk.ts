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

const DISTRIBUTION_ERRORS = {
  notRegistered: "This CNIC is not registered.",
  review: "This family is under review. A supervisor must check it before ration can be given.",
  notEligible: "This family is not eligible for ration.",
  invalidDate: "Date must be a real date in the form YYYY-MM-DD.",
  alreadyReceived: (month: string) => `This family already received ration for ${month}.`,
  notEnoughStock: (items: Item[]) =>
    `Not enough stock for: ${items.map((item) => ITEM_LABELS[item]).join(", ")}.`,
};

const ITEM_LABELS: Record<Item, string> = {
  flour: "flour",
  rice: "rice",
  sugar: "sugar",
  oil: "oil",
  daal: "daal",
};

/** Checks that a date is a real calendar date written as YYYY-MM-DD. */
function isValidDate(date: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/** R21: slip numbers like R-0001, R-0002, ... */
function formatSlip(number: number): string {
  return `R-${String(number).padStart(4, "0")}`;
}

const ITEM_UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** R26: turns a monthly report into CSV text with the rows described in the spec. */
export function reportToCsv(month: string, report: MonthlyReport): string {
  const rows: (string | number)[][] = [];

  rows.push(["Ration Desk monthly report", month]);
  rows.push(["Families served", report.familiesServed]);
  rows.push([]);

  rows.push(["Families served by area"]);
  rows.push(["Area", "Families"]);
  for (const area of AREAS) {
    rows.push([area, report.byArea[area] ?? 0]);
  }
  rows.push([]);

  rows.push(["Stock used"]);
  rows.push(["Item", "Unit", "Quantity used"]);
  for (const item of ITEMS) {
    rows.push([item, ITEM_UNITS[item], report.stockUsed[item] ?? 0]);
  }
  rows.push([]);

  rows.push(["Eligible families not served"]);
  rows.push(["CNIC"]);
  for (const cnic of report.notServed) {
    rows.push([cnic]);
  }

  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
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

    distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }> {
      const wanted = typeof cnic === "string" ? cnic.trim() : "";

      // R17: the CNIC must be registered.
      const family = data.families.find((item) => item.cnic === wanted);
      if (!family) {
        return { ok: false, error: DISTRIBUTION_ERRORS.notRegistered };
      }

      // R16: only eligible families get ration.
      if (family.status === "review") {
        return { ok: false, error: DISTRIBUTION_ERRORS.review };
      }
      if (family.status !== "eligible") {
        return { ok: false, error: DISTRIBUTION_ERRORS.notEligible };
      }

      const day = typeof date === "string" ? date.trim() : "";
      if (!isValidDate(day)) {
        return { ok: false, error: DISTRIBUTION_ERRORS.invalidDate };
      }

      // R18: once per calendar month.
      const month = day.slice(0, 7);
      const alreadyReceived = data.rations.some(
        (ration) => ration.cnic === wanted && ration.date.slice(0, 7) === month,
      );
      if (alreadyReceived) {
        return { ok: false, error: DISTRIBUTION_ERRORS.alreadyReceived(month) };
      }

      // R19: every item must have enough stock before anything changes.
      const pkg = getPackage(family.members);
      const missing = ITEMS.filter((item) => data.stock[item] < pkg[item]);
      if (missing.length > 0) {
        return { ok: false, error: DISTRIBUTION_ERRORS.notEnoughStock(missing) };
      }

      // R20, R21: reduce stock, use the next slip number and save the ration.
      for (const item of ITEMS) {
        data.stock[item] -= pkg[item];
      }
      data.lastSlip += 1;
      const slip = formatSlip(data.lastSlip);
      data.rations.push({ slip, cnic: wanted, date: day, package: pkg });

      return { ok: true, slip, package: { ...pkg } };
    },

    getMonthlyReport(month: string): MonthlyReport {
      const wantedMonth = typeof month === "string" ? month.trim() : "";
      const rations = data.rations.filter(
        (ration) => typeof ration.date === "string" && ration.date.slice(0, 7) === wantedMonth,
      );
      const servedCnics = new Set(rations.map((ration) => ration.cnic));

      const byArea: Record<Area, number> = {
        "Naya Nazimabad": 0,
        Orangi: 0,
        Korangi: 0,
        Lyari: 0,
        Malir: 0,
      };

      const stockUsed = emptyStock();
      for (const ration of rations) {
        const family = data.families.find((item) => item.cnic === ration.cnic);
        if (family && isArea(family.area)) {
          byArea[family.area] += 1;
        }
        for (const item of ITEMS) {
          const amount = ration.package?.[item];
          if (typeof amount === "number" && Number.isFinite(amount)) {
            stockUsed[item] += amount;
          }
        }
      }

      const notServed = data.families
        .filter((family) => family.status === "eligible" && !servedCnics.has(family.cnic))
        .map((family) => family.cnic);

      return {
        familiesServed: servedCnics.size,
        byArea,
        stockUsed,
        notServed,
      };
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
