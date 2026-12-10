//#region node_modules/.nitro/vite/services/ssr/assets/air-types-DRJHSGHK.js
var EXACT = {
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
	RQ4: "ISR",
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
	GLEX: "VIP"
};
var PREFIX = [
	["R135", "ISR"],
	["RC13", "ISR"],
	["RQ4", "ISR"],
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
	["P8", "ISR"]
];
var RANK = [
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
	"Other"
];
function roleOf(type, desc) {
	const code = (type || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
	if (EXACT[code]) return EXACT[code];
	const text = `${code} ${desc}`.toUpperCase();
	if (text.includes("STRATOFORTRESS") || text.includes("LANCER") || text.includes("SPIRIT")) return "Bomber";
	if (text.includes("TANKER") || text.includes("STRATOTANKER") || text.includes("EXTENDER") || text.includes("PEGASUS")) return "Tanker";
	if (text.includes("RIVET") || text.includes("POSEIDON") || text.includes("ORION") || text.includes("GLOBAL HAWK")) return "ISR";
	if (text.includes("SENTRY") || text.includes("WEDGETAIL") || text.includes("HAWKEYE")) return "AEW";
	if (text.includes("BLACK HAWK") || text.includes("CHINOOK") || text.includes("APACHE") || text.includes("OSPREY") || text.includes("SEA KING")) return "Rotary";
	if (text.includes("GLOBEMASTER") || text.includes("HERCULES") || text.includes("GALAXY")) return "Transport";
	if (text.includes("FIGHTING FALCON") || text.includes("STRIKE EAGLE") || text.includes("HORNET") || text.includes("LIGHTNING") || text.includes("RAPTOR") || text.includes("TYPHOON")) return "Fighter";
	if (text.includes("THUNDERBOLT") || text.includes("SPECTRE") || text.includes("SPOOKY")) return "Attack";
	for (const [prefix, role] of PREFIX) if (code.startsWith(prefix)) return role;
	return "Other";
}
function roleRank(role) {
	const i = RANK.indexOf(role);
	return i === -1 ? RANK.length : i;
}
function theaterOf(lat, lon) {
	if (lat >= 51 && lon <= -130) return "Alaska";
	if (lat >= 24 && lat <= 50 && lon >= -130 && lon <= -66) return "CONUS";
	if (lat >= 35 && lat <= 72 && lon >= -12 && lon <= 40) return "Europe";
	if (lat >= 12 && lat <= 42 && lon >= 25 && lon <= 63) return "Mideast";
	if (lat >= -10 && lat <= 50 && lon >= 95 && lon <= 180) return "Pacific";
	return "Other";
}
function cardinal(deg) {
	return [
		"N",
		"NE",
		"E",
		"SE",
		"S",
		"SW",
		"W",
		"NW"
	][Math.round((deg % 360 + 360) % 360 / 45) % 8];
}
function overheadFacts(craft, heardS) {
	return [
		craft.ground ? "ground" : craft.altFt != null ? `${Math.round(craft.altFt).toLocaleString("en-US")} ft` : null,
		`${Math.round(craft.gs)} kt`,
		craft.track != null ? `hdg ${String(Math.round(craft.track)).padStart(3, "0")}` : null,
		craft.squawk ? `sq ${craft.squawk}` : null,
		craft.climb != null && Math.abs(craft.climb) >= 100 ? `${craft.climb > 0 ? "+" : ""}${Math.round(craft.climb)} fpm` : null,
		craft.reg && craft.reg !== craft.callsign ? craft.reg : null,
		`heard ${heardS}s`
	].filter(Boolean).join(" · ");
}
function formatAlt(track) {
	if (track.ground || track.altFt == null) return "GND";
	if (track.altFt >= 18e3) return `FL${String(Math.round(track.altFt / 100)).padStart(3, "0")}`;
	return `${Math.round(track.altFt).toLocaleString("en-US")} ft`;
}
var ROLES = ["All", ...RANK];
//#endregion
export { roleOf as a, overheadFacts as i, cardinal as n, roleRank as o, formatAlt as r, theaterOf as s, ROLES as t };
