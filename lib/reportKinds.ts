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
