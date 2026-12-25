/**
 * SAMPLE DATA ONLY. Every name, number and result here is invented for the UI.
 * Replace with Supabase queries when the backend lands. Real players, judges and
 * season results must come from the founder's records (PRODUCT.md, Evidence on Hand).
 */
import { SB_W100 } from "./rank";
import type { FeedItem, Match, Mission, Notice, Player, Submission, Tribe } from "./types";

export const ME_ID = "p-kiran";
export const SEASON = { number: 5, name: "Season 5", starts: "2027-01-01", ends: "2027-03-31" };

export const PLAYERS: Player[] = [
  { id: "p-kiran", tag: "Kiran", name: "Kiran Varma", playerId: "SB-BL-000231", college: "RGUKT Ongole", year: "3rd year", skills: ["uxui", "fullstack"], xp: 340, zp: 2036, zpDelta: 18, missions: 4, sRank: 0, wins: 5, losses: 3, tribe: null, tribeStatus: "applied", since: "Season 3", element: "Water", role: "player", globalXp: 14, globalZp: 9, publicCard: false },
  { id: "p-meera", tag: "Meera", name: "Meera Iyer", playerId: "SB-EB-000012", college: "RGUKT Nuzvid", year: "4th year", skills: ["uxui"], xp: 1420, zp: 2162, zpDelta: 18, missions: 12, sRank: 2, wins: 14, losses: 4, tribe: null, tribeStatus: "applied", since: "Season 1", role: "player", globalXp: 1, globalZp: 1, publicCard: true, women: true },
  { id: "p-arjun", tag: "Arjun R", name: "Arjun Reddy", playerId: "SB-EB-000019", college: "RGUKT Ongole", year: "4th year", skills: ["fullstack"], xp: 1185, zp: 2126, zpDelta: -18, missions: 10, sRank: 2, wins: 12, losses: 5, tribe: null, tribeStatus: "applied", since: "Season 1", role: "player", globalXp: 2, globalZp: 2, publicCard: true },
  { id: "p-sana", tag: "Sana", name: "Sana Shaik", playerId: "SB-BR-000044", college: "RGUKT Nuzvid", year: "3rd year", skills: ["uxui", "fullstack"], xp: 905, zp: 2108, zpDelta: 18, missions: 8, sRank: 1, wins: 10, losses: 5, tribe: null, tribeStatus: "applied", since: "Season 2", role: "player", globalXp: 3, globalZp: 3, publicCard: true, women: true },
  { id: "p-rahul", tag: "Rahul K", name: "Rahul Kumar", playerId: "SB-BR-000057", college: "RGUKT Ongole", year: "3rd year", skills: ["fullstack"], xp: 760, zp: 2072, zpDelta: 18, missions: 7, sRank: 0, wins: 8, losses: 4, tribe: null, tribeStatus: "none", since: "Season 2", role: "player", globalXp: 4, globalZp: 5, publicCard: true },
  { id: "p-divya", tag: "Divya", name: "Divya Naidu", playerId: "SB-BR-000061", college: "RGUKT Nuzvid", year: "2nd year", skills: ["uxui"], xp: 640, zp: 2090, zpDelta: -18, missions: 6, sRank: 0, wins: 9, losses: 4, tribe: null, tribeStatus: "trial", since: "Season 2", role: "player", globalXp: 5, globalZp: 4, publicCard: true, women: true },
  { id: "p-vikram", tag: "Vikram", name: "Vikram Rao", playerId: "SB-BR-000073", college: "RGUKT Ongole", year: "3rd year", skills: ["fullstack"], xp: 575, zp: 2054, zpDelta: 18, missions: 5, sRank: 0, wins: 6, losses: 3, tribe: null, tribeStatus: "none", since: "Season 3", role: "player", globalXp: 6, globalZp: 7, publicCard: true },
  { id: "p-anjali", tag: "Anjali", name: "Anjali Patel", playerId: "SB-BL-000102", college: "RGUKT Nuzvid", year: "2nd year", skills: ["uxui"], xp: 480, zp: 2018, zpDelta: 18, missions: 5, sRank: 0, wins: 4, losses: 3, tribe: null, tribeStatus: "none", since: "Season 3", role: "player", globalXp: 7, globalZp: 12, publicCard: true, women: true },
  { id: "p-teja", tag: "Teja", name: "Sai Teja", playerId: "SB-BL-000118", college: "RGUKT Ongole", year: "2nd year", skills: ["fullstack"], xp: 455, zp: 2072, zpDelta: 18, missions: 4, sRank: 0, wins: 7, losses: 3, tribe: null, tribeStatus: "none", since: "Season 3", role: "player", globalXp: 8, globalZp: 6, publicCard: true },
  { id: "p-nikhil", tag: "Nikhil", name: "Nikhil Jain", playerId: "SB-BL-000126", college: "RGUKT Nuzvid", year: "3rd year", skills: ["uxui", "fullstack"], xp: 410, zp: 2000, zpDelta: -18, missions: 4, sRank: 0, wins: 4, losses: 4, tribe: null, tribeStatus: "none", since: "Season 3", role: "player", globalXp: 9, globalZp: 14, publicCard: false },
  { id: "p-harsha", tag: "Harsha", name: "Harsha Vardhan", playerId: "SB-BL-000140", college: "RGUKT Ongole", year: "1st year", skills: ["fullstack"], xp: 390, zp: 2054, zpDelta: 18, missions: 4, sRank: 0, wins: 5, losses: 2, tribe: null, tribeStatus: "none", since: "Season 4", role: "player", globalXp: 10, globalZp: 8, publicCard: true },
  { id: "p-pooja", tag: "Pooja", name: "Pooja Reddy", playerId: "SB-BL-000152", college: "RGUKT Nuzvid", year: "2nd year", skills: ["uxui"], xp: 370, zp: 2018, zpDelta: -18, missions: 3, sRank: 0, wins: 3, losses: 2, tribe: null, tribeStatus: "none", since: "Season 4", role: "player", globalXp: 11, globalZp: 11, publicCard: true, women: true },
  { id: "p-ravi", tag: "Ravi", name: "Ravi Shankar", playerId: "SB-BL-000163", college: "RGUKT Ongole", year: "2nd year", skills: ["fullstack"], xp: 360, zp: 2036, zpDelta: 18, missions: 3, sRank: 0, wins: 3, losses: 2, tribe: null, tribeStatus: "none", since: "Season 4", role: "player", globalXp: 12, globalZp: 10, publicCard: true },
  { id: "p-lakshmi", tag: "Lakshmi", name: "Lakshmi Devi", playerId: "SB-BL-000171", college: "RGUKT Nuzvid", year: "1st year", skills: ["uxui"], xp: 350, zp: 2000, zpDelta: 0, missions: 3, sRank: 0, wins: 2, losses: 2, tribe: null, tribeStatus: "none", since: "Season 4", role: "player", globalXp: 13, globalZp: 13, publicCard: true, women: true },
  { id: "p-zoya", tag: "Zoya", name: "Zoya Khan", playerId: "SB-CH-000208", college: "RGUKT Ongole", year: "1st year", skills: ["uxui"], xp: 60, zp: 2000, zpDelta: 0, missions: 1, sRank: 0, wins: 0, losses: 0, tribe: null, tribeStatus: "none", since: "Season 5", role: "player", globalXp: 31, globalZp: 20, publicCard: false, women: true },
];

export function player(id: string) {
  const p = PLAYERS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown player ${id}`);
  return p;
}
export const ME = player(ME_ID);

const SEVEN_DAYS = 60 * 24 * 7;

export const MISSIONS: Mission[] = [
  {
    id: "cafe-landing-design", title: "Café landing page", skill: "uxui", rank: "B", minutes: 60, xp: 150, team: false,
    summary: "Design the home page for a neighbourhood café that wants more weekend visitors.",
    client: "Brew & Bloom, a 20-seat café near campus",
    brief: [
      "Brew & Bloom is a small café two streets from campus. Weekdays are busy with students; weekends are empty.",
      "Design a landing page that makes a first-time visitor want to come on Saturday morning: what's special, what's on the menu, when it's open and how to find it.",
      "Desktop first, then the same page on a phone.",
    ],
    deliverables: ["Desktop landing page (1440 wide)", "The same page on mobile (390 wide)", "A short note on who the page is for"],
    handIn: { link: "figma", screenshots: 2, github: "no" },
    rules: ["Templates and UI kits are not allowed", "AI tools allowed for research and copy ideas; say so in your note", "Use your own or free-licence photos"],
    checklist: ["Read the brief and write who the page is for", "Plan the sections (hero, menu, hours, location, call to action)", "Design the desktop page", "Design the mobile page", "Export two screenshots", "Share the Figma link with view access"],
    playing: 23, completed: 118, status: "progress", stage: 2, startedAt: "2026-12-20T10:12:00+05:30",
  },
  {
    id: "cafe-hero-card", title: "Café hero card", skill: "uxui", rank: "C", minutes: 30, xp: 60, team: false,
    summary: "One hero section that sells the café's signature drink in a single glance.",
    client: "Brew & Bloom café",
    brief: ["Design the first thing a visitor sees: a hero with the café's name, its signature filter coffee and one clear action.", "Mobile size only (390 wide)."],
    deliverables: ["One mobile hero frame"],
    handIn: { link: "figma", screenshots: 1, github: "no" },
    rules: ["No templates", "AI allowed for copy ideas; say so"],
    checklist: ["Pick the one message", "Sketch two layouts", "Design the hero", "Export a screenshot"],
    playing: 9, completed: 204, status: "done", score: 78,
  },
  {
    id: "clinic-booking", title: "Clinic booking flow", skill: "uxui", rank: "A", minutes: 180, xp: 280, team: false,
    summary: "A five-screen flow for booking a dental appointment in under a minute.",
    client: "Smile Point, a two-doctor dental clinic",
    brief: ["Patients call the clinic to book, and the phone is often busy. Design a booking flow on mobile: pick a treatment, a doctor, a time, confirm, and get a reminder.", "Show what happens when a slot is taken."],
    deliverables: ["Five mobile screens", "One error or empty state", "A clickable prototype link"],
    handIn: { link: "figma", screenshots: 3, github: "no" },
    rules: ["No templates", "AI allowed for research; say so"],
    checklist: ["Map the steps", "Wireframe five screens", "Design the screens", "Add the slot-taken state", "Link the prototype", "Export three screenshots"],
    playing: 6, completed: 41, status: "new",
  },
  {
    id: "event-ticket", title: "Fest ticket card", skill: "uxui", rank: "C", minutes: 30, xp: 70, team: false,
    summary: "A digital ticket for the college fest that works at a crowded gate.",
    client: "Campus fest committee",
    brief: ["Design the ticket screen a student shows at the fest gate: their name, the event, the time and a code the volunteer can scan fast in bad light."],
    deliverables: ["One ticket screen"],
    handIn: { link: "figma", screenshots: 1, github: "no" },
    rules: ["No templates"],
    checklist: ["List what the volunteer needs", "Design the ticket", "Export a screenshot"],
    playing: 4, completed: 96, status: "new",
  },
  {
    id: "fest-app", title: "Campus fest app", skill: "uxui", rank: "S", minutes: SEVEN_DAYS, xp: 450, team: true,
    summary: "A team of three designs the full app for a three-day college fest.",
    client: "Campus fest committee",
    brief: ["Teams of three design the fest app: schedule, venues map, registrations, tickets and live announcements.", "Each member owns one part and the team presents together."],
    deliverables: ["Full app design", "Prototype", "Team roles and who did what"],
    handIn: { link: "figma", screenshots: 5, github: "no" },
    rules: ["Teams of three", "Name each member's part", "AI allowed; say where"],
    checklist: ["Form the team", "Split the parts", "Design", "Prototype", "Write the roles note"],
    playing: 12, completed: 8, status: "new",
  },
  {
    id: "menu-card", title: "Menu item card", skill: "fullstack", rank: "C", minutes: 30, xp: 60, team: false,
    summary: "Build a responsive menu card from a given design.",
    client: "Brew & Bloom café",
    brief: ["Build the menu item card from the design file: photo, name, price, veg mark and an add button that shows a count.", "It must work from 320 to 1440 wide."],
    deliverables: ["Working card on a live link", "Code on GitHub"],
    handIn: { link: "live", screenshots: 1, github: "required" },
    rules: ["Any framework or plain HTML/CSS", "No component libraries", "AI allowed; say so"],
    checklist: ["Set up the project", "Build the card", "Make it responsive", "Deploy", "Push to GitHub", "Take a screenshot"],
    playing: 11, completed: 176, status: "done", score: 84,
  },
  {
    id: "cafe-landing-build", title: "Café landing page build", skill: "fullstack", rank: "B", minutes: 60, xp: 160, team: false,
    summary: "Build and deploy the café's landing page from a finished design.",
    client: "Brew & Bloom café",
    brief: ["Build the café landing page from the design file and put it online.", "Hours and menu come from a small JSON file so the owner can change them."],
    deliverables: ["Live page", "Code on GitHub", "Desktop and mobile screenshots"],
    handIn: { link: "live", screenshots: 2, github: "required" },
    rules: ["Any stack", "No templates", "AI allowed; say so"],
    checklist: ["Set up and deploy an empty page", "Build the sections", "Load hours and menu from JSON", "Check mobile", "Push to GitHub", "Take two screenshots"],
    playing: 17, completed: 89, status: "judging",
  },
  {
    id: "table-booking", title: "Table booking app", skill: "fullstack", rank: "A", minutes: 180, xp: 320, team: false,
    summary: "Bookings saved to a database, with a list for the café owner.",
    client: "Brew & Bloom café",
    brief: ["Guests pick a date, time and party size and get a confirmation. The owner sees today's bookings in a simple list.", "Stop double bookings for the same table and time."],
    deliverables: ["Live app", "Code on GitHub", "Three screenshots"],
    handIn: { link: "live", screenshots: 3, github: "required" },
    rules: ["Any stack and database", "No starter kits beyond the framework's own", "AI allowed; say so"],
    checklist: ["Plan the data", "Build the booking form", "Save to a database", "Block double bookings", "Build the owner list", "Deploy and push"],
    playing: 5, completed: 22, status: "new",
  },
  {
    id: "order-tracker", title: "Order status page", skill: "fullstack", rank: "B", minutes: 60, xp: 180, team: false,
    summary: "A page that shows an order moving from placed to ready.",
    client: "Brew & Bloom café",
    brief: ["Build the page a customer keeps open after ordering: placed, brewing, ready. Use the mock API provided; the status changes every 20 seconds."],
    deliverables: ["Live page", "Code on GitHub"],
    handIn: { link: "live", screenshots: 1, github: "required" },
    rules: ["Any stack", "AI allowed; say so"],
    checklist: ["Call the mock API", "Show the three states", "Handle errors", "Deploy and push"],
    playing: 8, completed: 64, status: "new",
  },
  {
    id: "library-system", title: "Library check-out system", skill: "fullstack", rank: "S", minutes: SEVEN_DAYS, xp: 480, team: true,
    summary: "A team of three builds sign-in, book search and check-out for the college library.",
    client: "College library",
    brief: ["Students sign in, search books, borrow and return. Librarians see what's out and what's late."],
    deliverables: ["Live app", "Code on GitHub", "Roles note"],
    handIn: { link: "live", screenshots: 4, github: "required" },
    rules: ["Teams of three", "Name each member's part", "AI allowed; say where"],
    checklist: ["Form the team", "Plan the data", "Build sign-in", "Build search and borrow", "Build the librarian view", "Deploy and push"],
    playing: 9, completed: 5, status: "new",
  },
];

export function mission(id: string) {
  return MISSIONS.find((m) => m.id === id) ?? null;
}

export const MATCHES: Match[] = [
  { id: "m-1208", mode: "duel", skill: "uxui", a: "p-kiran", b: "p-pooja", brief: "Coffee subscription sign-up card", status: "done", when: "18 Dec · 7:00 pm", scoreA: 74, scoreB: 66, winner: "p-kiran", zp: 18 },
  { id: "m-1191", mode: "duel", skill: "fullstack", a: "p-kiran", b: "p-teja", brief: "Search box with live results", status: "done", when: "14 Dec · 6:30 pm", scoreA: 61, scoreB: 72, winner: "p-teja", zp: 18 },
  { id: "m-1177", mode: "duel", skill: "uxui", a: "p-lakshmi", b: "p-kiran", brief: "Food delivery rating screen", status: "done", when: "10 Dec · 7:00 pm", scoreA: 58, scoreB: 70, winner: "p-kiran", zp: 18 },
  { id: "m-1215", mode: "duel", skill: "uxui", a: "p-kiran", b: "p-anjali", brief: "Sealed until the match starts", status: "scheduled", when: "Today · 7:00 pm", zp: 18 },
  { id: "m-1216", mode: "duel", skill: "fullstack", a: "p-rahul", b: "p-vikram", brief: "Sealed until the match starts", status: "live", when: "Now", zp: 18 },
  { id: "m-1214", mode: "duel", skill: "uxui", a: "p-divya", b: "p-sana", brief: "Bus pass renewal screen", status: "judging", when: "Today · 5:00 pm", zp: 18 },
  { id: "m-1163", mode: "duel", skill: "fullstack", a: "p-kiran", b: "p-ravi", brief: "Attendance table with filters", status: "done", when: "5 Dec · 6:00 pm", scoreA: 77, scoreB: 63, winner: "p-kiran", zp: 18 },
  { id: "m-1152", mode: "duel", skill: "uxui", a: "p-anjali", b: "p-kiran", brief: "Hostel complaint form", status: "done", when: "29 Nov · 7:00 pm", scoreA: 75, scoreB: 68, winner: "p-anjali", zp: 18 },
  { id: "m-1210", mode: "battle", skill: "uxui", a: "p-meera", b: "p-divya", brief: "Clinic home page", status: "done", when: "19 Dec · 6:00 pm", scoreA: 86, scoreB: 79, winner: "p-meera", zp: 18 },
];

export function match(id: string) {
  return MATCHES.find((m) => m.id === id) ?? null;
}

export const TRIBES: Tribe[] = [
  { id: "green-greats", name: "Green Greats", short: "GG", crest: "/tribes/crest-dragon.svg", metal: "green", animal: "Dragon", colour: "Emerald green", spots: 6, applicants: 31, status: "recruiting", about: "A founding tribe. Six founding players will be selected for Season 5, plus a coach and a tribe leader." },
  { id: "yellow-mavericks", name: "Yellow Mavericks", short: "YM", crest: "/tribes/crest-lion.svg", metal: "gold", animal: "Crowned lion", colour: "Yellow and gold", spots: 6, applicants: 27, status: "recruiting", about: "A founding tribe. Six founding players will be selected for Season 5, plus a coach and a tribe leader." },
];

export function tribe(id: string) {
  return TRIBES.find((t) => t.id === id) ?? null;
}

export const FEED: FeedItem[] = [
  { id: "f1", kind: "official", who: "official", title: "Season 5 starts 1 January", text: "Your XP, ZP and history from Seasons 1 to 4 carry over. Tribe applications for the two founding tribes are open until 28 December.", time: "2 h", likes: 184, comments: 32, glyph: "cal", tone: "gold" },
  { id: "f2", kind: "rankup", who: "p-vikram", title: "Vikram is now a Blade Rider", text: "Crossed 500 XP with a fifth accepted mission, Order status page.", time: "4 h", likes: 61, comments: 12, glyph: "rank", tone: "green", link: "/players/p-vikram" },
  { id: "f3", kind: "match", who: "p-meera", title: "Meera wins the Standard Battle", text: "Clinic home page, 86 to 79 against Divya. +18 ZP.", time: "Yesterday", likes: 97, comments: 21, glyph: "arena", tone: "gold", link: "/arena/matches/m-1210" },
  { id: "f4", kind: "showcase", who: "p-sana", title: "Sana shared a project", text: "Table booking app, built in 2 h 41 min. Judged 88/100.", time: "Yesterday", likes: 73, comments: 9, glyph: "trophy", tone: "gold" },
  { id: "f5", kind: "tribe", who: "official", title: "Green Greats are recruiting", text: "Six founding spots. Apply with your best work link; trials run 29 to 31 December.", time: "2 days", likes: 120, comments: 44, glyph: "tribe", tone: "green", link: "/tribes/green-greats" },
  { id: "f6", kind: "mission", who: "p-harsha", title: "Harsha finished Menu item card", text: "C rank, Full Stack. Judged 81/100, +60 XP.", time: "2 days", likes: 18, comments: 2, glyph: "mission", tone: "steel" },
];

export const NOTICES: Notice[] = [
  { id: "n1", glyph: "judge", tone: "gold", title: "Your mission was judged", text: "Menu item card: 84/100. +60 XP. Read the feedback.", time: "1 h", unread: true, href: "/missions/menu-card/result" },
  { id: "n2", glyph: "arena", tone: "green", title: "Duel today at 7:00 pm", text: "UX/UI Build Duel against Anjali. Be ready 5 minutes early.", time: "3 h", unread: true, href: "/arena" },
  { id: "n3", glyph: "tribe", tone: "green", title: "Application received", text: "Green Greats got your application. Trial invites go out on 28 December.", time: "Yesterday", unread: false, href: "/tribes/green-greats" },
  { id: "n4", glyph: "zp", tone: "gold", title: "You won a Build Duel", text: "74 to 66 against Pooja. +18 ZP.", time: "2 days", unread: false, href: "/arena/matches/m-1208" },
  { id: "n5", glyph: "bell", tone: "steel", title: "Season 5 rules published", text: "Read what changes before 1 January.", time: "3 days", unread: false, href: "/home" },
];

export const SUBMISSIONS: Submission[] = [
  { id: "s-901", kind: "mission", missionId: "cafe-landing-build", player: "p-kiran", entry: null, submittedAt: "Today 11:40", waitingHours: 3, liveUrl: "https://brew-bloom-kiran.vercel.app", github: "https://github.com/kiran/brew-bloom", shots: 2, note: "Hours and menu load from data.json. Used AI to draft the menu copy.", status: "waiting", judge: "j-1" },
  { id: "s-899", kind: "duel", missionId: "m-1214", player: "p-divya", entry: "A", submittedAt: "Today 17:31", waitingHours: 1, liveUrl: "https://www.figma.com/design/sample-a", shots: 2, note: "Renewal in two taps from the home screen.", status: "waiting", judge: "j-1" },
  { id: "s-898", kind: "duel", missionId: "m-1214", player: "p-sana", entry: "B", submittedAt: "Today 17:30", waitingHours: 1, liveUrl: "https://www.figma.com/design/sample-b", shots: 3, note: "Added a lost-pass path.", status: "waiting", judge: "j-1" },
  { id: "s-893", kind: "mission", missionId: "cafe-landing-design", player: "p-anjali", entry: null, submittedAt: "Yesterday 21:02", waitingHours: 19, liveUrl: "https://www.figma.com/design/sample-c", shots: 2, note: "Saturday brunch is the hero.", status: "waiting", judge: null },
  { id: "s-887", kind: "mission", missionId: "order-tracker", player: "p-ravi", entry: null, submittedAt: "Yesterday 16:45", waitingHours: 24, liveUrl: "https://order-ravi.netlify.app", github: "https://github.com/ravi/order", shots: 1, note: "Retries the API three times before showing an error.", status: "waiting", judge: "j-2" },
  { id: "s-880", kind: "mission", missionId: "menu-card", player: "p-kiran", entry: null, submittedAt: "17 Dec", waitingHours: 0, liveUrl: "https://menu-card-kiran.vercel.app", github: "https://github.com/kiran/menu-card", shots: 1, note: "", status: "published", judge: "j-1", score: 84 },
];

export const JUDGES = [
  { id: "j-1", name: "Judge 01", load: 3 },
  { id: "j-2", name: "Judge 02", load: 1 },
  { id: "j-3", name: "Judge 03", load: 0 },
];

/** Sample SB-W100 result for the published Menu item card. */
export const SAMPLE_RESULT = {
  missionId: "menu-card",
  score: 84,
  xp: 60,
  judge: "Judge 01",
  judgedAt: "20 Dec 2026",
  parts: { brief: 13, ia: 13, visual: 12, ux: 13, content: 8, technical: 17, polish: 8 } as Record<string, number>,
  penalties: 0,
  worked: "The add button and count feel instant, and the card holds together from 320 to 1440 wide. Clean, readable code.",
  improve: "The veg mark is hard to see on the dark photo. Give it a light backing, and add a focus style to the add button.",
};

/** SB-W100 points per part for a judged mission (sample: the real split comes from the judge's sheet). */
export function scoreParts(missionId: string, score: number): Record<string, number> {
  if (missionId === SAMPLE_RESULT.missionId) return SAMPLE_RESULT.parts;
  const nudge = [1, -1, 0, 1, -1, 0, 0];
  const out: Record<string, number> = {};
  let sum = 0;
  SB_W100.forEach((c, i) => {
    const v = Math.max(0, Math.min(c.weight, Math.round((c.weight * score) / 100) + nudge[i]));
    out[c.key] = v;
    sum += v;
  });
  out.technical = Math.max(0, Math.min(20, out.technical + score - sum));
  return out;
}

/** Kiran's open tribe application (sample). */
export const MY_APPLICATION = {
  tribe: "green-greats" as const,
  sent: "19 Dec 2026",
  trial: "29–31 Dec",
  decision: "by 1 Jan 2027",
  why: "I want to compete in Weekly Wars and learn from stronger designers.",
  link: "https://www.figma.com/design/sample-kiran",
};

export const ACHIEVEMENTS = [
  { id: "a1", glyph: "mission" as const, name: "First blade", text: "Finished your first mission", earned: "Season 3", tone: "green" as const },
  { id: "a2", glyph: "sword" as const, name: "First win", text: "Won a rated Build Duel", earned: "Season 3", tone: "gold" as const },
  { id: "a3", glyph: "rank" as const, name: "Blader", text: "Reached Blader rank", earned: "Season 4", tone: "green" as const },
  { id: "a4", glyph: "judge" as const, name: "Judge's pick", text: "Scored 80 or more on a mission", earned: "Season 4", tone: "gold" as const },
  { id: "a5", glyph: "fire" as const, name: "On a roll", text: "Win three duels in a row", earned: null, tone: "steel" as const },
  { id: "a6", glyph: "team" as const, name: "Team player", text: "Finish an S-rank team mission", earned: null, tone: "steel" as const },
  { id: "a7", glyph: "tribe" as const, name: "Selected", text: "Join a tribe", earned: null, tone: "steel" as const },
  { id: "a8", glyph: "crown" as const, name: "Elite", text: "Reach Elite Blader", earned: null, tone: "steel" as const },
];

/** Performance matrix: only attributes backed by real assessments get a value (MVP brief, section 09). */
export const MATRIX = [
  { name: "Design quality", state: "evaluated" as const, value: 78, from: "4 judged hand-ins" },
  { name: "Technical quality", state: "evaluated" as const, value: 84, from: "2 judged hand-ins" },
  { name: "Execution speed", state: "evaluated" as const, value: 71, from: "8 timed builds" },
  { name: "Problem solving", state: "insufficient" as const, value: 0, from: "1 hand-in so far" },
  { name: "Teamwork", state: "not-yet" as const, value: 0, from: "Needs an S-rank team mission" },
  { name: "Leadership", state: "not-yet" as const, value: 0, from: "Needs a tribe role" },
];
