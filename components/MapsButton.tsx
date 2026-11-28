/** Hands navigation to Google Maps. Free for everyone. */
export default function MapsButton({ href }: { href: string }) {
  return (
    <>
      <a className="btn main" href={href} target="_blank" rel="noopener noreferrer">
        Ride it in Google Maps
      </a>
      <p className="dim small" style={{ marginTop: 6 }}>
        Download Google&apos;s offline map of the area before you go.
      </p>
    </>
  );
}
