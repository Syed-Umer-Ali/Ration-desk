"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { loadFamilies, registerFamily } from "@/app/actions";
import { AREAS, maskCnic, type Family, type Status } from "@/lib/ration-desk";

const STATUS_LABELS: Record<Status, string> = {
  eligible: "Eligible",
  review: "Review (supervisor must check)",
  not_eligible: "Not eligible",
};

export default function FamiliesPage() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [cnic, setCnic] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState<string>(AREAS[0]);
  const [members, setMembers] = useState("1");
  const [income, setIncome] = useState("");
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const refresh = useCallback(async () => {
    const result = await loadFamilies();
    if (result.ok) {
      setFamilies(result.families);
    } else {
      setMessage({ kind: "error", text: result.error });
    }
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const membersNumber = members.trim() === "" ? NaN : Number(members);
      const incomeNumber = income.trim() === "" ? NaN : Number(income);

      const result = await registerFamily({
        name,
        cnic,
        phone,
        area,
        members: membersNumber,
        income: incomeNumber,
      });

      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }

      setMessage({
        kind: "success",
        text: `Family registered. Status: ${STATUS_LABELS[result.status]}.`,
      });
      setName("");
      setCnic("");
      setPhone("");
      setMembers("1");
      setIncome("");
      await refresh();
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

      <h1>Families</h1>
      <p className="muted">
        Register a family and the desk decides its status from the monthly income per person.
      </p>

      <section className="card">
        <h2>Register a family</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <label>
              Head of family name
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Rashid Ali"
              />
            </label>

            <label>
              CNIC
              <input
                type="text"
                value={cnic}
                onChange={(event) => setCnic(event.target.value)}
                placeholder="42101-1234567-1"
              />
            </label>

            <label>
              Phone
              <input
                type="text"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="03001234567"
              />
            </label>

            <label>
              Area
              <select value={area} onChange={(event) => setArea(event.target.value)}>
                {AREAS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Family members (1 to 20)
              <input
                type="number"
                value={members}
                onChange={(event) => setMembers(event.target.value)}
                min={1}
                max={20}
                step={1}
              />
            </label>

            <label>
              Monthly income of the whole family (Rs)
              <input
                type="number"
                value={income}
                onChange={(event) => setIncome(event.target.value)}
                min={0}
                step={1}
                placeholder="e.g. 40000"
              />
            </label>
          </div>

          <button type="submit" disabled={saving}>
            Register
          </button>
        </form>

        {message ? (
          <p className={`message ${message.kind}`} role="status">
            {message.text}
          </p>
        ) : null}
      </section>

      <section className="card">
        <h2>Registered families ({families.length})</h2>
        {!ready ? (
          <p className="muted">Loading...</p>
        ) : families.length === 0 ? (
          <p className="muted">No families registered yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>CNIC</th>
                  <th>Area</th>
                  <th>Members</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {families.map((family) => (
                  <tr key={family.cnic}>
                    <td>{family.name}</td>
                    <td>{maskCnic(family.cnic)}</td>
                    <td>{family.area}</td>
                    <td>{family.members}</td>
                    <td>
                      <span className={`badge ${family.status}`}>{STATUS_LABELS[family.status]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
