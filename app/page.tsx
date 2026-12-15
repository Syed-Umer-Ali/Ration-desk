import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Ration Desk</h1>
      <p className="muted">
        Monthly ration distribution for a welfare desk. Register families, add stock, give ration and
        see the monthly report.
      </p>

      <nav className="menu" aria-label="Main menu">
        <Link href="/families">Families</Link>
        <Link href="/stock">Stock</Link>
        <Link href="/distribution">Distribution</Link>
        <Link href="/report">Report</Link>
      </nav>

      <section className="card">
        <h2>What do you want to do?</h2>
        <ul className="home-links">
          <li>
            <Link href="/families">Register a family and see its status</Link>
          </li>
          <li>
            <Link href="/stock">Add stock and see which items are running low</Link>
          </li>
          <li>
            <Link href="/distribution">Give monthly ration and see the slip</Link>
          </li>
          <li>
            <Link href="/report">See the monthly report and download it as CSV</Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
