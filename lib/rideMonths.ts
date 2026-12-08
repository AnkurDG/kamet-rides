// Safe for client and server. When each route is worth riding, by month (1 = January).
// Written from each route's best months and months to avoid. Months in neither list are "Off season".

export type MonthStatus = "good" | "check" | "off";

interface Window {
  good: number[];
  check: number[];
  /** Why to check first in the "check" months. */
  checkWhy: string;
  /** Shown in the good months, if there is something worth knowing. */
  tip?: string;
}

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MONSOON = [6, 7, 8, 9];

const WINDOWS: Record<string, Window> = {
  "kharadi-tamhini-ghat": { good: [10, 11, 12, 1, 2], check: MONSOON, checkWhy: "Monsoon: the ghat has had closures and weekend crowds. Check it is open." },
  lavasa: { good: ALL, check: [], checkWhy: "", tip: "Go early: the entry gate queues on weekend mornings." },
  "varandha-ghat": { good: [10, 11, 12, 1, 2, 3], check: MONSOON, checkWhy: "Monsoon: the ghat is often closed. Check it is open." },
  "malshej-ghat": { good: [11, 12, 1, 2], check: MONSOON, checkWhy: "Monsoon: landslides and closures on the ghat road. Check first." },
  mahabaleshwar: { good: [11, 12, 1, 2, 3], check: MONSOON, checkWhy: "Monsoon: thick fog and weekend hill-station traffic." },
  "ratnagiri-ganpatipule": { good: [10, 11, 12, 1, 2, 3], check: MONSOON, checkWhy: "Monsoon on the coast: heavy rain. Road status not confirmed." },
  "kasara-trimbakeshwar": { good: [10, 11, 12, 1, 2], check: MONSOON, checkWhy: "Monsoon: landslides on Kasara ghat. Check it is open." },
  "kolhapur-amba-ghat": { good: [10, 11, 12, 1, 2], check: MONSOON, checkWhy: "Monsoon: landslides and cracks on the ghat road. Check first." },
  "satara-kaas-koyna": {
    good: [10, 11, 12, 1, 2],
    check: [7, 8, 9],
    checkWhy: "Kaas flower season: crowds and entry rules on weekends.",
    tip: "Go early; avoid evening rides.",
  },
  "alibaug-murud": { good: [11, 12, 1, 2], check: MONSOON, checkWhy: "Monsoon on the coast: heavy rain. Road status not confirmed.", tip: "Avoid peak-season weekends and riding after dark." },
};

export interface Season {
  status: MonthStatus;
  label: string;
  note?: string;
}

/** Month of a "YYYY-MM-DD" date. */
export const monthOf = (day: string) => Number(day.slice(5, 7));

export function seasonFor(slug: string, month: number): Season | null {
  const w = WINDOWS[slug];
  if (!w) return null;
  if (w.good.includes(month)) return { status: "good", label: "Good to ride now", note: w.tip };
  if (w.check.includes(month)) return { status: "check", label: "Check before you go", note: w.checkWhy };
  return { status: "off", label: "Off season", note: "Outside the best months for this road." };
}
