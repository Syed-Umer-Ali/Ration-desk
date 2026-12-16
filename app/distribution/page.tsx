"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { giveRation, loadStock } from "@/app/actions";
import { ITEMS, maskCnic, type Item } from "@/lib/ration-desk";

const ITEM_LABELS: Record<Item, string> = {
  flour: "Flour",
  rice: "Rice",
  sugar: "Sugar",
  oil: "Oil",
  daal: "Daal",
};

const ITEM_UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

type Slip = {
  slip: string;
  name: string;
  cnic: string;
  area: string;
  date: string;
  packageName: "Small" | "Large";
  members: number;
  amounts: Record<Item, number>;
};

function emptyStock(): Record<Item, number> {
  return { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
}

function todayString(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export default function DistributionPage() {
  const [ready, setReady] = useState(false);
  const [stock, setStock] = useState<Record<Item, number>>(emptyStock());
  const [lowItems, setLowItems] = useState<Item[]>([]);
  const [stockError, setStockError] = useState<string | null>(null);

  const [cnic, setCnic] = useState("");
  const [date, setDate] = useState("");
  const [slip, setSlip] = useState<Slip | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const refreshStock = useCallback(async () => {
    const result = await loadStock();
    if (result.ok) {
      setStock(result.stock);
      setLowItems(result.low);
      setStockError(null);
    } else {
      setStockError(result.error);
    }
  }, []);

  useEffect(() => {
    setDate(todayString());
    setReady(true);
    void refreshStock();
  }, [refreshStock]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const result = await giveRation(cnic, date);
      await refreshStock();

      if (!result.ok) {
        setSlip(null);
        setError(result.error);
        return;
      }

      setError(null);
      setSlip({
        slip: result.slip,
        name: result.family.name,
        cnic: maskCnic(result.family.cnic),
        area: result.family.area,
        date: date.trim(),
        packageName: result.family.members <= 4 ? "Small" : "Large",
        members: result.family.members,
        amounts: result.package,
      });
      setCnic("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main>
      <nav className="menu" aria-label="Main menu">
        <Link href="/">Home</Link>
        <Link href="/families">Families</Link>
        <Link href="/stock">Stock</Link>
        <Link href="/distribution">Distribution</Link>
        <Link href="/report">Report</Link>
      </nav>

      <h1>Distribution day</h1>
      <p className="muted">
        Enter the CNIC of an eligible family and give its monthly ration. Each family gets ration only
        once per month, and only when enough stock is there.
      </p>

      <section className="card">
        <h2>Give ration</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <label>
              Family CNIC
              <input
                type="text"
                value={cnic}
                onChange={(event) => setCnic(event.target.value)}
                placeholder="42101-1234567-1"
              />
            </label>

            <label>
              Date
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
          </div>

          <button type="submit" disabled={saving}>
            Give ration
          </button>
        </form>

        {error ? (
          <p className="message error" role="alert">
            {error}
          </p>
        ) : null}

        {slip ? (
          <div className="slip">
            <h2>Ration slip: {slip.slip}</h2>
            <dl>
              <dt>Slip number</dt>
              <dd>{slip.slip}</dd>
              <dt>Family name</dt>
              <dd>{slip.name}</dd>
              <dt>CNIC</dt>
              <dd>{slip.cnic}</dd>
              <dt>Area</dt>
              <dd>{slip.area}</dd>
              <dt>Date</dt>
              <dd>{slip.date}</dd>
              <dt>Package</dt>
              <dd>
                {slip.packageName} ({slip.members} {slip.members === 1 ? "member" : "members"})
              </dd>
            </dl>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Amount given</th>
                    <th>Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {ITEMS.map((item) => (
                    <tr key={item}>
                      <td>{ITEM_LABELS[item]}</td>
                      <td>{slip.amounts[item]}</td>
                      <td>{ITEM_UNITS[item]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </section>

      <section className="card">
        <h2>Stock after distribution</h2>
        {!ready ? (
          <p className="muted">Loading...</p>
        ) : stockError ? (
          <p className="message error" role="alert">
            {stockError}
          </p>
        ) : (
          <>
            {lowItems.length > 0 ? (
              <p className="warning" role="alert">
                <strong>Running low:</strong> {lowItems.map((value) => ITEM_LABELS[value]).join(", ")}.
                Please arrange more stock for these items.
              </p>
            ) : (
              <p className="message success">All items have enough stock.</p>
            )}

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Amount</th>
                    <th>Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {ITEMS.map((item) => (
                    <tr key={item}>
                      <td>{ITEM_LABELS[item]}</td>
                      <td>{stock[item]}</td>
                      <td>{ITEM_UNITS[item]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
