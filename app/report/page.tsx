"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { loadReport } from "@/app/actions";
import {
  AREAS,
  ITEMS,
  maskCnic,
  reportToCsv,
  type Family,
  type Item,
  type MonthlyReport,
} from "@/lib/ration-desk";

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

function currentMonthString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function ReportPage() {
  const [ready, setReady] = useState(false);
  const [month, setMonth] = useState("");
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [families, setFamilies] = useState<Family[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadMonth = useCallback(async (value: string) => {
    const result = await loadReport(value);
    if (result.ok) {
      setReport(result.report);
      setFamilies(result.families);
      setError(null);
    } else {
      setReport(null);
      setError(result.error);
    }
  }, []);

  useEffect(() => {
    const thisMonth = currentMonthString();
    setMonth(thisMonth);
    void loadMonth(thisMonth).finally(() => setReady(true));
  }, [loadMonth]);

  function handleMonthChange(value: string) {
    setMonth(value);
    setReady(false);
    void loadMonth(value).finally(() => setReady(true));
  }

  function handleDownload() {
    if (!report) return;
    const csv = reportToCsv(month, report);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ration-report-${month || "month"}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function familyName(cnic: string): string {
    const family = families.find((item) => item.cnic === cnic);
    return family ? family.name : "Unknown family";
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

      <h1>Monthly report</h1>
      <p className="muted">
        Pick a month to see how many families got ration, where they came from, how much stock was
        used and which eligible families did not get ration.
      </p>

      <section className="card">
        <div className="report-toolbar">
          <label>
            Month
            <input
              type="month"
              value={month}
              onChange={(event) => handleMonthChange(event.target.value)}
            />
          </label>
          <button type="button" onClick={handleDownload} disabled={!ready || !report}>
            Download CSV
          </button>
        </div>
        {error ? (
          <p className="message error" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      {!ready || !report ? (
        <section className="card">
          <p className="muted">{error ? "Report could not be loaded." : "Loading..."}</p>
        </section>
      ) : (
        <>
          <section className="card">
            <h2>Families served</h2>
            <p className="big-number">{report.familiesServed}</p>
            <p className="muted">
              {report.familiesServed === 1 ? "family got ration" : "families got ration"} in {month || "this month"}
            </p>
          </section>

          <section className="card">
            <h2>Families served by area</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Area</th>
                    <th>Families served</th>
                  </tr>
                </thead>
                <tbody>
                  {AREAS.map((area) => (
                    <tr key={area}>
                      <td>{area}</td>
                      <td>{report.byArea[area]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2>Stock used</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Unit</th>
                    <th>Quantity used</th>
                  </tr>
                </thead>
                <tbody>
                  {ITEMS.map((item) => (
                    <tr key={item}>
                      <td>{ITEM_LABELS[item]}</td>
                      <td>{ITEM_UNITS[item]}</td>
                      <td>{report.stockUsed[item]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2>Eligible families not served ({report.notServed.length})</h2>
            {report.notServed.length === 0 ? (
              <p className="message success">Every eligible family got ration in this month.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>CNIC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.notServed.map((cnic) => (
                      <tr key={cnic}>
                        <td>{familyName(cnic)}</td>
                        <td>{maskCnic(cnic)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
