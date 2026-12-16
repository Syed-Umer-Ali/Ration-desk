"use server";

/**
 * R27, R28: server actions for the four screens.
 * Each action loads the rows it needs, lets lib/ration-desk.ts decide, and saves
 * inside one transaction. Errors come back as { ok: false, error }, never as a crash.
 */

import { withDatabase, withTransaction } from "@/lib/db";
import {
  DB_DOWN_MESSAGE,
  deskDataFromRows,
  familyFromRow,
  familyToRow,
  isUniqueViolation,
  planDistribution,
  rowToRation,
  stockRowsToStock,
  type FamilyRow,
  type RationRow,
  type StockRow,
} from "@/lib/db-map";
import {
  ITEMS,
  createRationDesk,
  type Family,
  type FamilyInput,
  type Item,
  type MonthlyReport,
  type Result,
  type Status,
} from "@/lib/ration-desk";

const FAMILY_COLUMNS = "cnic, name, phone, area, members, income, status";
const STOCK_COLUMNS = "item, amount";
// ration_date is read as text so a DATE column never drifts to another day by time zone.
const RATION_COLUMNS = "slip, cnic, ration_date::text AS ration_date, month, size, flour, rice, sugar, oil, daal";
const DUPLICATE_FAMILY = "This CNIC is already registered.";
const ALREADY_RECEIVED = (month: string) => `This family already received ration for ${month}.`;

function monthOf(date: string): string {
  return typeof date === "string" ? date.trim().slice(0, 7) : "";
}

// ---------------------------------------------------------------------------
// Families
// ---------------------------------------------------------------------------

export async function loadFamilies(): Promise<
  { ok: true; families: Family[] } | { ok: false; error: string }
> {
  try {
    const rows = await withDatabase(async (client) => {
      const result = await client.query<FamilyRow>(
        `SELECT ${FAMILY_COLUMNS} FROM families ORDER BY id NULLS LAST, cnic`,
      );
      return result.rows;
    });
    return { ok: true, families: rows.map(familyFromRow) };
  } catch {
    return { ok: false, error: DB_DOWN_MESSAGE };
  }
}

export async function registerFamily(
  input: FamilyInput,
): Promise<Result<{ status: Status; family: Family }>> {
  try {
    return await withTransaction(async (client) => {
      const existing = await client.query<FamilyRow>(
        `SELECT ${FAMILY_COLUMNS} FROM families ORDER BY id NULLS LAST, cnic`,
      );
      // R1 to R10: the rules file checks the input and decides the status.
      const desk = createRationDesk({ families: existing.rows.map(familyFromRow) });
      const result = desk.registerFamily(input);
      if (!result.ok) {
        return result;
      }
      const family = desk.getFamily(input.cnic);
      if (!family) {
        return { ok: false as const, error: "Internal error: family not found after registration." };
      }
      const row = familyToRow(family);
      const inserted = await client.query(
        `INSERT INTO families (cnic, name, phone, area, members, income, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (cnic) DO NOTHING
         RETURNING cnic`,
        [row.cnic, row.name, row.phone, row.area, row.members, row.income, row.status],
      );
      if (inserted.rowCount === 0) {
        return { ok: false as const, error: DUPLICATE_FAMILY };
      }
      return { ok: true as const, status: family.status, family };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: DUPLICATE_FAMILY };
    }
    return { ok: false, error: DB_DOWN_MESSAGE };
  }
}

// ---------------------------------------------------------------------------
// Stock
// ---------------------------------------------------------------------------

async function selectStockRows(client: {
  query: (text: string) => Promise<{ rows: StockRow[] }>;
}): Promise<StockRow[]> {
  const result = await client.query(`SELECT ${STOCK_COLUMNS} FROM stock`);
  return result.rows;
}

export async function loadStock(): Promise<
  { ok: true; stock: Record<Item, number>; low: Item[] } | { ok: false; error: string }
> {
  try {
    const rows = await withDatabase((client) => selectStockRows(client));
    const stock = stockRowsToStock(rows);
    const low = createRationDesk({ stock }).getLowStockItems();
    return { ok: true, stock, low };
  } catch {
    return { ok: false, error: DB_DOWN_MESSAGE };
  }
}

export async function addStock(
  item: string,
  quantity: number,
): Promise<Result<{ stock: Record<Item, number>; low: Item[] }>> {
  try {
    // R11, R12, R14: the rules file checks the item and quantity first.
    const check = createRationDesk().addStock(item, quantity);
    if (!check.ok) {
      return check;
    }
    return await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO stock (item, amount) VALUES ($1, $2)
         ON CONFLICT (item) DO UPDATE SET amount = stock.amount + EXCLUDED.amount`,
        [item, quantity],
      );
      const rows = await selectStockRows(client);
      const stock = stockRowsToStock(rows);
      const low = createRationDesk({ stock }).getLowStockItems();
      return { ok: true as const, stock, low };
    });
  } catch {
    return { ok: false, error: DB_DOWN_MESSAGE };
  }
}

// ---------------------------------------------------------------------------
// Distribution
// ---------------------------------------------------------------------------

export async function giveRation(
  cnic: string,
  date: string,
): Promise<Result<{ slip: string; package: Record<Item, number>; family: Family }>> {
  try {
    return await withTransaction(async (client) => {
      // R28-d: lock the slip counter and the stock rows first, so a second volunteer
      // waits here and then sees the ration this one just saved.
      const counter = await client.query<{ value: number }>(
        "SELECT value FROM counters WHERE name = 'next_slip' FOR UPDATE",
      );
      const stockRows = await client.query<StockRow>(`SELECT ${STOCK_COLUMNS} FROM stock FOR UPDATE`);
      const familyRows = await client.query<FamilyRow>(
        `SELECT ${FAMILY_COLUMNS} FROM families ORDER BY id NULLS LAST, cnic`,
      );
      const rationRows = await client.query<RationRow>(`SELECT ${RATION_COLUMNS} FROM rations`);
      const nextSlip = counter.rows[0]?.value ?? 1;

      const desk = createRationDesk(
        deskDataFromRows(familyRows.rows, stockRows.rows, rationRows.rows, nextSlip),
      );
      const stockBefore = stockRowsToStock(stockRows.rows);

      // R16 to R21: the rules file checks everything in the right order.
      const result = desk.distribute(cnic, date);
      if (!result.ok) {
        // R28-c: a refusal plans no writes and the transaction commits nothing.
        return result;
      }
      const family = desk.getFamily(cnic);
      if (!family) {
        return { ok: false as const, error: "This CNIC is not registered." };
      }

      const plan = planDistribution(result, cnic, date, stockBefore, nextSlip);
      if (!plan.ok) {
        return plan;
      }

      const { ration, stock, next } = plan.writes;
      for (const itemName of ITEMS) {
        await client.query("UPDATE stock SET amount = $1 WHERE item = $2", [stock[itemName], itemName]);
      }
      await client.query(
        `INSERT INTO rations (slip, cnic, ration_date, month, size, flour, rice, sugar, oil, daal)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          ration.slip,
          ration.cnic,
          ration.ration_date,
          ration.month,
          ration.size,
          ration.flour,
          ration.rice,
          ration.sugar,
          ration.oil,
          ration.daal,
        ],
      );
      await client.query("UPDATE counters SET value = $1 WHERE name = 'next_slip'", [next]);

      return { ok: true as const, slip: ration.slip, package: result.package, family };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: ALREADY_RECEIVED(monthOf(date)) };
    }
    return { ok: false, error: DB_DOWN_MESSAGE };
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

export async function loadReport(
  month: string,
): Promise<
  { ok: true; report: MonthlyReport; families: Family[] } | { ok: false; error: string }
> {
  try {
    return await withDatabase(async (client) => {
      const familyRows = await client.query<FamilyRow>(
        `SELECT ${FAMILY_COLUMNS} FROM families ORDER BY id NULLS LAST, cnic`,
      );
      const rationRows = await client.query<RationRow>(`SELECT ${RATION_COLUMNS} FROM rations`);
      const families = familyRows.rows.map(familyFromRow);
      // R22 to R25: the rules file builds the report from rows only.
      const desk = createRationDesk({
        families,
        rations: rationRows.rows.map(rowToRation),
        lastSlip: 0,
      });
      return { ok: true as const, report: desk.getMonthlyReport(month), families };
    });
  } catch {
    return { ok: false, error: DB_DOWN_MESSAGE };
  }
}
