// Safe for client and server.
export const REPORT_KINDS = {
  animals: "Animals on the road",
  narrow: "Narrow road",
  surface: "Bad surface or gravel",
  lowlight: "Low light or fog",
  closure: "Landslide or closure",
  police: "Police check",
  other: "Other hazard",
} as const;
export type ReportKind = keyof typeof REPORT_KINDS;

/** Own keys only: "toString" and friends are not kinds. */
export function isReportKind(v: unknown): v is ReportKind {
  return typeof v === "string" && Object.hasOwn(REPORT_KINDS, v);
}

export function reportLabel(kind: unknown): string {
  return isReportKind(kind) ? REPORT_KINDS[kind] : REPORT_KINDS.other;
}
