"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ITEMS,
  createRationDesk,
  maskCnic,
  type Item,
  type RationDesk,
} from "@/lib/ration-desk";

const STORAGE_KEY = "ration-desk-data";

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

function readStock(desk: RationDesk): Record<Item, number> {
  try {
    return desk.getStock();
  } catch {
    return emptyStock();
  }
}

function saveDesk(desk: RationDesk) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
  } catch {
    // The browser could not save. The page still works for now.
  }
}

export default function DistributionPage() {
  const deskRef = useRef<RationDesk | null>(null);
  const [ready, setReady] = useState(false);
  const [stock, setStock] = useState<Record<Item, number>>(emptyStock());
  const [lowItems, setLowItems] = useState<Item[]>([]);

  const [cnic, setCnic] = useState("");
  const [date, setDate] = useState("");
  const [slip, setSlip] = useState<Slip | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let saved: unknown = undefined;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      saved = raw ? JSON.parse(raw) : undefined;
    } catch {
      saved = undefined;
    }
    const desk = createRationDesk(saved);
    deskRef.current = desk;
    setStock(readStock(desk));
    setLowItems(desk.getLowStockItems());
    setDate(todayString());
    setReady(true);
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const desk = deskRef.current;
    if (!desk) return;

    const result = desk.distribute(cnic, date);
    setStock(readStock(desk));
    setLowItems(desk.getLowStockItems());

    if (!result.ok) {
      setSlip(null);
      setError(result.error);
      return;
    }

    saveDesk(desk);
    const family = desk.getFamily(cnic);
    setError(null);
    if (family) {
      setSlip({
        slip: result.slip,
        name: family.name,
        cnic: maskCnic(family.cnic),
        area: family.area,
        date: date.trim(),
        packageName: family.members <= 4 ? "Small" : "Large",
        members: family.members,
        amounts: result.package,
      });
    }
    setCnic("");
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

          <button type="submit">Give ration</button>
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
