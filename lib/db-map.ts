/**
 * R27, R28: pure mapping between database rows and the rules' own data.
 *
 * No database connection here, so these helpers can be tested without Neon.
 * All business rules stay in lib/ration-desk.ts.
 */

import { ITEMS, type Family, type Item, type Status } from "./ration-desk";

export type FamilyRow = {
  cnic: string;
  name: string;
  phone: string;
  area: string;
  members: number;
  income: number;
  status: Status;
};

export type StockRow = { item: Item; amount: number };

export type RationRow = {
  slip: string;
  cnic: string;
  ration_date: string;
  month: string;
  size: "Small" | "Large";
  flour: number;
  rice: number;
  sugar: number;
  oil: number;
  daal: number;
};

export type RationRecord = {
  slip: string;
  cnic: string;
  date: string;
  package: Record<Item, number>;
};

function zeroStock(): Record<Item, number> {
  return { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
}

/** R27: a Family as stored in the families table. */
export function familyToRow(family: Family): FamilyRow {
  return {
    cnic: family.cnic,
    name: family.name,
    phone: family.phone,
    area: family.area,
    members: family.members,
    income: family.income,
    status: family.status,
  };
}

/** R27: a families row as the app's Family type. */
export function familyFromRow(row: FamilyRow): Family {
  return {
    cnic: row.cnic,
    name: row.name,
    phone: row.phone,
    area: row.area,
    members: row.members,
    income: row.income,
    status: row.status,
  };
}

/** R27: stock rows (item, amount) to the rules' stock shape. Missing items are 0. */
export function stockRowsToStock(rows: StockRow[]): Record<Item, number> {
  const stock = zeroStock();
  for (const row of rows) {
    if ((ITEMS as readonly string[]).includes(row.item)) {
      const amount = Number(row.amount);
      if (Number.isFinite(amount) && amount >= 0) {
        stock[row.item] += amount;
      }
    }
  }
  return stock;
}

export function stockToRows(stock: Record<Item, number>): StockRow[] {
  return ITEMS.map((item) => ({ item, amount: stock[item] }));
}

/** R27: a given ration (slip, family, date, package) as a rations row. */
export function rationToRow(
  slip: string,
  cnic: string,
  date: string,
  pack: Record<Item, number>,
): RationRow {
  return {
    slip,
    cnic,
    ration_date: date,
    month: date.slice(0, 7),
    size: pack.flour === 20 ? "Large" : "Small",
    flour: pack.flour,
    rice: pack.rice,
    sugar: pack.sugar,
    oil: pack.oil,
    daal: pack.daal,
  };
}

/** R27: a DATE value as YYYY-MM-DD, whether the driver returns text or a local-midnight Date. */
function dateText(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  return String(value).slice(0, 10);
}

/** R27: a rations row as a ration record the rules understand. */
export function rowToRation(row: RationRow): RationRecord {
  return {
    slip: row.slip,
    cnic: row.cnic,
    date: dateText(row.ration_date),
    package: {
      flour: Number(row.flour),
      rice: Number(row.rice),
      sugar: Number(row.sugar),
      oil: Number(row.oil),
      daal: Number(row.daal),
    },
  };
}

/**
 * R27: builds the saved-desk shape from database rows.
 * `nextSlip` is the counter value (1 means the next ration gets R-0001),
 * while the rules store `lastSlip` (the number of the last slip given).
 */
export function deskDataFromRows(
  families: FamilyRow[],
  stock: StockRow[],
  rations: RationRow[],
  nextSlip: number,
): unknown {
  const next = Number.isInteger(nextSlip) && nextSlip >= 1 ? nextSlip : 1;
  return {
    families: families.map(familyFromRow),
    stock: stockRowsToStock(stock),
    rations: rations.map(rowToRation),
    lastSlip: next - 1,
  };
}

/** R27-d, R28-d: turns the slip counter into the slip text and the next counter value. */
export function nextSlipValue(counter: number): { slip: string; next: number } {
  const value = Number.isInteger(counter) && counter >= 1 ? counter : 1;
  return { slip: `R-${String(value).padStart(4, "0")}`, next: value + 1 };
}

export const DB_DOWN_MESSAGE =
  "The database is not reachable right now. Nothing was saved. Try again in a moment.";

export type DistributionPlan =
  | {
      ok: true;
      writes: { ration: RationRow; stock: Record<Item, number>; next: number };
    }
  | { ok: false; error: string; writes: [] };

/**
 * R28-c: turns the rules' answer into the exact list of database writes.
 * A refusal plans no writes at all, so the database stays exactly as it was.
 */
export function planDistribution(
  result: { ok: true; slip: string; package: Record<Item, number> } | { ok: false; error: string },
  cnic: string,
  date: string,
  stock: Record<Item, number>,
  nextSlip: number,
): DistributionPlan {
  if (!result.ok) {
    return { ok: false, error: result.error, writes: [] };
  }
  const after = { ...stock };
  for (const item of ITEMS) {
    after[item] -= result.package[item];
  }
  return {
    ok: true,
    writes: {
      ration: rationToRow(result.slip, cnic.trim(), date.trim(), result.package),
      stock: after,
      next: nextSlip + 1,
    },
  };
}

/** True when an error (or something in its cause chain) is Postgres unique violation 23505. */
export function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current; depth += 1) {
    const candidate = current as { code?: unknown; cause?: unknown };
    if (candidate.code === "23505") {
      return true;
    }
    current = candidate.cause;
  }
  return false;
}
