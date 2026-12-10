import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { a as roleOf, s as theaterOf } from "./air-types-DRJHSGHK.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/desk.functions-BBcnjfhI.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var OPEN_FEEDS = [
	{
		source: "Breaking Defense",
		url: "https://breakingdefense.com/feed/"
	},
	{
		source: "Defense News",
		url: "https://www.defensenews.com/arc/outboundfeeds/rss/?outputType=xml"
	},
	{
		source: "The War Zone",
		url: "https://www.thedrive.com/the-war-zone/feed"
	},
	{
		source: "The Aviationist",
		url: "https://feeds.feedburner.com/TheAviationist"
	}
];
var DEFCON_FEEDS = [{
	source: "Defcon Level",
	url: "https://www.defconlevel.com/intel-feed/rss/rapid",
	limit: 12
}, {
	source: "Defcon Intel",
	url: "https://www.defconlevel.com/intel-feed/rss/alerts",
	limit: 8
}];
var DEFCON_SOURCES = [
	{
		name: "Rapid Alerts RSS",
		detail: "Military, cyber, disaster, and travel alerts. Each item names its primary source and a confidence line.",
		href: "https://www.defconlevel.com/intel-feed/rss/rapid"
	},
	{
		name: "Live Intel RSS",
		detail: "Shorter public set: command statements, embassy alerts, and coalition notices.",
		href: "https://www.defconlevel.com/intel-feed/rss/alerts"
	},
	{
		name: "Official confirmation",
		detail: "Pentagon briefings, declassified records, and congressional testimony. They mark a change verified only when one of these surfaces."
	},
	{
		name: "Government statements",
		detail: "Combatant command releases, State Department and embassy security alerts, and UK FCDO travel advice."
	},
	{
		name: "CERTs and vendors",
		detail: "CCCS, CERT-EU, CERT-FR, and vendor advisories such as Microsoft, Fortinet, and SolarWinds."
	},
	{
		name: "Hazards",
		detail: "USGS earthquake notices and USGS volcano notices."
	},
	{
		name: "Estimate changes",
		detail: "Deployments, exercises, weapons tests, and diplomatic signals. Their rule is at least two independent sources before the global estimate moves."
	},
	{
		name: "Markets",
		detail: "Treasury, EIA, and Federal Reserve feed their financial tools. Those numbers are not the DEFCON estimate."
	},
	{
		name: "Longer writeups",
		detail: "Defcon Alerts on Substack and their Patreon. This desk reads the public pages and RSS only.",
		href: "https://www.defconalerts.com/"
	}
];
var COMMAND_NAMES = {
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
	FINCOM: "Financial Command"
};
var CODENAMES = [
	"",
	"COCKED PISTOL",
	"FAST PACE",
	"ROUND HOUSE",
	"DOUBLE TAKE",
	"FADE OUT"
];
var pictureCache = null;
var wireCache = null;
var defconCache = null;
var PICTURE_TTL = 15e3;
var WIRE_TTL = 6e5;
async function pullJson(url) {
	try {
		const res = await fetch(url, {
			signal: AbortSignal.timeout(9e3),
			headers: { accept: "application/json" }
		});
		if (!res.ok) return {
			ok: false,
			detail: `HTTP ${res.status}`
		};
		const body = await res.json();
		return {
			ok: true,
			ac: Array.isArray(body.ac) ? body.ac : []
		};
	} catch (err) {
		return {
			ok: false,
			detail: err instanceof Error ? err.message : "unreachable"
		};
	}
}
function sourceKind(type) {
	if (!type) return "other";
	if (type.includes("mlat")) return "mlat";
	if (type.includes("tisb")) return "tisb";
	if (type.includes("adsb")) return "adsb";
	return "other";
}
function toTrack(raw, desc) {
	if (!raw.hex || typeof raw.lat !== "number" || typeof raw.lon !== "number") return null;
	const ground = raw.alt_baro === "ground";
	const altFt = typeof raw.alt_baro === "number" ? raw.alt_baro : null;
	const squawk = (raw.squawk || "").trim();
	const emergency = raw.emergency === "general" || raw.emergency === "lifeguard" || raw.emergency === "minfuel" || raw.emergency === "nordo" || raw.emergency === "unlawful" || squawk === "7500" || squawk === "7600" || squawk === "7700";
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
		theater: theaterOf(raw.lat, raw.lon)
	};
}
function health(result, count) {
	if (!result.ok) return {
		ok: false,
		detail: result.detail || "down"
	};
	return {
		ok: true,
		detail: `${count} heard`
	};
}
async function loadPicture() {
	if (pictureCache && Date.now() - pictureCache.at < PICTURE_TTL) return pictureCache.data;
	const [lol, fi] = await Promise.all([pullJson("https://api.adsb.lol/v2/mil"), pullJson("https://opendata.adsb.fi/api/v2/mil")]);
	const descByHex = /* @__PURE__ */ new Map();
	if (fi.ok) {
		for (const ac of fi.ac) if (ac.hex && ac.desc) descByHex.set(ac.hex.toLowerCase(), ac.desc);
	}
	const primary = lol.ok ? lol.ac : fi.ok ? fi.ac : [];
	const seen = /* @__PURE__ */ new Set();
	const aircraft = [];
	for (const raw of primary) {
		const hex = raw.hex?.toLowerCase();
		if (!hex || seen.has(hex)) continue;
		const track = toTrack(raw, raw.desc || descByHex.get(hex) || "");
		if (!track) continue;
		seen.add(hex);
		aircraft.push(track);
	}
	const data = {
		updated: (/* @__PURE__ */ new Date()).toISOString(),
		aircraft,
		sources: {
			lol: health(lol.ok ? { ok: true } : {
				ok: false,
				detail: lol.detail
			}, lol.ok ? lol.ac.length : 0),
			fi: health(fi.ok ? { ok: true } : {
				ok: false,
				detail: fi.detail
			}, fi.ok ? fi.ac.length : 0)
		}
	};
	pictureCache = {
		at: Date.now(),
		data
	};
	return data;
}
function decodeXml(value) {
	let out = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
	for (let pass = 0; pass < 3; pass += 1) {
		const next = out.replace(/&/g, "&").replace(/</g, "<").replace(/>/g, ">").replace(/"/g, "\"").replace(/&#0*39;/g, "'").replace(/&#x27;/gi, "'").replace(/&#183;/g, "·").replace(/&middot;/g, "·");
		if (next === out) break;
		out = next;
	}
	return out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
function tag(chunk, name) {
	return chunk.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"))?.[1] ?? "";
}
function parseRss(xml, source, limit, lane = "open") {
	const parts = xml.split(/<item\b/i).slice(1);
	const items = [];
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
			summary
		});
	}
	return items;
}
async function pullText(url) {
	const res = await fetch(url, {
		signal: AbortSignal.timeout(9e3),
		headers: {
			accept: "application/geo+json, application/json, application/rss+xml, application/xml, text/xml, text/html, */*",
			"user-agent": "LanternDesk/1.0 (public OSINT reader)"
		},
		redirect: "follow"
	});
	const text = (await res.text()).slice(0, 4e5);
	return {
		status: res.status,
		text
	};
}
function parseNemico(html) {
	if (!html || html.includes("Service Unavailable") || !html.includes("<")) return [];
	const items = [];
	const linkRe = /<a[^>]+href="(https?:\/\/[^"]+|\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
	let match;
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
			summary: ""
		});
	}
	return items;
}
async function loadWire() {
	if (wireCache && Date.now() - wireCache.at < WIRE_TTL) return wireCache.data;
	const [nemicoTry, openFeeds, defconFeeds] = await Promise.all([
		pullText("https://nemico.co/").catch((err) => ({
			status: 0,
			text: err instanceof Error ? err.message : "unreachable"
		})),
		Promise.all(OPEN_FEEDS.map(async (feed) => {
			try {
				const pulled = await pullText(feed.url);
				if (pulled.status < 200 || pulled.status >= 300) return [];
				return parseRss(pulled.text, feed.source, 5);
			} catch {
				return [];
			}
		})),
		Promise.all(DEFCON_FEEDS.map(async (feed) => {
			try {
				const pulled = await pullText(feed.url);
				if (pulled.status < 200 || pulled.status >= 300) return [];
				return parseRss(pulled.text, feed.source, feed.limit, "defcon");
			} catch {
				return [];
			}
		}))
	]);
	const nemicoItems = nemicoTry.status >= 200 && nemicoTry.status < 300 ? parseNemico(nemicoTry.text) : [];
	const open = openFeeds.flat();
	open.sort((a, b) => Date.parse(b.time) - Date.parse(a.time) || a.source.localeCompare(b.source));
	const seenHref = /* @__PURE__ */ new Set();
	const defconItems = [];
	for (const item of defconFeeds.flat()) {
		if (seenHref.has(item.href)) continue;
		seenHref.add(item.href);
		defconItems.push(item);
	}
	defconItems.sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
	const data = {
		updated: (/* @__PURE__ */ new Date()).toISOString(),
		nemico: {
			ok: nemicoItems.length > 0,
			status: nemicoTry.status,
			note: nemicoItems.length > 0 ? "Homepage answered and headlines were read from the public page." : nemicoTry.status === 503 ? "nemico.co returned 503 from this network. Open wires below stay live. Try the site directly on your phone." : nemicoTry.status === 0 ? "nemico.co did not answer from this network. Open wires below stay live. Use the button to open the site on your phone." : `nemico.co did not return a readable page (HTTP ${nemicoTry.status}).`
		},
		items: [
			...defconItems,
			...nemicoItems,
			...open
		].slice(0, 40)
	};
	wireCache = {
		at: Date.now(),
		data
	};
	return data;
}
var getPicture_createServerFn_handler = createServerRpc({
	id: "61b4e7fb96a81c7152619f13973af3eb08ed833c0a5dfa40d141e9586017308e",
	name: "getPicture",
	filename: "src/lib/desk.functions.ts"
}, (opts) => getPicture.__executeServer(opts));
var getPicture = createServerFn({ method: "GET" }).handler(getPicture_createServerFn_handler, async () => loadPicture());
var getWire_createServerFn_handler = createServerRpc({
	id: "43a55824007a5e7d6b3e4d6cd831895f2dfd3e956f41dd0986753d5fe3ccc260",
	name: "getWire",
	filename: "src/lib/desk.functions.ts"
}, (opts) => getWire.__executeServer(opts));
var getWire = createServerFn({ method: "GET" }).handler(getWire_createServerFn_handler, async () => loadWire());
var refreshWire_createServerFn_handler = createServerRpc({
	id: "ced91361bcda203a57474223a47d273bf491bd2b5e3ae07b17ec3c016f435028",
	name: "refreshWire",
	filename: "src/lib/desk.functions.ts"
}, (opts) => refreshWire.__executeServer(opts));
var refreshWire = createServerFn({ method: "POST" }).handler(refreshWire_createServerFn_handler, async () => {
	wireCache = null;
	return loadWire();
});
function parseCommands(html) {
	const re = /href="(\/alerts\/[^"]+)"[^>]*title="([A-Z0-9]+) Readiness Alert: (\d) \(([^)"]+)\)"/g;
	const commands = [];
	const seen = /* @__PURE__ */ new Set();
	let match;
	while (match = re.exec(html)) {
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
			href: `https://www.defconlevel.com${match[1]}`
		});
	}
	commands.sort((a, b) => a.level - b.level || a.code.localeCompare(b.code));
	return commands;
}
async function loadDefcon() {
	if (defconCache && Date.now() - defconCache.at < WIRE_TTL) return defconCache.data;
	const [home, commandsPage, current] = await Promise.all([
		pullText("https://www.defconlevel.com/").catch(() => ({
			status: 0,
			text: ""
		})),
		pullText("https://www.defconlevel.com/commands").catch(() => ({
			status: 0,
			text: ""
		})),
		pullText("https://www.defconlevel.com/current-level").catch(() => ({
			status: 0,
			text: ""
		}))
	]);
	const homeOk = home.status >= 200 && home.status < 300;
	const levelMatch = home.text.match(/home-hero-eyebrow-level">DEFCON\s*(\d)/i);
	const level = levelMatch ? Number(levelMatch[1]) : null;
	const asOf = home.text.match(/itemprop="dateModified">([^<]+)/)?.[1]?.trim() ?? "";
	const alertsMatch = home.text.match(/Rapid Alerts:\s*(?:<[^>]+>\s*)?(\d+)/);
	const queueMatch = home.text.match(/analysis queue:[\s\S]{0,80}?(\d+)/);
	const nuclearMatch = current.text.match(/nuclear risk level is\s*(\d)/i);
	const commands = commandsPage.status >= 200 && commandsPage.status < 300 ? parseCommands(commandsPage.text) : [];
	const data = {
		updated: (/* @__PURE__ */ new Date()).toISOString(),
		ok: homeOk && level != null,
		note: homeOk ? "OSINT estimate from Defcon Level. The official U.S. DEFCON posture is classified and is not this number." : `defconlevel.com did not return a readable page (HTTP ${home.status || "timeout"}).`,
		level: level != null && level >= 1 && level <= 5 ? level : null,
		codename: level != null && CODENAMES[level] ? CODENAMES[level] : "",
		asOf,
		alerts24h: alertsMatch ? Number(alertsMatch[1]) : null,
		queue: queueMatch ? Number(queueMatch[1]) : null,
		nuclear: nuclearMatch ? Number(nuclearMatch[1]) : null,
		commands,
		sources: DEFCON_SOURCES
	};
	defconCache = {
		at: Date.now(),
		data
	};
	return data;
}
var getDefcon_createServerFn_handler = createServerRpc({
	id: "6234e8761aa88c96b2aa0fb31d76cda48f9f006ca11aa68ba181b0e6cc6333e1",
	name: "getDefcon",
	filename: "src/lib/desk.functions.ts"
}, (opts) => getDefcon.__executeServer(opts));
var getDefcon = createServerFn({ method: "GET" }).handler(getDefcon_createServerFn_handler, async () => loadDefcon());
var refreshDefcon_createServerFn_handler = createServerRpc({
	id: "136f4a0cf31da97db265f010eb015a3d11acb5cc2bd5833d3846d9fd299b249f",
	name: "refreshDefcon",
	filename: "src/lib/desk.functions.ts"
}, (opts) => refreshDefcon.__executeServer(opts));
var refreshDefcon = createServerFn({ method: "POST" }).handler(refreshDefcon_createServerFn_handler, async () => {
	defconCache = null;
	return loadDefcon();
});
var OCALA = {
	lat: 29.187,
	lon: -82.14
};
var placeCache = /* @__PURE__ */ new Map();
var skyCache = /* @__PURE__ */ new Map();
var PLACE_TTL = 45e3;
var SKY_TTL = 5e3;
var JUNK = /obituary|realtor|for sale|how to watch|wedding|vs\.|job opening|horoscope/i;
function placePoint(input) {
	const raw = input;
	const lat = Number(raw?.lat);
	const lon = Number(raw?.lon);
	if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) return OCALA;
	return {
		lat: Math.round(lat * 1e3) / 1e3,
		lon: Math.round(lon * 1e3) / 1e3
	};
}
function milesBetween(aLat, aLon, bLat, bLon) {
	const rad = Math.PI / 180;
	const dLat = (bLat - aLat) * rad;
	const dLon = (bLon - aLon) * rad;
	const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLon / 2) ** 2;
	return 6880.13 * Math.asin(Math.min(1, Math.sqrt(h)));
}
function bearingDeg(lat1, lon1, lat2, lon2) {
	const rad = Math.PI / 180;
	const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad);
	const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad);
	return Math.atan2(y, x) * 180 / Math.PI + 360;
}
async function loadSky(lat, lon) {
	const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
	const hit = skyCache.get(key);
	if (hit && Date.now() - hit.at < SKY_TTL) return hit.data;
	const sky = await pullJson(`https://api.adsb.lol/v2/lat/${lat}/lon/${lon}/dist/40`).catch(() => ({
		ok: false,
		detail: "timeout"
	}));
	const aircraft = [];
	if (sky.ok) {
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
				emergency: Boolean(row.emergency && row.emergency !== "none")
			});
		}
		aircraft.sort((a, b) => Number(a.ground) - Number(b.ground) || a.distNm - b.distNm);
	}
	const airborne = aircraft.filter((craft) => !craft.ground).length;
	const data = {
		updated: (/* @__PURE__ */ new Date()).toISOString(),
		note: sky.ok ? `${airborne} airborne · ${sky.ac.length} broadcasting inside 40 nm` : "adsb.lol did not answer",
		aircraft: aircraft.slice(0, 40)
	};
	skyCache.set(key, {
		at: Date.now(),
		data
	});
	return data;
}
function asRecord(value) {
	return value && typeof value === "object" ? value : {};
}
async function loadPlace(lat, lon) {
	const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
	const hit = placeCache.get(key);
	if (hit && Date.now() - hit.at < PLACE_TTL) return hit.data;
	const [alertsRaw, pointsRaw] = await Promise.all([pullText(`https://api.weather.gov/alerts/active?point=${lat},${lon}`).catch(() => ({
		status: 0,
		text: ""
	})), pullText(`https://api.weather.gov/points/${lat},${lon}`).catch(() => ({
		status: 0,
		text: ""
	}))]);
	let city = "";
	let forecastUrl = "";
	if (pointsRaw.status >= 200 && pointsRaw.status < 300) try {
		const points = JSON.parse(pointsRaw.text);
		const rel = asRecord(asRecord(points.properties?.relativeLocation).properties);
		city = [typeof rel.city === "string" ? rel.city : "", typeof rel.state === "string" ? rel.state : ""].filter(Boolean).join(", ");
		forecastUrl = typeof points.properties?.forecast === "string" ? points.properties.forecast : "";
	} catch {
		city = "";
	}
	const alerts = [];
	if (alertsRaw.status >= 200 && alertsRaw.status < 300) try {
		const pack = JSON.parse(alertsRaw.text);
		for (const feature of pack.features ?? []) {
			if (alerts.length >= 6) break;
			const props = feature.properties ?? {};
			const event = typeof props.event === "string" ? props.event : "";
			if (!event) continue;
			alerts.push({
				id: typeof props.id === "string" ? props.id : event,
				event,
				severity: typeof props.severity === "string" ? props.severity : "",
				headline: typeof props.headline === "string" ? props.headline : event
			});
		}
	} catch {}
	const forecast = [];
	if (forecastUrl.startsWith("https://api.weather.gov/")) try {
		const pulled = await pullText(forecastUrl);
		if (pulled.status >= 200 && pulled.status < 300) {
			const pack = JSON.parse(pulled.text);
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
					short: typeof period.shortForecast === "string" ? period.shortForecast : ""
				});
			}
		}
	} catch {}
	const sky = await loadSky(lat, lon);
	const stories = [];
	const seen = /* @__PURE__ */ new Set();
	const newsCity = city || "Ocala, Florida";
	const feeds = [];
	if (milesBetween(lat, lon, OCALA.lat, OCALA.lon) < 60) feeds.push({
		source: "Ocala Gazette",
		url: "https://www.ocalagazette.com/feed/"
	});
	const q = `"${newsCity}" (crash OR wreck OR fire OR shooting OR arrest OR storm OR flood OR hurricane OR missing)`;
	feeds.push({
		source: "Local wire",
		url: `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`
	});
	const pages = await Promise.all(feeds.map(async (feed) => {
		try {
			const pulled = await pullText(feed.url);
			if (pulled.status < 200 || pulled.status >= 300) return [];
			return parseRss(pulled.text, feed.source, 8).map((item) => ({
				title: item.title,
				href: item.href,
				source: item.source,
				time: item.time
			}));
		} catch {
			return [];
		}
	}));
	for (const item of pages.flat()) {
		if (stories.length >= 6 || JUNK.test(item.title) || seen.has(item.title)) continue;
		seen.add(item.title);
		stories.push(item);
	}
	const data = {
		updated: (/* @__PURE__ */ new Date()).toISOString(),
		ok: sky.aircraft.length > 0 || Boolean(city),
		city,
		note: sky.aircraft.length ? "Weather is National Weather Service. Overhead is whoever is broadcasting within 40 nautical miles." : sky.note,
		alerts,
		forecast,
		overhead: sky.aircraft.slice(0, 12),
		overheadNote: sky.note,
		stories
	};
	placeCache.set(key, {
		at: Date.now(),
		data
	});
	return data;
}
var getOverhead_createServerFn_handler = createServerRpc({
	id: "1463c4618ab05a3eb38344104a49c3009942e84b69c66874d0a78f1911b96893",
	name: "getOverhead",
	filename: "src/lib/desk.functions.ts"
}, (opts) => getOverhead.__executeServer(opts));
var getOverhead = createServerFn({ method: "GET" }).validator((input) => placePoint(input)).handler(getOverhead_createServerFn_handler, async ({ data }) => loadSky(data.lat, data.lon));
var getPlace_createServerFn_handler = createServerRpc({
	id: "9760a459d6be96fcc445c301c8a8a09192922064e3e2d39c4786f0e4cd923249",
	name: "getPlace",
	filename: "src/lib/desk.functions.ts"
}, (opts) => getPlace.__executeServer(opts));
var getPlace = createServerFn({ method: "GET" }).validator((input) => placePoint(input)).handler(getPlace_createServerFn_handler, async ({ data }) => loadPlace(data.lat, data.lon));
var refreshPlace_createServerFn_handler = createServerRpc({
	id: "94c1b73d07e3d4bfc1689c85342e30657fcdbbfa773ea09f4fc8f7d1e0390da3",
	name: "refreshPlace",
	filename: "src/lib/desk.functions.ts"
}, (opts) => refreshPlace.__executeServer(opts));
var refreshPlace = createServerFn({ method: "POST" }).validator((input) => placePoint(input)).handler(refreshPlace_createServerFn_handler, async ({ data }) => {
	placeCache.delete(`${data.lat.toFixed(2)},${data.lon.toFixed(2)}`);
	skyCache.delete(`${data.lat.toFixed(2)},${data.lon.toFixed(2)}`);
	return loadPlace(data.lat, data.lon);
});
var searchPlaces_createServerFn_handler = createServerRpc({
	id: "4eaa5eed1b6933aa9ebf14849a97f3ade0ae92380602d6d8437b16c823b3c19a",
	name: "searchPlaces",
	filename: "src/lib/desk.functions.ts"
}, (opts) => searchPlaces.__executeServer(opts));
var searchPlaces = createServerFn({ method: "GET" }).validator((input) => {
	return { q: String(input?.q ?? "").replace(/[^\w\s,.'-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) };
}).handler(searchPlaces_createServerFn_handler, async ({ data }) => {
	if (data.q.length < 2) return [];
	try {
		const pulled = await pullText(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(data.q)}`);
		if (pulled.status < 200 || pulled.status >= 300) return [];
		return JSON.parse(pulled.text).map((row) => {
			const lat = Number(row.lat);
			const lon = Number(row.lon);
			return {
				label: (row.display_name ?? "").split(",").slice(0, 3).map((part) => part.trim()).filter(Boolean).join(", "),
				lat,
				lon
			};
		}).filter((row) => row.label && Number.isFinite(row.lat) && Number.isFinite(row.lon));
	} catch {
		return [];
	}
});
//#endregion
export { getDefcon_createServerFn_handler, getOverhead_createServerFn_handler, getPicture_createServerFn_handler, getPlace_createServerFn_handler, getWire_createServerFn_handler, refreshDefcon_createServerFn_handler, refreshPlace_createServerFn_handler, refreshWire_createServerFn_handler, searchPlaces_createServerFn_handler };
