export type Role =
  | "Drone"
  | "Command"
  | "Bomber"
  | "ISR"
  | "Tanker"
  | "AEW"
  | "Fighter"
  | "Attack"
  | "Transport"
  | "Rotary"
  | "VIP"
  | "Other";

export type Theater = "CONUS" | "Alaska" | "Europe" | "Mideast" | "Pacific" | "Other";

export type Track = {
  hex: string;
  callsign: string;
  reg: string;
  type: string;
  desc: string;
  role: Role;
  altFt: number | null;
  ground: boolean;
  gs: number;
  track: number | null;
  squawk: string;
  emergency: boolean;
  lat: number;
  lon: number;
  source: "adsb" | "mlat" | "tisb" | "other";
  seen: number;
  theater: Theater;
};

export type SourceHealth = { ok: boolean; detail: string };

export type Picture = {
  updated: string;
  aircraft: Track[];
  sources: Array<SourceHealth & { id: string }>;
};

export type WireItem = {
  id: string;
  title: string;
  source: string;
  lane: "nemico" | "open" | "defcon";
  href: string;
  time: string;
  summary: string;
};

export type Wire = {
  updated: string;
  nemico: { ok: boolean; status: number; note: string };
  items: WireItem[];
};

export type EarlyItem = {
  id: string;
  title: string;
  source: string;
  kind: "quake" | "weather" | "storm" | "fire" | "headline";
  href: string;
  time: string;
  summary: string;
};

export type EarlyBrief = {
  updated: string;
  note: string;
  items: EarlyItem[];
  sources: Array<SourceHealth & { id: string }>;
};

export type DefconCommand = {
  code: string;
  name: string;
  level: number;
  posture: string;
  href: string;
};

export type DefconSource = {
  name: string;
  detail: string;
  href?: string;
};

export type DefconBrief = {
  updated: string;
  ok: boolean;
  note: string;
  level: number | null;
  codename: string;
  asOf: string;
  alerts24h: number | null;
  queue: number | null;
  nuclear: number | null;
  commands: DefconCommand[];
  sources: DefconSource[];
};

export type Overhead = {
  hex: string;
  callsign: string;
  reg: string;
  type: string;
  altFt: number | null;
  ground: boolean;
  gs: number;
  track: number | null;
  squawk: string;
  seen: number;
  distNm: number;
  bearing: number | null;
  climb: number | null;
  lat: number;
  lon: number;
  emergency: boolean;
};

export type PlaceAlert = {
  id: string;
  event: string;
  severity: string;
  headline: string;
};

export type PlaceForecast = {
  name: string;
  temp: string;
  wind: string;
  short: string;
};

export type PlaceStory = {
  title: string;
  href: string;
  source: string;
  time: string;
};

export type PlaceHit = {
  label: string;
  lat: number;
  lon: number;
};

export type PlaceBrief = {
  updated: string;
  ok: boolean;
  city: string;
  note: string;
  alerts: PlaceAlert[];
  forecast: PlaceForecast[];
  overhead: Overhead[];
  overheadNote: string;
  stories: PlaceStory[];
};

export type RadarSite = {
  id: string;
  name: string;
  kind: "WSR-88D" | "TDWR";
  lat: number;
  lon: number;
  distNm: number;
  low: boolean;
  full: boolean;
  mode: string;
  heard: string;
};

export type RadarBrief = {
  updated: string;
  ok: boolean;
  note: string;
  sites: RadarSite[];
};

const EXACT: Record<string, Role> = {
  B52: "Bomber",
  B52H: "Bomber",
  B1: "Bomber",
  B1B: "Bomber",
  B2: "Bomber",
  B2A: "Bomber",
  B21: "Bomber",
  R135: "ISR",
  RC135: "ISR",
  P8: "ISR",
  P8A: "ISR",
  P3: "ISR",
  P3C: "ISR",
  U2: "ISR",
  U2S: "ISR",
  RQ4: "Drone",
  Q4: "Drone",
  Q9: "Drone",
  MQ9: "Drone",
  MQ1: "Drone",
  HRON: "Drone",
  REAP: "Drone",
  E8: "ISR",
  E8C: "ISR",
  E3: "AEW",
  E3TF: "AEW",
  E3CF: "AEW",
  E7: "AEW",
  E7A: "AEW",
  E2: "AEW",
  E2C: "AEW",
  E2D: "AEW",
  E6: "Command",
  E6B: "Command",
  E4: "Command",
  E4B: "Command",
  K35R: "Tanker",
  KC135: "Tanker",
  C135: "Tanker",
  KC10: "Tanker",
  K46: "Tanker",
  KC46: "Tanker",
  A332: "Tanker",
  A330: "Tanker",
  A339: "Tanker",
  C17: "Transport",
  C5: "Transport",
  C5M: "Transport",
  C30J: "Transport",
  C130: "Transport",
  C40: "Transport",
  C146: "Transport",
  F16: "Fighter",
  F15: "Fighter",
  F18: "Fighter",
  FA18: "Fighter",
  F35: "Fighter",
  F22: "Fighter",
  EUFI: "Fighter",
  T38: "Fighter",
  A10: "Attack",
  AC130: "Attack",
  H60: "Rotary",
  H47: "Rotary",
  H64: "Rotary",
  S92: "Rotary",
  V22: "Rotary",
  B212: "Rotary",
  B06: "Rotary",
  B407: "Rotary",
  B412: "Rotary",
  C32: "VIP",
  C37: "VIP",
  GLF5: "VIP",
  GLF6: "VIP",
  GLEX: "VIP",
};

const PREFIX: [string, Role][] = [
  ["RQ4", "Drone"],
  ["MQ9", "Drone"],
  ["R135", "ISR"],
  ["RC13", "ISR"],
  ["K35", "Tanker"],
  ["KC35", "Tanker"],
  ["KC46", "Tanker"],
  ["KC10", "Tanker"],
  ["C30J", "Transport"],
  ["C130", "Transport"],
  ["C17", "Transport"],
  ["C5M", "Transport"],
  ["FA18", "Fighter"],
  ["F16", "Fighter"],
  ["F15", "Fighter"],
  ["F18", "Fighter"],
  ["F35", "Fighter"],
  ["F22", "Fighter"],
  ["H60", "Rotary"],
  ["H47", "Rotary"],
  ["V22", "Rotary"],
  ["E3", "AEW"],
  ["E7", "AEW"],
  ["E2", "AEW"],
  ["E6", "Command"],
  ["E4", "Command"],
  ["A10", "Attack"],
  ["P8", "ISR"],
];

const RANK: Role[] = [
  "Drone",
  "Command",
  "Bomber",
  "ISR",
  "Tanker",
  "AEW",
  "Fighter",
  "Attack",
  "Transport",
  "Rotary",
  "VIP",
  "Other",
];

export function roleOf(type: string, desc: string): Role {
  const code = (type || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (EXACT[code]) return EXACT[code];
  const text = `${code} ${desc}`.toUpperCase();
  if (
    /DRONE|UAV|\bREAPER\b|GLOBAL HAWK|GRAY EAGLE|\bHERON\b|BAYRAKTAR|TRITON|PREDATOR|WING LOONG|PHOENIX/.test(text)
  ) {
    return "Drone";
  }
  if (text.includes("STRATOFORTRESS") || text.includes("LANCER") || text.includes("SPIRIT")) return "Bomber";
  if (text.includes("TANKER") || text.includes("STRATOTANKER") || text.includes("EXTENDER") || text.includes("PEGASUS"))
    return "Tanker";
  if (text.includes("RIVET") || text.includes("POSEIDON") || text.includes("ORION") || text.includes("GLOBAL HAWK"))
    return "ISR";
  if (text.includes("SENTRY") || text.includes("WEDGETAIL") || text.includes("HAWKEYE")) return "AEW";
  if (
    text.includes("BLACK HAWK") ||
    text.includes("CHINOOK") ||
    text.includes("APACHE") ||
    text.includes("OSPREY") ||
    text.includes("SEA KING")
  )
    return "Rotary";
  if (text.includes("GLOBEMASTER") || text.includes("HERCULES") || text.includes("GALAXY")) return "Transport";
  if (
    text.includes("FIGHTING FALCON") ||
    text.includes("STRIKE EAGLE") ||
    text.includes("HORNET") ||
    text.includes("LIGHTNING") ||
    text.includes("RAPTOR") ||
    text.includes("TYPHOON")
  )
    return "Fighter";
  if (text.includes("THUNDERBOLT") || text.includes("SPECTRE") || text.includes("SPOOKY")) return "Attack";
  for (const [prefix, role] of PREFIX) {
    if (code.startsWith(prefix)) return role;
  }
  return "Other";
}

export function roleRank(role: Role): number {
  const i = RANK.indexOf(role);
  return i === -1 ? RANK.length : i;
}

export function theaterOf(lat: number, lon: number): Theater {
  if (lat >= 51 && lon <= -130) return "Alaska";
  if (lat >= 24 && lat <= 50 && lon >= -130 && lon <= -66) return "CONUS";
  if (lat >= 35 && lat <= 72 && lon >= -12 && lon <= 40) return "Europe";
  if (lat >= 12 && lat <= 42 && lon >= 25 && lon <= 63) return "Mideast";
  if (lat >= -10 && lat <= 50 && lon >= 95 && lon <= 180) return "Pacific";
  return "Other";
}

const NM_TO_MI = 1.15078;

export function formatMiles(nm: number): string {
  return `${(nm * NM_TO_MI).toFixed(1)} mi`;
}

export function formatSpeed(knots: number): string {
  return `${Math.round(knots * NM_TO_MI).toLocaleString("en-US")} mph`;
}

export function formatFeet(ft: number): string {
  return `${Math.round(ft).toLocaleString("en-US")} ft`;
}

export function cardinal(deg: number): string {
  const cards = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return cards[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

export function overheadFacts(craft: Overhead, heardS: number): string {
  const alt = craft.ground ? "ground" : craft.altFt != null ? formatFeet(craft.altFt) : null;
  const climb =
    craft.climb != null && Math.abs(craft.climb) >= 100
      ? `${craft.climb > 0 ? "+" : "−"}${formatFeet(Math.abs(craft.climb))}/min`
      : null;
  const bits = [
    alt,
    formatSpeed(craft.gs),
    craft.track != null ? `hdg ${String(Math.round(craft.track)).padStart(3, "0")}` : null,
    craft.squawk ? `sq ${craft.squawk}` : null,
    climb,
    craft.reg && craft.reg !== craft.callsign ? craft.reg : null,
    `heard ${heardS}s`,
  ];
  return bits.filter(Boolean).join(" · ");
}

export function formatAlt(track: Track): string {
  if (track.ground || track.altFt == null) return "ground";
  return formatFeet(track.altFt);
}

export const ROLES: Array<Role | "All"> = ["All", ...RANK];
