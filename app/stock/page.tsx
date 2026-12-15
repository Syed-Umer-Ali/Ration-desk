"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ITEMS,
  createRationDesk,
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

const PACKAGE_ROWS = [
  { name: "Small", members: "1 to 4 members", amounts: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 } },
  { name: "Large", members: "5 or more members", amounts: { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 } },
] as const;

function emptyStock(): Record<Item, number> {
  return { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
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

export default function StockPage() {
  const deskRef = useRef<RationDesk | null>(null);
  const [stock, setStock] = useState<Record<Item, number>>(emptyStock());
  const [lowItems, setLowItems] = useState<Item[]>([]);
  const [ready, setReady] = useState(false);

  const [item, setItem] = useState<Item>("flour");
  const [quantity, setQuantity] = useState("");
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);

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
    setReady(true);
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const desk = deskRef.current;
    if (!desk) return;

    const amount = quantity.trim() === "" ? NaN : Number(quantity);
    const result = desk.addStock(item, amount);

    if (!result.ok) {
      setMessage({ kind: "error", text: result.error });
      return;
    }

    saveDesk(desk);
    setStock(readStock(desk));
    setLowItems(desk.getLowStockItems());
    setMessage({
      kind: "success",
      text: `Added ${amount} ${ITEM_UNITS[item]} of ${ITEM_LABELS[item].toLowerCase()}.`,
    });
    setQuantity("");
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

      <h1>Stock</h1>
      <p className="muted">
        Add stock when it arrives and check which items are running low. An item is running low when
        it has 10 or less.
      </p>

      <section className="card">
        <h2>Add stock</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <label>
              Item
              <select value={item} onChange={(event) => setItem(event.target.value as Item)}>
                {ITEMS.map((value) => (
                  <option key={value} value={value}>
                    {ITEM_LABELS[value]} ({ITEM_UNITS[value]})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Quantity ({ITEM_UNITS[item]})
              <input
                type="number"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                min={1}
                step={1}
                placeholder="e.g. 50"
              />
            </label>
          </div>

          <button type="submit">Add stock</button>
        </form>

        {message ? (
          <p className={`message ${message.kind}`} role="status">
            {message.text}
          </p>
        ) : null}
      </section>

      <section className="card">
        <h2>Current stock</h2>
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
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ITEMS.map((value) => {
                    const isLow = lowItems.includes(value);
                    return (
                      <tr key={value}>
                        <td>{ITEM_LABELS[value]}</td>
                        <td>{stock[value]}</td>
                        <td>{ITEM_UNITS[value]}</td>
                        <td>
                          <span className={`badge ${isLow ? "review" : "eligible"}`}>
                            {isLow ? "Running low" : "Enough"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h2>Ration packages</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Package</th>
                <th>Family size</th>
                {ITEMS.map((value) => (
                  <th key={value}>
                    {ITEM_LABELS[value]} ({ITEM_UNITS[value]})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PACKAGE_ROWS.map((row) => (
                <tr key={row.name}>
                  <td>
                    <strong>{row.name}</strong>
                  </td>
                  <td>{row.members}</td>
                  {ITEMS.map((value) => (
                    <td key={value}>{row.amounts[value]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
