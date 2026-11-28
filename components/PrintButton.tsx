"use client";

export default function PrintButton() {
  return (
    <button className="btn main" onClick={() => print()}>
      Print or save as PDF
    </button>
  );
}
