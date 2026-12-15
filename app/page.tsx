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
      </nav>

      <section className="card">
        <h2>What do you want to do?</h2>
        <ul className="home-links">
          <li>
            <Link href="/families">Register a family and see its status</Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
