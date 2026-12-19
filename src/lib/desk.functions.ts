import { createServerFn } from "@tanstack/react-start";
import { roleOf, theaterOf, type DefconBrief, type DefconCommand, type EarlyBrief, type EarlyItem, type Overhead, type Picture, type PlaceAlert, type PlaceBrief, type PlaceForecast, type PlaceHit, type PlaceStory, type RadarBrief, type RadarSite, type SourceHealth, type Track, type Wire, type WireItem } from "./air-types";

type RawAc = {
  hex?: string;
  flight?: string;
  r?: string;
  t?: string;
  desc?: string;
  alt_baro?: number | "ground" | null;
  gs?: number;
  track?: number;
  squawk?: string;
  emergency?: string;
  lat?: number;
  lon?: number;
  type?: string;
  seen?: number;
  dst?: number;
  baro_rate?: number;
};

const OPEN_FEEDS: Array<{ source: string; url: string }> = [
  { source: "Breaking Defense", url: "https://breakingdefense.com/feed/" },
  { source: "Defense News", url: "https://www.defensenews.com/arc/outboundfeeds/rss/?outputType=xml" },
  { source: "The War Zone", url: "https://www.thedrive.com/the-war-zone/feed" },
  { source: "The Aviationist", url: "https://feeds.feedburner.com/TheAviationist" },
];

const DEFCON_FEEDS: Array<{ source: string; url: string; limit: number }> = [
  { source: "Defcon Level", url: "https://www.defconlevel.com/intel-feed/rss/rapid", limit: 12 },
  { source: "Defcon Intel", url: "https://www.defconlevel.com/intel-feed/rss/alerts", limit: 8 },
];

const DEFCON_SOURCES: DefconBrief["sources"] = [
  {
    name: "Rapid Alerts RSS",
    detail: "Military, cyber, disaster, and travel alerts. Each item names its primary source and a confidence line.",
    href: "https://www.defconlevel.com/intel-feed/rss/rapid",
  },
  {
    name: "Live Intel RSS",
    detail: "Shorter public set: command statements, embassy alerts, and coalition notices.",
    href: "https://www.defconlevel.com/intel-feed/rss/alerts",
  },
  {
    name: "Official confirmation",
    detail: "Pentagon briefings, declassified records, and congressional testimony. They mark a change verified only when one of these surfaces.",
  },
  {
    name: "Government statements",
    detail: "Combatant command releases, State Department and embassy security alerts, and UK FCDO travel advice.",
  },
  {
    name: "CERTs and vendors",
    detail: "CCCS, CERT-EU, CERT-FR, and vendor advisories such as Microsoft, Fortinet, and SolarWinds.",
  },
  {
    name: "Hazards",
    detail: "USGS earthquake notices and USGS volcano notices.",
  },
  {
    name: "Estimate changes",
    detail: "Deployments, exercises, weapons tests, and diplomatic signals. Their rule is at least two independent sources before the global estimate moves.",
  },
  {
    name: "Markets",
    detail: "Treasury, EIA, and Federal Reserve feed their financial tools. Those numbers are not the DEFCON estimate.",
  },
  {
    name: "Longer writeups",
    detail: "Defcon Alerts on Substack and their Patreon. This desk reads the public pages and RSS only.",
    href: "https://www.defconalerts.com/",
  },
];

const COMMAND_NAMES: Record<string, string> = {
  AFRICOM: "Africa Command",
  CENTCOM: "Central Command",
  EUCOM: "European Command",
  INDOPACOM: "U.S. Pacific Command",
  NORTHCOM: "Northern Command",
  SOUTHCOM: "Southern Command",
  SPACECOM: "Space Command",
  CYBERCOM: "Cyber Command",
  SOCOM: "Special Operations Command",
  STRATCOM: "Strategic Command",
  TRANSCOM: "Transportation Command",
  BIOCOM: "Bio Command",
  DISASTERCOM: "Disaster Command",
  FINCOM: "Financial Command",
};

const CODENAMES = ["", "COCKED PISTOL", "FAST PACE", "ROUND HOUSE", "DOUBLE TAKE", "FADE OUT"];

let wireCache: { at: number; data: Wire } | null = null;
let defconCache: { at: number; data: DefconBrief } | null = null;

const MIL_FEEDS: Array<{ id: string; url: string }> = [
  { id: "adsb.lol", url: "https://api.adsb.lol/v2/mil" },
  { id: "adsb.fi", url: "https://opendata.adsb.fi/api/v2/mil" },
  { id: "airplanes.live", url: "https://api.airplanes.live/v2/mil" },
  { id: "adsb.one", url: "https://api.adsb.one/v2/mil" },
];
const WIRE_TTL = 10 * 60_000;

async function pullJson(
  url: string,
  timeout = 9000,
): Promise<{ ok: true; ac: RawAc[] } | { ok: false; detail: string }> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { accept: "application/json" } });
    if (!res.ok) return { ok: false, detail: `HTTP ${res.status}` };
    const body = (await res.json()) as { ac?: RawAc[] };
    return { ok: true, ac: Array.isArray(body.ac) ? body.ac : [] };
  } catch (err) {
    const message = err instanceof Error ? err.message : "unreachable";
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || /aborted|timeout/i.test(message));
    return { ok: false, detail: timedOut ? "timeout" : message };
  }
}

function sourceKind(type: string | undefined): Track["source"] {
  if (!type) return "other";
  if (type.includes("mlat")) return "mlat";
  if (type.includes("tisb")) return "tisb";
  if (type.includes("adsb")) return "adsb";
  return "other";
}

function toTrack(raw: RawAc, desc: string): Track | null {
  if (!raw.hex || typeof raw.lat !== "number" || typeof raw.lon !== "number") return null;
  const ground = raw.alt_baro === "ground";
  const altFt = typeof raw.alt_baro === "number" ? raw.alt_baro : null;
  const squawk = (raw.squawk || "").trim();
  const emergency =
    raw.emergency === "general" ||
    raw.emergency === "lifeguard" ||
    raw.emergency === "minfuel" ||
    raw.emergency === "nordo" ||
    raw.emergency === "unlawful" ||
    squawk === "7500" ||
    squawk === "7600" ||
    squawk === "7700";
  const type = (raw.t || "").trim();
  return {
    hex: raw.hex.toLowerCase(),
    callsign: (raw.flight || "").trim() || "—",
    reg: (raw.r || "").trim(),
    type: type || "—",
    desc: desc.trim(),
    role: roleOf(type, desc),
    altFt: ground ? null : altFt,
    ground: ground || altFt == null,
    gs: typeof raw.gs === "number" ? Math.round(raw.gs) : 0,
    track: typeof raw.track === "number" ? Math.round(raw.track) : null,
    squawk,
    emergency,
    lat: raw.lat,
    lon: raw.lon,
    source: sourceKind(raw.type),
    seen: typeof raw.seen === "number" ? Math.round(raw.seen) : 0,
    theater: theaterOf(raw.lat, raw.lon),
  };
}

function health(result: { ok: boolean; detail?: string }, count: number): SourceHealth {
  if (!result.ok) return { ok: false, detail: result.detail || "down" };
  return { ok: true, detail: `${count} heard` };
}

let pictureInflight: Promise<Picture> | null = null;

async function loadPicture(): Promise<Picture> {
  if (pictureInflight) return pictureInflight;
  pictureInflight = fetchPicture().finally(() => {
    pictureInflight = null;
  });
  return pictureInflight;
}

async function fetchPicture(): Promise<Picture> {
  const results = await Promise.all(
    MIL_FEEDS.map(async (feed) => {
      const pulled = await pullJson(feed.url, 1200);
      return { id: feed.id, pulled };
    }),
  );

  const best = new Map<string, RawAc>();
  for (const result of results) {
    if (!result.pulled.ok) continue;
    for (const raw of result.pulled.ac) {
      const hex = raw.hex?.toLowerCase();
      if (!hex || typeof raw.lat !== "number" || typeof raw.lon !== "number") continue;
      const prev = best.get(hex);
      const seen = typeof raw.seen === "number" ? raw.seen : 9_999;
      const prevSeen = prev && typeof prev.seen === "number" ? prev.seen : 9_999;
      if (!prev || seen < prevSeen) {
        best.set(hex, { ...raw, hex, desc: raw.desc || prev?.desc });
      } else if (!prev.desc && raw.desc) {
        prev.desc = raw.desc;
      }
    }
  }

  const aircraft: Track[] = [];
  for (const raw of best.values()) {
    const track = toTrack(raw, raw.desc || "");
    if (!track) continue;
    aircraft.push(track);
  }
  aircraft.sort((a, b) => a.seen - b.seen || a.callsign.localeCompare(b.callsign));

  const data: Picture = {
    updated: new Date().toISOString(),
    aircraft,
    sources: results.map((result) => ({
      id: result.id,
      ...health(
        result.pulled.ok ? { ok: true } : { ok: false, detail: result.pulled.detail },
        result.pulled.ok ? result.pulled.ac.length : 0,
      ),
    })),
  };
  return data;
}

function decodeXml(value: string): string {
  let out = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  for (let pass = 0; pass < 3; pass += 1) {
    const next = out
      .replace(/&/g, "&")
      .replace(/</g, "<")
      .replace(/>/g, ">")
      .replace(/"/g, '"')
      .replace(/&#0*39;/g, "'")
      .replace(/&#x27;/gi, "'")
      .replace(/&#183;/g, "·")
      .replace(/&middot;/g, "·");
    if (next === out) break;
    out = next;
  }
  return out
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(chunk: string, name: string): string {
  const match = chunk.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return match?.[1] ?? "";
}

function parseRss(xml: string, source: string, limit: number, lane: WireItem["lane"] = "open"): WireItem[] {
  const parts = xml.split(/<item\b/i).slice(1);
  const items: WireItem[] = [];
  for (const part of parts) {
    if (items.length >= limit) break;
    const title = decodeXml(tag(part, "title"));
    const href = decodeXml(tag(part, "link"));
    if (!title || !href.startsWith("http")) continue;
    const category = decodeXml(tag(part, "category"));
    const summary = decodeXml(tag(part, "description")).slice(0, 220);
    items.push({
      id: `${source}:${href}`,
      title,
      source: lane === "defcon" ? category || "Defcon Level" : source,
      lane,
      href,
      time: decodeXml(tag(part, "pubDate")),
      summary,
    });
  }
  return items;
}

async function pullText(url: string): Promise<{ status: number; text: string }> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(9000),
    headers: {
      accept: "application/geo+json, application/json, application/rss+xml, application/xml, text/xml, text/html, */*",
      "user-agent": "LanternDesk/1.0 (public OSINT reader)",
    },
    redirect: "follow",
  });
  const text = (await res.text()).slice(0, 400_000);
  return { status: res.status, text };
}

function parseNemico(html: string): WireItem[] {
  if (!html || html.includes("Service Unavailable") || !html.includes("<")) return [];
  const items: WireItem[] = [];
  const linkRe = /<a[^>]+href="(https?:\/\/[^"]+|\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRe.exec(html)) && items.length < 8) {
    const title = decodeXml(match[2]);
    if (title.length < 28 || title.length > 220) continue;
    const href = match[1].startsWith("http") ? match[1] : `https://nemico.co${match[1]}`;
    if (items.some((item) => item.href === href || item.title === title)) continue;
    items.push({
      id: `nemico:${href}`,
      title,
      source: "Nemico",
      lane: "nemico",
      href,
      time: "",
      summary: "",
    });
  }
  return items;
}

async function loadWire(): Promise<Wire> {
  if (wireCache && Date.now() - wireCache.at < WIRE_TTL) return wireCache.data;

  const [nemicoTry, openFeeds, defconFeeds] = await Promise.all([
    pullText("https://nemico.co/").catch((err: unknown) => ({
      status: 0,
      text: err instanceof Error ? err.message : "unreachable",
    })),
    Promise.all(
      OPEN_FEEDS.map(async (feed) => {
        try {
          const pulled = await pullText(feed.url);
          if (pulled.status < 200 || pulled.status >= 300) return [];
          return parseRss(pulled.text, feed.source, 5);
        } catch {
          return [];
        }
      }),
    ),
    Promise.all(
      DEFCON_FEEDS.map(async (feed) => {
        try {
          const pulled = await pullText(feed.url);
          if (pulled.status < 200 || pulled.status >= 300) return [];
          return parseRss(pulled.text, feed.source, feed.limit, "defcon");
        } catch {
          return [];
        }
      }),
    ),
  ]);
  const nemicoItems = nemicoTry.status >= 200 && nemicoTry.status < 300 ? parseNemico(nemicoTry.text) : [];

  const open = openFeeds.flat();
  open.sort((a, b) => Date.parse(b.time) - Date.parse(a.time) || a.source.localeCompare(b.source));

  const seenHref = new Set<string>();
  const defconItems: WireItem[] = [];
  for (const item of defconFeeds.flat()) {
    if (seenHref.has(item.href)) continue;
    seenHref.add(item.href);
    defconItems.push(item);
  }
  defconItems.sort((a, b) => Date.parse(b.time) - Date.parse(a.time));

  const data: Wire = {
    updated: new Date().toISOString(),
    nemico: {
      ok: nemicoItems.length > 0,
      status: nemicoTry.status,
      note:
        nemicoItems.length > 0
          ? "Homepage answered and headlines were read from the public page."
          : nemicoTry.status === 503
            ? "nemico.co returned 503 from this network. Open wires below stay live. Try the site directly on your phone."
          : nemicoTry.status === 0
            ? "nemico.co did not answer from this network. Open wires below stay live. Use the button to open the site on your phone."
            : `nemico.co did not return a readable page (HTTP ${nemicoTry.status}).`,
    },
    items: [...defconItems, ...nemicoItems, ...open].slice(0, 40),
  };
  wireCache = { at: Date.now(), data };
  return data;
}

export const getPicture = createServerFn({ method: "POST" }).handler(async () => loadPicture());

export const getWire = createServerFn({ method: "GET" }).handler(async () => loadWire());

export const refreshWire = createServerFn({ method: "POST" }).handler(async () => {
  wireCache = null;
  return loadWire();
});

function parseCommands(html: string): DefconCommand[] {
  const re = /href="(\/alerts\/[^"]+)"[^>]*title="([A-Z0-9]+) Readiness Alert: (\d) \(([^)"]+)\)"/g;
  const commands: DefconCommand[] = [];
  const seen = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const code = match[2];
    if (seen.has(code)) continue;
    seen.add(code);
    const level = Number(match[3]);
    if (!Number.isFinite(level)) continue;
    commands.push({
      code,
      name: COMMAND_NAMES[code] ?? code,
      level,
      posture: match[4],
      href: `https://www.defconlevel.com${match[1]}`,
    });
  }
  commands.sort((a, b) => a.level - b.level || a.code.localeCompare(b.code));
  return commands;
}

async function loadDefcon(): Promise<DefconBrief> {
  if (defconCache && Date.now() - defconCache.at < WIRE_TTL) return defconCache.data;

  const [home, commandsPage, current] = await Promise.all([
    pullText("https://www.defconlevel.com/").catch(() => ({ status: 0, text: "" })),
    pullText("https://www.defconlevel.com/commands").catch(() => ({ status: 0, text: "" })),
    pullText("https://www.defconlevel.com/current-level").catch(() => ({ status: 0, text: "" })),
  ]);

  const homeOk = home.status >= 200 && home.status < 300;
  const levelMatch = home.text.match(/home-hero-eyebrow-level">DEFCON\s*(\d)/i);
  const level = levelMatch ? Number(levelMatch[1]) : null;
  const asOf = home.text.match(/itemprop="dateModified">([^<]+)/)?.[1]?.trim() ?? "";
  const alertsMatch = home.text.match(/Rapid Alerts:\s*(?:<[^>]+>\s*)?(\d+)/);
  const queueMatch = home.text.match(/analysis queue:[\s\S]{0,80}?(\d+)/);
  const nuclearMatch = current.text.match(/nuclear risk level is\s*(\d)/i);
  const commands = commandsPage.status >= 200 && commandsPage.status < 300 ? parseCommands(commandsPage.text) : [];

  const data: DefconBrief = {
    updated: new Date().toISOString(),
    ok: homeOk && level != null,
    note: homeOk
      ? "OSINT estimate from Defcon Level. The official U.S. DEFCON posture is classified and is not this number."
      : `defconlevel.com did not return a readable page (HTTP ${home.status || "timeout"}).`,
    level: level != null && level >= 1 && level <= 5 ? level : null,
    codename: level != null && CODENAMES[level] ? CODENAMES[level] : "",
    asOf,
    alerts24h: alertsMatch ? Number(alertsMatch[1]) : null,
    queue: queueMatch ? Number(queueMatch[1]) : null,
    nuclear: nuclearMatch ? Number(nuclearMatch[1]) : null,
    commands,
    sources: DEFCON_SOURCES,
  };
  defconCache = { at: Date.now(), data };
  return data;
}

export const getDefcon = createServerFn({ method: "GET" }).handler(async () => loadDefcon());

export const refreshDefcon = createServerFn({ method: "POST" }).handler(async () => {
  defconCache = null;
  return loadDefcon();
});

const earlyInflight = new Map<string, Promise<EarlyBrief>>();

function hoursAgo(iso: string): number {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return 999;
  return (Date.now() - then) / 3_600_000;
}

async function loadEarly(lat: number, lon: number): Promise<EarlyBrief> {
  const key = `${lat.toFixed(1)},${lon.toFixed(1)}`;
  const pending = earlyInflight.get(key);
  if (pending) return pending;
  const job = fetchEarly(lat, lon).finally(() => earlyInflight.delete(key));
  earlyInflight.set(key, job);
  return job;
}

async function fetchEarly(lat: number, lon: number): Promise<EarlyBrief> {
  const newsQuery = `when:1h (airstrike OR "missile" OR "shot down" OR tsunami OR earthquake OR explosion OR coup OR assassination OR "martial law" OR hostage OR hurricane)`;
  const [quakes, alerts, nhc, gdacs, news, fires] = await Promise.all([
    pullText("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson").catch(() => ({ status: 0, text: "" })),
    pullText("https://api.weather.gov/alerts/active?status=actual&urgency=Immediate").catch(() => ({ status: 0, text: "" })),
    pullText("https://www.nhc.noaa.gov/index-at.xml").catch(() => ({ status: 0, text: "" })),
    pullText("https://www.gdacs.org/xml/rss.xml").catch(() => ({ status: 0, text: "" })),
    pullText(`https://news.google.com/rss/search?q=${encodeURIComponent(newsQuery)}&hl=en-US&gl=US&ceid=US:en`).catch(() => ({ status: 0, text: "" })),
    pullText("https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=15").catch(() => ({ status: 0, text: "" })),
  ]);

  const items: EarlyItem[] = [];
  const sources: EarlyBrief["sources"] = [];

  const quakeOk = quakes.status >= 200 && quakes.status < 300;
  sources.push({ id: "USGS", ok: quakeOk, detail: quakeOk ? "quakes" : `HTTP ${quakes.status || "down"}` });
  if (quakeOk) {
    try {
      const pack = JSON.parse(quakes.text) as {
        features?: Array<{ id?: string; geometry?: { coordinates?: number[] }; properties?: Record<string, unknown> }>;
      };
      const quakeItems: EarlyItem[] = [];
      for (const feature of pack.features ?? []) {
        const props = feature.properties ?? {};
        const mag = typeof props.mag === "number" ? props.mag : 0;
        const when = typeof props.time === "number" ? new Date(props.time).toISOString() : "";
        if (!when || hoursAgo(when) > 12 || mag < 4.5) continue;
        const place = typeof props.place === "string" ? props.place : "unknown place";
        const coords = feature.geometry?.coordinates;
        const near =
          coords && coords.length >= 2 && milesBetween(lat, lon, coords[1], coords[0]) <= 220
            ? "Near you · "
            : "";
        quakeItems.push({
          id: `quake:${feature.id || when}`,
          title: `${near}M${mag.toFixed(1)} ${place}`,
          source: "USGS",
          kind: "quake",
          href: typeof props.url === "string" ? props.url : "https://earthquake.usgs.gov/earthquakes/map/",
          time: when,
          summary: "Seismic network. This posts before most headlines.",
        });
      }
      quakeItems.sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
      items.push(...quakeItems.slice(0, 4));
    } catch {
      sources[sources.length - 1] = { id: "USGS", ok: false, detail: "unreadable" };
    }
  }

  const alertOk = alerts.status >= 200 && alerts.status < 300;
  sources.push({ id: "NWS", ok: alertOk, detail: alertOk ? "warnings" : `HTTP ${alerts.status || "down"}` });
  if (alertOk) {
    try {
      const pack = JSON.parse(alerts.text) as { features?: Array<{ properties?: Record<string, unknown> }> };
      const rows = (pack.features ?? [])
        .map((feature) => feature.properties ?? {})
        .filter((props) => props.severity === "Extreme" || props.severity === "Severe")
        .sort((a, b) => Date.parse(String(b.sent ?? "")) - Date.parse(String(a.sent ?? "")));
      for (const props of rows) {
        const when = typeof props.sent === "string" ? props.sent : "";
        if (!when || hoursAgo(when) > 6) continue;
        const event = typeof props.event === "string" ? props.event : "Warning";
        const area = typeof props.areaDesc === "string" ? props.areaDesc.split(";")[0].trim() : "";
        const href = typeof props.web === "string" && props.web.startsWith("http")
          ? props.web
          : typeof props.id === "string" && props.id.startsWith("http")
            ? props.id
            : "https://www.weather.gov/";
        items.push({
          id: `nws:${typeof props.id === "string" ? props.id : event + when}`,
          title: area ? `${event} · ${area}` : event,
          source: "NWS",
          kind: "weather",
          href,
          time: when,
          summary: typeof props.headline === "string" ? props.headline.slice(0, 180) : "Immediate warning.",
        });
        if (items.filter((item) => item.kind === "weather").length >= 2) break;
      }
    } catch {
      sources[sources.length - 1] = { id: "NWS", ok: false, detail: "unreadable" };
    }
  }

  const nhcOk = nhc.status >= 200 && nhc.status < 300;
  sources.push({ id: "NHC", ok: nhcOk, detail: nhcOk ? "cyclones" : `HTTP ${nhc.status || "down"}` });
  if (nhcOk) {
    for (const item of parseRss(nhc.text, "NHC", 6)) {
      if (/season runs|no tropical|no active|there are no|outlook|graphical/i.test(`${item.title} ${item.summary}`)) continue;
      if (!/advisory|hurricane|tropical storm|depression/i.test(`${item.title} ${item.summary}`)) continue;
      items.push({
        id: `nhc:${item.href}`,
        title: item.title,
        source: "NHC",
        kind: "storm",
        href: item.href,
        time: item.time || new Date().toISOString(),
        summary: item.summary || "Hurricane center bulletin.",
      });
    }
  }

  const gdacsOk = gdacs.status >= 200 && gdacs.status < 300;
  sources.push({ id: "GDACS", ok: gdacsOk, detail: gdacsOk ? "disasters" : `HTTP ${gdacs.status || "down"}` });
  if (gdacsOk) {
    for (const item of parseRss(gdacs.text, "GDACS", 4)) {
      if (item.time && hoursAgo(item.time) > 24) continue;
      items.push({
        id: `gdacs:${item.href}`,
        title: item.title,
        source: "GDACS",
        kind: "storm",
        href: item.href,
        time: item.time || new Date().toISOString(),
        summary: item.summary || "Disaster alert, published ahead of most wires.",
      });
    }
  }

  const newsOk = news.status >= 200 && news.status < 300;
  sources.push({ id: "News", ok: newsOk, detail: newsOk ? "last hour" : `HTTP ${news.status || "down"}` });
  if (newsOk) {
    for (const item of parseRss(news.text, "Google News", 8)) {
      if (/google news|when:1h/i.test(item.title)) continue;
      if (item.time && hoursAgo(item.time) > 3) continue;
      items.push({
        id: `news:${item.href}`,
        title: item.title,
        source: "Google News",
        kind: "headline",
        href: item.href,
        time: item.time || new Date().toISOString(),
        summary: "Headline from the last hour. Sensors above this are earlier.",
      });
    }
  }

  const fireOk = fires.status >= 200 && fires.status < 300;
  sources.push({ id: "EONET", ok: fireOk, detail: fireOk ? "fires" : `HTTP ${fires.status || "down"}` });
  if (fireOk) {
    try {
      const pack = JSON.parse(fires.text) as {
        events?: Array<{ title?: string; link?: string; categories?: Array<{ title?: string }>; geometry?: Array<{ date?: string }> }>;
      };
      for (const event of pack.events ?? []) {
        const when = event.geometry?.[event.geometry.length - 1]?.date || "";
        if (!when || hoursAgo(when) > 24) continue;
        const kindName = event.categories?.[0]?.title || "Event";
        items.push({
          id: `eonet:${event.link || event.title}`,
          title: event.title || kindName,
          source: "NASA EONET",
          kind: "fire",
          href: event.link || "https://eonet.gsfc.nasa.gov/",
          time: when,
          summary: `${kindName}. Satellite detection, not a newsroom.`,
        });
        if (items.filter((item) => item.kind === "fire").length >= 3) break;
      }
    } catch {
      sources[sources.length - 1] = { id: "EONET", ok: false, detail: "unreadable" };
    }
  }

  items.sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
  const fresh = items.slice(0, 16);
  const live = sources.filter((source) => source.ok).map((source) => source.id);
  return {
    updated: new Date().toISOString(),
    note: live.length
      ? `Checked ${live.join(", ")}. Quakes, warnings, and cyclone bulletins land before headlines.`
      : "Early feeds did not answer. They will be tried again.",
    items: fresh,
    sources,
  };
}

export const getEarly = createServerFn({ method: "POST" })
  .validator((input: unknown) => placePoint(input))
  .handler(async ({ data }) => loadEarly(data.lat, data.lon));

const OCALA = { lat: 29.187, lon: -82.14 };
const placeCache = new Map<string, { at: number; data: PlaceBrief }>();
const skyCache = new Map<string, { at: number; data: { updated: string; note: string; aircraft: Overhead[] } }>();
const skyInflight = new Map<string, Promise<{ updated: string; note: string; aircraft: Overhead[] }>>();
const PLACE_TTL = 45_000;
const JUNK = /obituary|realtor|for sale|how to watch|wedding|vs\.|job opening|horoscope/i;

function placePoint(input: unknown): { lat: number; lon: number } {
  const raw = input as { lat?: unknown; lon?: unknown } | null;
  const lat = Number(raw?.lat);
  const lon = Number(raw?.lon);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    return OCALA;
  }
  return { lat: Math.round(lat * 1000) / 1000, lon: Math.round(lon * 1000) / 1000 };
}

function milesBetween(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLon = (bLon - aLon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLon / 2) ** 2;
  return 3440.065 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function bearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad);
  const x =
    Math.cos(lat1 * rad) * Math.sin(lat2 * rad) -
    Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad);
  return (Math.atan2(y, x) * 180) / Math.PI + 360;
}

async function loadSky(lat: number, lon: number): Promise<{ updated: string; note: string; aircraft: Overhead[] }> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const pending = skyInflight.get(key);
  if (pending) return pending;

  const job = pullSky(lat, lon, key).finally(() => {
    if (skyInflight.get(key) === job) skyInflight.delete(key);
  });
  skyInflight.set(key, job);
  return job;
}

async function pullSky(
  lat: number,
  lon: number,
  key: string,
): Promise<{ updated: string; note: string; aircraft: Overhead[] }> {
  const sky = await pullJson(`https://api.adsb.lol/v2/lat/${lat}/lon/${lon}/dist/40`, 2500);
  if (!sky.ok) {
    const prev = skyCache.get(key);
    if (prev) return prev.data;
    return { updated: new Date().toISOString(), note: "adsb.lol did not answer", aircraft: [] };
  }

  const aircraft: Overhead[] = [];
  for (const row of sky.ac) {
    if (typeof row.lat !== "number" || typeof row.lon !== "number") continue;
    const ground = row.alt_baro === "ground";
    const dist = typeof row.dst === "number" ? row.dst : milesBetween(lat, lon, row.lat, row.lon);
    const bearing = (bearingDeg(lat, lon, row.lat, row.lon) + 360) % 360;
    aircraft.push({
      hex: (row.hex ?? "").toLowerCase(),
      callsign: (row.flight ?? "").trim() || (row.r ?? "").trim() || (row.hex ?? "unknown").toUpperCase(),
      reg: (row.r ?? "").trim(),
      type: row.t || row.desc || "",
      altFt: typeof row.alt_baro === "number" ? row.alt_baro : null,
      ground,
      gs: typeof row.gs === "number" ? row.gs : 0,
      track: typeof row.track === "number" ? row.track : null,
      squawk: (row.squawk ?? "").trim(),
      seen: typeof row.seen === "number" ? Math.round(row.seen) : 0,
      distNm: Math.round(dist * 10) / 10,
      bearing: Math.round(bearing),
      climb: typeof row.baro_rate === "number" ? row.baro_rate : null,
      lat: row.lat,
      lon: row.lon,
      emergency: Boolean(row.emergency && row.emergency !== "none"),
    });
  }
  aircraft.sort((a, b) => Number(a.ground) - Number(b.ground) || a.distNm - b.distNm);
  const airborne = aircraft.filter((craft) => !craft.ground).length;
  const data = {
    updated: new Date().toISOString(),
    note: `${airborne} airborne · ${sky.ac.length} broadcasting inside 46 miles`,
    aircraft: aircraft.slice(0, 40),
  };
  skyCache.set(key, { at: Date.now(), data });
  return data;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

async function loadPlace(lat: number, lon: number): Promise<PlaceBrief> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const hit = placeCache.get(key);
  if (hit && Date.now() - hit.at < PLACE_TTL) return hit.data;

  const [alertsRaw, pointsRaw] = await Promise.all([
    pullText(`https://api.weather.gov/alerts/active?point=${lat},${lon}`).catch(() => ({ status: 0, text: "" })),
    pullText(`https://api.weather.gov/points/${lat},${lon}`).catch(() => ({ status: 0, text: "" })),
  ]);

  let city = "";
  let forecastUrl = "";
  if (pointsRaw.status >= 200 && pointsRaw.status < 300) {
    try {
      const points = JSON.parse(pointsRaw.text) as { properties?: Record<string, unknown> };
      const rel = asRecord(asRecord(points.properties?.relativeLocation).properties);
      const name = typeof rel.city === "string" ? rel.city : "";
      const state = typeof rel.state === "string" ? rel.state : "";
      city = [name, state].filter(Boolean).join(", ");
      forecastUrl = typeof points.properties?.forecast === "string" ? points.properties.forecast : "";
    } catch {
      city = "";
    }
  }

  const alerts: PlaceAlert[] = [];
  if (alertsRaw.status >= 200 && alertsRaw.status < 300) {
    try {
      const pack = JSON.parse(alertsRaw.text) as { features?: Array<{ properties?: Record<string, unknown> }> };
      for (const feature of pack.features ?? []) {
        if (alerts.length >= 6) break;
        const props = feature.properties ?? {};
        const event = typeof props.event === "string" ? props.event : "";
        if (!event) continue;
        alerts.push({
          id: typeof props.id === "string" ? props.id : event,
          event,
          severity: typeof props.severity === "string" ? props.severity : "",
          headline: typeof props.headline === "string" ? props.headline : event,
        });
      }
    } catch {
      /* empty alerts stay empty */
    }
  }

  const forecast: PlaceForecast[] = [];
  if (forecastUrl.startsWith("https://api.weather.gov/")) {
    try {
      const pulled = await pullText(forecastUrl);
      if (pulled.status >= 200 && pulled.status < 300) {
        const pack = JSON.parse(pulled.text) as {
          properties?: { periods?: Array<Record<string, unknown>> };
        };
        for (const period of pack.properties?.periods ?? []) {
          if (forecast.length >= 3) break;
          const name = typeof period.name === "string" ? period.name : "";
          if (!name) continue;
          const temp = period.temperature;
          const unit = typeof period.temperatureUnit === "string" ? period.temperatureUnit : "";
          forecast.push({
            name,
            temp: typeof temp === "number" ? `${temp}°${unit}` : "—",
            wind: [period.windSpeed, period.windDirection].filter((part) => typeof part === "string").join(" "),
            short: typeof period.shortForecast === "string" ? period.shortForecast : "",
          });
        }
      }
    } catch {
      /* forecast stays empty */
    }
  }

  const sky = await loadSky(lat, lon);

  const stories: PlaceStory[] = [];
  const seen = new Set<string>();
  const newsCity = city || "Ocala, Florida";
  const feeds: Array<{ source: string; url: string }> = [];
  if (milesBetween(lat, lon, OCALA.lat, OCALA.lon) < 60) {
    feeds.push({ source: "Ocala Gazette", url: "https://www.ocalagazette.com/feed/" });
  }
  const q = `"${newsCity}" (crash OR wreck OR fire OR shooting OR arrest OR storm OR flood OR hurricane OR missing)`;
  feeds.push({
    source: "Local wire",
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`,
  });

  const pages = await Promise.all(
    feeds.map(async (feed) => {
      try {
        const pulled = await pullText(feed.url);
        if (pulled.status < 200 || pulled.status >= 300) return [];
        return parseRss(pulled.text, feed.source, 8).map((item) => ({
          title: item.title,
          href: item.href,
          source: item.source,
          time: item.time,
        }));
      } catch {
        return [] as PlaceStory[];
      }
    }),
  );
  for (const item of pages.flat()) {
    if (stories.length >= 6 || JUNK.test(item.title) || seen.has(item.title)) continue;
    seen.add(item.title);
    stories.push(item);
  }

  const data: PlaceBrief = {
    updated: new Date().toISOString(),
    ok: sky.aircraft.length > 0 || Boolean(city),
    city,
    note: sky.aircraft.length
      ? "Weather is National Weather Service. Overhead is whoever is broadcasting within 46 miles."
      : sky.note,
    alerts,
    forecast,
    overhead: sky.aircraft.slice(0, 12),
    overheadNote: sky.note,
    stories,
  };
  placeCache.set(key, { at: Date.now(), data });
  return data;
}

export const getOverhead = createServerFn({ method: "GET" })
  .validator((input: unknown) => placePoint(input))
  .handler(async ({ data }) => loadSky(data.lat, data.lon));

export const getPlace = createServerFn({ method: "GET" })
  .validator((input: unknown) => placePoint(input))
  .handler(async ({ data }) => loadPlace(data.lat, data.lon));

export const refreshPlace = createServerFn({ method: "POST" })
  .validator((input: unknown) => placePoint(input))
  .handler(async ({ data }) => {
    placeCache.delete(`${data.lat.toFixed(2)},${data.lon.toFixed(2)}`);
    skyCache.delete(`${data.lat.toFixed(2)},${data.lon.toFixed(2)}`);
    return loadPlace(data.lat, data.lon);
  });

type RawStation = {
  id: string;
  name: string;
  kind: "WSR-88D" | "TDWR";
  lat: number;
  lon: number;
  mode: string;
  heardAt: string;
};

let radarStations: { at: number; rows: RawStation[] } | null = null;

function scanAge(iso: string): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "";
  const min = Math.max(0, Math.round((Date.now() - then) / 60_000));
  if (min < 2) return "scan just in";
  if (min < 90) return `scan ${min} min ago`;
  return `scan ${Math.round(min / 60)} hr ago`;
}

async function loadStations(): Promise<RawStation[]> {
  if (radarStations && Date.now() - radarStations.at < 20 * 60_000) return radarStations.rows;
  const res = await fetch("https://api.weather.gov/radar/stations", {
    signal: AbortSignal.timeout(12_000),
    headers: {
      accept: "application/geo+json",
      "user-agent": "LanternDesk/1.0 (public OSINT reader)",
    },
  });
  if (res.status < 200 || res.status >= 300) throw new Error(String(res.status));
  const pack = (await res.json()) as {
    features?: Array<{ geometry?: { coordinates?: number[] }; properties?: Record<string, unknown> }>;
  };
  const rows: RawStation[] = [];
  for (const feature of pack.features ?? []) {
    const props = feature.properties ?? {};
    const kind = props.stationType;
    if (kind !== "WSR-88D" && kind !== "TDWR") continue;
    const coords = feature.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const rda = asRecord(asRecord(props.rda).properties);
    const latency = asRecord(props.latency);
    const id = typeof props.id === "string" ? props.id : "";
    const name = typeof props.name === "string" ? props.name : id;
    if (!id || !Number.isFinite(coords[0]) || !Number.isFinite(coords[1])) continue;
    rows.push({
      id,
      name,
      kind,
      lon: coords[0],
      lat: coords[1],
      mode: typeof rda.mode === "string" ? rda.mode : "",
      heardAt: typeof latency.levelTwoLastReceivedTime === "string" ? latency.levelTwoLastReceivedTime : "",
    });
  }
  radarStations = { at: Date.now(), rows };
  return rows;
}

async function loadRadar(lat: number, lon: number): Promise<RadarBrief> {
  const empty: RadarBrief = {
    updated: new Date().toISOString(),
    ok: false,
    note: "Radar sites did not load.",
    sites: [],
  };
  let rows: RawStation[] = [];
  try {
    rows = await loadStations();
  } catch {
    return empty;
  }
  const sites: RadarSite[] = rows
    .map((row) => {
      const distNm = milesBetween(lat, lon, row.lat, row.lon);
      const fullNm = row.kind === "TDWR" ? 48 : 248;
      const lowNm = row.kind === "TDWR" ? 30 : 124;
      return {
        id: row.id,
        name: row.name,
        kind: row.kind,
        lat: row.lat,
        lon: row.lon,
        distNm: Math.round(distNm * 10) / 10,
        low: distNm <= lowNm,
        full: distNm <= fullNm,
        mode: row.mode || "status unknown",
        heard: scanAge(row.heardAt),
      };
    })
    .filter((site) => site.distNm <= (site.kind === "TDWR" ? 80 : 290))
    .sort((a, b) => a.distNm - b.distNm)
    .slice(0, 6);

  const cover = sites.filter((site) => site.full);
  const nearest = cover[0] ?? sites[0];
  const note = !nearest
    ? "No weather radar is published near this point."
    : cover.length
      ? `${cover.length} radars reach this point. Closest is ${nearest.name} (${nearest.id}). ${nearest.low ? "The low beam still sees storms near the ground here." : "Only the higher beam clears this point, so low storms can hide."}`
      : `Nothing reaches this point. Nearest dish is ${nearest.name} (${nearest.id}).`;
  return { updated: new Date().toISOString(), ok: sites.length > 0, note, sites };
}

export const getRadar = createServerFn({ method: "GET" })
  .validator((input: unknown) => placePoint(input))
  .handler(async ({ data }) => loadRadar(data.lat, data.lon));

export const searchPlaces = createServerFn({ method: "GET" })
  .validator((input: unknown) => {
    const q = String((input as { q?: unknown })?.q ?? "")
      .replace(/[^\w\s,.'-]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
    return { q };
  })
  .handler(async ({ data }) => {
    if (data.q.length < 2) return [] as PlaceHit[];
    try {
      const pulled = await pullText(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(data.q)}`,
      );
      if (pulled.status < 200 || pulled.status >= 300) return [] as PlaceHit[];
      const rows = JSON.parse(pulled.text) as Array<{ display_name?: string; lat?: string; lon?: string }>;
      return rows
        .map((row) => {
          const lat = Number(row.lat);
          const lon = Number(row.lon);
          const label = (row.display_name ?? "")
            .split(",")
            .slice(0, 3)
            .map((part) => part.trim())
            .filter(Boolean)
            .join(", ");
          return { label, lat, lon };
        })
        .filter((row) => row.label && Number.isFinite(row.lat) && Number.isFinite(row.lon));
    } catch {
      return [] as PlaceHit[];
    }
  });
