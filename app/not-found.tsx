import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ maxWidth: 640 }}>
      <h1>Page not found</h1>
      <p style={{ marginTop: 12 }}>That road is not on our map.</p>
      <p style={{ marginTop: 16 }}>
        <Link className="btn main" href="/routes">
          See the routes
        </Link>
      </p>
    </main>
  );
}
