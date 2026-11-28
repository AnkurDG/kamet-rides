"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main style={{ maxWidth: 640 }}>
      <h1>Something went wrong</h1>
      <p style={{ marginTop: 12 }}>Try again. Routes you saved on this phone still open from the saved list.</p>
      <p style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="btn main" onClick={reset}>
          Try again
        </button>
        <a className="btn" href="/saved">
          Saved routes
        </a>
      </p>
    </main>
  );
}
