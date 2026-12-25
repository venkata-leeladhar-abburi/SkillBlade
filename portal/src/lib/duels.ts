import { SB_W100 } from "./rank";

/* Sample detail for finished matches: the split of a score over the judged parts, the judges' words, and what both players built. */

/** Sample split of a total score across the SB-W100 parts, so the breakdown has believable rows. */
export function split(total: number, seed: number) {
  const parts = SB_W100.map((c, i) => Math.round(c.weight * Math.min(1, total / 100 + (((seed + i * 7) % 5) - 2) * 0.04)));
  const diff = total - parts.reduce((a, b) => a + b, 0);
  parts[5] = Math.max(0, Math.min(SB_W100[5].weight, parts[5] + diff));
  return parts;
}

/** For each part: what judges say when it is the stronger side, and what to try next time when it is not. */
export const PART_NOTES: Record<string, { strong: string; next: string }> = {
  brief: { strong: "Every ask in the brief was answered on the first screen.", next: "Tick off each line of the brief before you submit. One ask was easy to miss." },
  ia: { strong: "The order made sense. Judges found what they needed without scrolling back.", next: "Put the most important thing first, then the details." },
  visual: { strong: "Clear hierarchy and calm spacing. The eye knew where to go.", next: "Give the main heading more room and use fewer text sizes." },
  ux: { strong: "The main action was obvious within a second.", next: "Handle the empty state, and keep the main action in one place." },
  content: { strong: "Real, friendly words. Nobody had to guess what a button does.", next: "Name each button after what it does, like “Send rating”." },
  technical: { strong: "It worked on a phone, by keyboard and with a screen reader.", next: "Check contrast and keyboard use in your last five minutes." },
  polish: { strong: "Hover, focus and error states were all there.", next: "Keep three minutes for hover, focus and error states." },
};

export interface BuildSpec {
  kind: "cards" | "rows" | "chips";
  brand: string;
  title: string;
  text: string;
  /** field: a filled input above the items · stars: how many of five are lit */
  field?: string;
  stars?: number;
  items: [string, string?][];
  pick?: number;
  action?: string;
}

const SPECS: Record<string, BuildSpec> = {
  "Coffee subscription sign-up card": { kind: "cards", brand: "Filter & Co.", title: "Fresh coffee, every month", text: "Roasted on Monday, at your door by Thursday.", items: [["One bag", "₹349"], ["Two bags", "₹629"], ["Four bags", "₹1,149"]], pick: 1, action: "Start my plan" },
  "Search box with live results": { kind: "rows", brand: "Campus Library", title: "Find a book", text: "Results change as you type.", field: "clean", items: [["Clean Code", "On the shelf"], ["Clean Architecture", "On the shelf"], ["The Clean Coder", "Back on 3 Jan"], ["Clean Agile", "On the shelf"]], pick: 0 },
  "Food delivery rating screen": { kind: "chips", brand: "Plate", title: "How was your biryani?", text: "Your rating helps the next hungry person.", stars: 4, items: [["Hot"], ["On time"], ["Well packed"], ["Good portion"], ["Too spicy"]], pick: 1, action: "Send rating" },
  "Attendance table with filters": { kind: "rows", brand: "Section C", title: "Attendance", text: "42 students · this week", field: "Below 75%", items: [["Bhavya R.", "72%"], ["Imran S.", "68%"], ["Nikhil P.", "74%"], ["Swathi K.", "61%"]], pick: 3 },
  "Hostel complaint form": { kind: "chips", brand: "Hostel Help", title: "What needs fixing?", text: "We reply within one day.", field: "Block B, Room 214", items: [["Water"], ["Power"], ["Wi-Fi"], ["Cleaning"], ["Something else"]], pick: 0, action: "Send complaint" },
  "Clinic home page": { kind: "cards", brand: "Sunrise Clinic", title: "See a doctor today", text: "Pick a time. No calls, no waiting room.", items: [["Dr. Rao", "4:30 pm"], ["Dr. Khan", "5:15 pm"], ["Dr. Iyer", "6:00 pm"]], pick: 0, action: "Book this visit" },
};
export const buildOf = (brief: string) => SPECS[brief] ?? null;
