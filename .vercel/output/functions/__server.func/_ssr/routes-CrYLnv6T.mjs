import { i as __toESM } from "../_runtime.mjs";
import { a as require_react, i as require_jsx_runtime, r as useQueryClient, t as useQuery } from "../_libs/react+tanstack__react-query.mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { i as overheadFacts, n as cardinal, o as roleRank, r as formatAlt, t as ROLES } from "./air-types-DRJHSGHK.mjs";
import { a as Plane, c as Gauge, i as Radio, l as Bookmark, n as Search, o as MapPin, r as RefreshCw, s as LayoutDashboard } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-CrYLnv6T.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var getPicture = createServerFn({ method: "GET" }).handler(createSsrRpc("61b4e7fb96a81c7152619f13973af3eb08ed833c0a5dfa40d141e9586017308e"));
var getWire = createServerFn({ method: "GET" }).handler(createSsrRpc("43a55824007a5e7d6b3e4d6cd831895f2dfd3e956f41dd0986753d5fe3ccc260"));
var refreshWire = createServerFn({ method: "POST" }).handler(createSsrRpc("ced91361bcda203a57474223a47d273bf491bd2b5e3ae07b17ec3c016f435028"));
var getDefcon = createServerFn({ method: "GET" }).handler(createSsrRpc("6234e8761aa88c96b2aa0fb31d76cda48f9f006ca11aa68ba181b0e6cc6333e1"));
var refreshDefcon = createServerFn({ method: "POST" }).handler(createSsrRpc("136f4a0cf31da97db265f010eb015a3d11acb5cc2bd5833d3846d9fd299b249f"));
var OCALA = {
	lat: 29.187,
	lon: -82.14
};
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
var getOverhead = createServerFn({ method: "GET" }).validator((input) => placePoint(input)).handler(createSsrRpc("1463c4618ab05a3eb38344104a49c3009942e84b69c66874d0a78f1911b96893"));
var getPlace = createServerFn({ method: "GET" }).validator((input) => placePoint(input)).handler(createSsrRpc("9760a459d6be96fcc445c301c8a8a09192922064e3e2d39c4786f0e4cd923249"));
var refreshPlace = createServerFn({ method: "POST" }).validator((input) => placePoint(input)).handler(createSsrRpc("94c1b73d07e3d4bfc1689c85342e30657fcdbbfa773ea09f4fc8f7d1e0390da3"));
var searchPlaces = createServerFn({ method: "GET" }).validator((input) => {
	return { q: String(input?.q ?? "").replace(/[^\w\s,.'-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) };
}).handler(createSsrRpc("4eaa5eed1b6933aa9ebf14849a97f3ade0ae92380602d6d8437b16c823b3c19a"));
var AMBER = "#e0a24a";
var SIGNAL = "#6fbfa4";
var MUTED = "#93a399";
function AirMap({ points, selected, onSelect, center, zoom = 9, className = "h-64" }) {
	const host = (0, import_react.useRef)(null);
	const mapRef = (0, import_react.useRef)(null);
	const layerRef = (0, import_react.useRef)(null);
	const fitted = (0, import_react.useRef)(false);
	const onSelectRef = (0, import_react.useRef)(onSelect);
	onSelectRef.current = onSelect;
	const pointsRef = (0, import_react.useRef)(points);
	pointsRef.current = points;
	const selectedRef = (0, import_react.useRef)(selected);
	selectedRef.current = selected;
	const centerRef = (0, import_react.useRef)(center);
	centerRef.current = center;
	(0, import_react.useEffect)(() => {
		let dead = false;
		const el = host.current;
		if (!el) return;
		(async () => {
			const L = (await import("../_libs/leaflet.mjs").then((n) => /* @__PURE__ */ __toESM(n.t()))).default;
			if (dead || !host.current) return;
			const start = centerRef.current ?? [28, -90];
			const map = L.map(host.current, {
				zoomControl: false,
				attributionControl: true,
				minZoom: 2,
				worldCopyJump: true
			}).setView(start, centerRef.current ? zoom : 3);
			L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png", {
				attribution: "&copy; OpenStreetMap &copy; CARTO",
				subdomains: "abcd",
				maxZoom: 19
			}).addTo(map);
			layerRef.current = L.layerGroup().addTo(map);
			mapRef.current = map;
			const fix = () => map.invalidateSize();
			requestAnimationFrame(fix);
			window.setTimeout(fix, 250);
			paint(L);
		})();
		const watch = new ResizeObserver(() => mapRef.current?.invalidateSize());
		watch.observe(el);
		return () => {
			dead = true;
			watch.disconnect();
			mapRef.current?.remove();
			mapRef.current = null;
			layerRef.current = null;
			fitted.current = false;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (!mapRef.current || !center) return;
		mapRef.current.setView(center, zoom, { animate: false });
		mapRef.current.invalidateSize();
	}, [
		center?.[0],
		center?.[1],
		zoom
	]);
	(0, import_react.useEffect)(() => {
		import("../_libs/leaflet.mjs").then((n) => /* @__PURE__ */ __toESM(n.t())).then((mod) => {
			if (!mapRef.current || !layerRef.current) return;
			paint(mod.default);
		});
	});
	function paint(L) {
		const layer = layerRef.current;
		const map = mapRef.current;
		if (!layer || !map) return;
		layer.clearLayers();
		const here = centerRef.current;
		if (here) L.circleMarker(here, {
			radius: 7,
			color: AMBER,
			weight: 2,
			fillColor: AMBER,
			fillOpacity: .2
		}).bindTooltip("Watch point", {
			direction: "top",
			opacity: .95
		}).addTo(layer);
		for (const point of pointsRef.current) {
			const active = point.id === selectedRef.current;
			const marker = L.circleMarker([point.lat, point.lon], {
				radius: active ? 8 : point.hot ? 5 : 4,
				color: active || point.hot ? AMBER : MUTED,
				weight: active ? 2 : 1,
				fillColor: point.hot ? SIGNAL : MUTED,
				fillOpacity: .9
			});
			marker.on("click", () => onSelectRef.current(point.id));
			marker.bindTooltip(point.label, {
				direction: "top",
				opacity: .95
			});
			marker.addTo(layer);
		}
		if (!here && !fitted.current && pointsRef.current.length > 0) {
			const bounds = L.latLngBounds(pointsRef.current.map((point) => [point.lat, point.lon]));
			map.fitBounds(bounds.pad(.25), {
				maxZoom: 5,
				animate: false
			});
			fitted.current = true;
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: host,
		className: `lantern-map w-full ${className}`
	});
}
var SCALE = [
	{
		n: 5,
		name: "FADE OUT",
		meaning: "Normal peacetime readiness. Routine training."
	},
	{
		n: 4,
		name: "DOUBLE TAKE",
		meaning: "Above normal readiness. Intelligence gathering picks up."
	},
	{
		n: 3,
		name: "ROUND HOUSE",
		meaning: "Increased force readiness. Air Force ready to move in 15 minutes."
	},
	{
		n: 2,
		name: "FAST PACE",
		meaning: "High alert, one step below maximum. Forces ready within hours."
	},
	{
		n: 1,
		name: "COCKED PISTOL",
		meaning: "Maximum readiness. Official descriptions tie it to imminent nuclear conflict."
	}
];
function LevelPanel({ brief, loading, error, onRefresh }) {
	const level = brief?.level ?? null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "flex flex-col gap-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "rounded-lg border border-border bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-xs tracking-widest text-primary",
								children: "DEFCON LEVEL"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 font-mono text-3xl text-fg",
								children: loading && level == null ? "…" : level ?? "—"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: brief?.codename || "OSINT estimate"
							})
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: onRefresh,
							className: "inline-flex h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
								className: "size-4",
								"aria-hidden": true
							}), "Refresh"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-3 text-sm leading-relaxed text-muted",
						children: [brief?.note ?? "Reading the public Defcon Level pages.", brief?.asOf ? ` Updated ${brief.asOf}.` : ""]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
						className: "mt-3 grid grid-cols-3 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mini, {
								label: "24h alerts",
								value: brief?.alerts24h != null ? String(brief.alerts24h) : "—"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mini, {
								label: "In queue",
								value: brief?.queue != null ? String(brief.queue) : "—"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mini, {
								label: "Nuclear risk",
								value: brief?.nuclear != null ? String(brief.nuclear) : "—"
							})
						]
					}),
					error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-muted",
						children: "The level page did not load. Refresh to try again."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-5 gap-2",
				children: SCALE.map((step) => {
					const current = step.n === level;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-lg px-1 py-2 text-center ${current ? "bg-primary text-bg" : "bg-surface text-fg"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-lg",
							children: step.n
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `font-mono text-xs ${current ? "text-bg" : "text-muted"}`,
							children: current ? "NOW" : ""
						})]
					}, step.n);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "flex flex-col gap-2",
				children: SCALE.map((step) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "rounded-lg border border-border px-3 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-mono text-sm",
						children: [
							step.n,
							" · ",
							step.name
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm leading-relaxed text-muted",
						children: step.meaning
					})]
				}, step.name))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Command readiness"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted",
					children: "Their own estimates for 14 commands, separate from the single global number. Not a confirmed government posture."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "mt-2 flex flex-col gap-2",
					children: [(brief?.commands ?? []).map((command) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
						href: command.href,
						target: "_blank",
						rel: "noreferrer",
						className: "flex min-h-11 items-center justify-between gap-3 rounded-lg bg-surface px-3 py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-sm",
							children: command.code
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 block text-sm text-muted",
							children: command.name
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-right",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block font-mono text-lg text-primary",
								children: command.level
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-xs text-muted",
								children: command.posture
							})]
						})]
					}) }, command.code)), !loading && (brief?.commands.length ?? 0) === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "text-sm text-muted",
						children: "Command postures did not parse. Open the source page from the list below."
					})]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Sources and feeds"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-2 flex flex-col gap-2",
					children: (brief?.sources ?? []).map((source) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-lg border border-border px-3 py-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold",
								children: source.name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm leading-relaxed text-muted",
								children: source.detail
							}),
							source.href && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: source.href,
								target: "_blank",
								rel: "noreferrer",
								className: "mt-2 inline-flex h-11 items-center text-sm text-primary",
								children: "Open feed"
							})
						]
					}, source.name))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					href: "https://www.defconlevel.com/current-level",
					target: "_blank",
					rel: "noreferrer",
					className: "mt-3 inline-flex h-11 items-center text-sm text-primary",
					children: "Current level on defconlevel.com"
				})
			] })
		]
	});
}
function Mini({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-lg bg-surface-2 px-2 py-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
			className: "font-mono text-xs text-muted",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
			className: "font-mono text-lg",
			children: value
		})]
	});
}
var QUICK = [{
	label: "Ocala, FL",
	lat: 29.187,
	lon: -82.14
}, {
	label: "Summerfield, FL",
	lat: 29.008,
	lon: -82.037
}];
function PlacePanel({ label, brief, loading, error, onPick, onRefresh, live, liveNote, liveUpdated, now }) {
	const [query, setQuery] = (0, import_react.useState)("");
	const [hits, setHits] = (0, import_react.useState)([]);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [gpsNote, setGpsNote] = (0, import_react.useState)("");
	async function find() {
		const q = query.trim();
		if (q.length < 2) return;
		setBusy(true);
		try {
			setHits(await searchPlaces({ data: { q } }));
		} catch {
			setHits([]);
		} finally {
			setBusy(false);
		}
	}
	function usePhone() {
		if (!navigator.geolocation) {
			setGpsNote("This browser has no location.");
			return;
		}
		setGpsNote("Asking the phone…");
		navigator.geolocation.getCurrentPosition((pos) => {
			setGpsNote("");
			onPick({
				label: "This phone",
				lat: pos.coords.latitude,
				lon: pos.coords.longitude
			});
		}, () => setGpsNote("Location was blocked. Search for a place instead."), {
			enableHighAccuracy: false,
			timeout: 8e3,
			maximumAge: 6e4
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "flex flex-col gap-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "rounded-lg border border-border bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-xs tracking-widest text-primary",
							children: "LOCAL WATCH"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-lg font-semibold",
							children: brief?.city || label
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: onRefresh,
							className: "inline-flex h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
								className: "size-4",
								"aria-hidden": true
							}), "Refresh"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm leading-relaxed text-muted",
						children: brief?.note ?? "Reading weather, overhead traffic, and local headlines."
					}),
					error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "The watch did not load. Refresh to try again."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex gap-2",
				children: [QUICK.map((hit) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => onPick(hit),
					className: "h-11 rounded-lg border border-border px-3 text-sm",
					children: hit.label.split(",")[0]
				}, hit.label)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: usePhone,
					className: "h-11 rounded-lg bg-primary px-3 text-sm font-semibold text-bg",
					children: "This phone"
				})]
			}),
			gpsNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: gpsNote
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "flex gap-2",
				onSubmit: (event) => {
					event.preventDefault();
					find();
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: query,
					onChange: (event) => setQuery(event.target.value),
					placeholder: "City or address",
					className: "h-11 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-sm outline-none"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "submit",
					className: "h-11 rounded-lg border border-border px-3 text-sm",
					children: busy ? "…" : "Find"
				})]
			}),
			hits.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "flex flex-col gap-2",
				children: hits.map((hit) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => {
						setHits([]);
						onPick(hit);
					},
					className: "min-h-11 w-full rounded-lg bg-surface px-3 py-3 text-left text-sm",
					children: hit.label
				}) }, `${hit.lat},${hit.lon}`))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Weather"
				}),
				loading && !brief && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "Reading the forecast…"
				}),
				!loading && (brief?.alerts.length ?? 0) === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "No active National Weather Service alerts for this point."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "mt-2 flex flex-col gap-2",
					children: [(brief?.alerts ?? []).map((alert) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-lg border border-border px-3 py-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-xs text-primary",
								children: alert.severity || "Alert"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm font-semibold",
								children: alert.event
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm leading-relaxed text-muted",
								children: alert.headline
							})
						]
					}, alert.id)), (brief?.forecast ?? []).map((period) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-baseline justify-between gap-3 rounded-lg bg-surface px-3 py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-sm font-semibold",
							children: period.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "mt-1 block text-sm text-muted",
							children: [period.short, period.wind ? ` · ${period.wind}` : ""]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-lg text-primary",
							children: period.temp
						})]
					}, period.name))]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-2 flex items-baseline justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Overhead"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-mono text-xs text-muted",
					children: liveNote || brief?.overheadNote || ""
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "flex flex-col gap-2",
				children: [(live ?? brief?.overhead ?? []).map((craft) => {
					const age = liveUpdated ? Math.max(0, Math.round((now - Date.parse(liveUpdated)) / 1e3)) : 0;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-lg bg-surface px-3 py-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex items-baseline justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-sm",
									children: craft.callsign
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-sm text-primary",
									children: [
										craft.bearing != null ? `${cardinal(craft.bearing)} ` : "",
										craft.distNm,
										" nm"
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "mt-1 block text-sm text-muted",
								children: [craft.type || "type unknown", craft.emergency ? " · squawk alert" : ""]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-1 block text-sm text-muted",
								children: overheadFacts(craft, craft.seen + age)
							})
						]
					}, craft.hex || craft.callsign);
				}), !loading && (live ?? brief?.overhead ?? []).length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "text-sm text-muted",
					children: "Nothing broadcasting inside 40 nm right now."
				})]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-base font-semibold",
				children: "Local headlines"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "mt-2 flex flex-col gap-2",
				children: [(brief?.stories ?? []).map((story) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					href: story.href,
					target: "_blank",
					rel: "noreferrer",
					className: "block rounded-lg border border-border px-3 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-xs text-muted",
						children: story.source
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm leading-snug",
						children: story.title
					})]
				}) }, story.href)), !loading && (brief?.stories.length ?? 0) === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "text-sm text-muted",
					children: "No local headlines came back for this point."
				})]
			})] })
		]
	});
}
var PLACE_KEY = "lantern-place";
var DEFAULT_PLACE = {
	label: "Here",
	lat: 29.027,
	lon: -81.993
};
function readPlace() {
	if (typeof window === "undefined") return DEFAULT_PLACE;
	try {
		const raw = localStorage.getItem(PLACE_KEY);
		const parsed = raw ? JSON.parse(raw) : null;
		if (parsed && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lon) && parsed.label) return parsed;
	} catch {}
	return DEFAULT_PLACE;
}
var PIN_KEY = "lantern-pins";
function readPins() {
	if (typeof window === "undefined") return [];
	try {
		const raw = localStorage.getItem(PIN_KEY);
		const parsed = raw ? JSON.parse(raw) : [];
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}
function ageLabel(iso) {
	const then = Date.parse(iso);
	if (!Number.isFinite(then)) return "";
	const mins = Math.max(0, Math.round((Date.now() - then) / 6e4));
	if (mins < 1) return "just now";
	if (mins < 60) return `${mins}m ago`;
	return `${Math.round(mins / 60)}h ago`;
}
function DeskApp() {
	const [tab, setTab] = (0, import_react.useState)("desk");
	const [query, setQuery] = (0, import_react.useState)("");
	const [role, setRole] = (0, import_react.useState)("All");
	const [airOnly, setAirOnly] = (0, import_react.useState)(true);
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [shown, setShown] = (0, import_react.useState)(40);
	const [pins, setPins] = (0, import_react.useState)([]);
	const [place, setPlace] = (0, import_react.useState)(DEFAULT_PLACE);
	const [zulu, setZulu] = (0, import_react.useState)("");
	const [now, setNow] = (0, import_react.useState)(() => Date.now());
	const client = useQueryClient();
	(0, import_react.useEffect)(() => {
		setPins(readPins());
		setPlace(readPlace());
		const tick = () => {
			const stamp = /* @__PURE__ */ new Date();
			setZulu(stamp.toISOString().slice(11, 19) + "Z");
			setNow(stamp.getTime());
		};
		tick();
		const id = window.setInterval(tick, 1e3);
		return () => window.clearInterval(id);
	}, []);
	const picture = useQuery({
		queryKey: ["picture"],
		queryFn: () => getPicture(),
		refetchInterval: 2e4
	});
	const wire = useQuery({
		queryKey: ["wire"],
		queryFn: () => getWire(),
		refetchInterval: 6e5
	});
	const defcon = useQuery({
		queryKey: ["defcon"],
		queryFn: () => getDefcon(),
		refetchInterval: 6e5
	});
	const local = useQuery({
		queryKey: [
			"place",
			place.lat,
			place.lon
		],
		queryFn: () => getPlace({ data: {
			lat: place.lat,
			lon: place.lon
		} }),
		refetchInterval: 45e3
	});
	const sky = useQuery({
		queryKey: [
			"sky",
			place.lat,
			place.lon
		],
		queryFn: () => getOverhead({ data: {
			lat: place.lat,
			lon: place.lon
		} }),
		refetchInterval: 8e3
	});
	(0, import_react.useEffect)(() => {
		if ((place.label === "Here" || place.label === "This phone") && local.data?.city) {
			const named = {
				...place,
				label: local.data.city
			};
			setPlace(named);
			localStorage.setItem(PLACE_KEY, JSON.stringify(named));
		}
	}, [local.data?.city, place]);
	const aircraft = picture.data?.aircraft ?? [];
	const filtered = (0, import_react.useMemo)(() => {
		const needle = query.trim().toLowerCase();
		return aircraft.filter((track) => airOnly ? !track.ground : true).filter((track) => role === "All" ? true : track.role === role).filter((track) => {
			if (!needle) return true;
			return track.callsign.toLowerCase().includes(needle) || track.hex.includes(needle) || track.reg.toLowerCase().includes(needle) || track.type.toLowerCase().includes(needle) || track.desc.toLowerCase().includes(needle);
		}).sort((a, b) => {
			if (a.emergency !== b.emergency) return a.emergency ? -1 : 1;
			const rank = roleRank(a.role) - roleRank(b.role);
			if (rank !== 0) return rank;
			return (b.altFt ?? 0) - (a.altFt ?? 0);
		});
	}, [
		aircraft,
		airOnly,
		role,
		query
	]);
	const selectedTrack = aircraft.find((track) => track.hex === selected) ?? null;
	const airborne = aircraft.filter((track) => !track.ground);
	const tankers = airborne.filter((track) => track.role === "Tanker").length;
	const isr = airborne.filter((track) => track.role === "ISR").length;
	const priority = airborne.filter((track) => roleRank(track.role) <= 3).slice(0, 6);
	function togglePin(track) {
		setPins((current) => {
			const next = current.some((pin) => pin.hex === track.hex) ? current.filter((pin) => pin.hex !== track.hex) : [{
				hex: track.hex,
				callsign: track.callsign,
				type: track.type,
				role: track.role,
				savedAt: (/* @__PURE__ */ new Date()).toISOString()
			}, ...current].slice(0, 40);
			localStorage.setItem(PIN_KEY, JSON.stringify(next));
			return next;
		});
	}
	async function reloadWire() {
		const next = await refreshWire();
		client.setQueryData(["wire"], next);
	}
	async function reloadDefcon() {
		const next = await refreshDefcon();
		client.setQueryData(["defcon"], next);
	}
	function choosePlace(next) {
		const picked = next.label === "This phone" && local.data?.city ? {
			...next,
			label: local.data.city
		} : next;
		setPlace(picked);
		localStorage.setItem(PLACE_KEY, JSON.stringify(picked));
		setTab("local");
	}
	async function reloadPlace() {
		const next = await refreshPlace({ data: {
			lat: place.lat,
			lon: place.lon
		} });
		client.setQueryData([
			"place",
			place.lat,
			place.lon
		], next);
		if (place.label === "This phone" && next.city) {
			const named = {
				...place,
				label: next.city
			};
			setPlace(named);
			localStorage.setItem(PLACE_KEY, JSON.stringify(named));
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto flex min-h-screen max-w-lg flex-col bg-bg text-fg md:max-w-5xl",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "sticky top-0 z-20 border-b border-border bg-bg/95 px-4 py-3 backdrop-blur",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-xs tracking-widest text-primary",
						children: "LANTERN"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-lg font-semibold leading-tight",
						children: "Air picture and local watch"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-sm text-muted",
						children: zulu || "—"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted",
					children: "adsb.lol + adsb.fi · only aircraft that are broadcasting"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 px-4 pb-28 pt-4",
				children: [
					tab === "desk" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DeskHome, {
						airborne: airborne.length,
						tankers,
						isr,
						priority,
						pictureError: picture.isError,
						pictureLoading: picture.isPending,
						sources: picture.data?.sources,
						updated: picture.data?.updated,
						wireItems: wire.data?.items.slice(0, 4) ?? [],
						nemicoNote: wire.data?.nemico.note,
						onOpenAir: () => setTab("air"),
						onOpenWire: () => setTab("wire"),
						onOpenLevel: () => setTab("level"),
						onOpenLocal: () => setTab("local"),
						placeLabel: local.data?.city || place.label,
						placeAlerts: local.data?.alerts.length ?? null,
						placeOverhead: sky.data?.aircraft.length ?? local.data?.overhead.length ?? null,
						sky: sky.data?.aircraft ?? [],
						skyNote: sky.data?.note ?? "",
						skyUpdated: sky.data?.updated ?? "",
						skyLoading: sky.isPending,
						now,
						place,
						defconLevel: defcon.data?.level ?? null,
						defconName: defcon.data?.codename ?? "",
						onSelect: (hex) => {
							setSelected(hex);
							setTab("air");
						}
					}),
					tab === "level" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LevelPanel, {
						brief: defcon.data,
						loading: defcon.isPending,
						error: defcon.isError,
						onRefresh: () => void reloadDefcon()
					}),
					tab === "local" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlacePanel, {
						label: place.label,
						brief: local.data,
						loading: local.isPending,
						error: local.isError,
						onPick: choosePlace,
						onRefresh: () => void reloadPlace(),
						live: sky.data?.aircraft,
						liveNote: sky.data?.note,
						liveUpdated: sky.data?.updated,
						now
					}),
					tab === "air" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "flex flex-col gap-3 md:grid md:grid-cols-2 md:items-start",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-72 overflow-hidden rounded-lg border border-border md:sticky md:top-24 md:h-[32rem]",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AirMap, {
								className: "h-full",
								points: filtered.map((track) => ({
									id: track.hex,
									lat: track.lat,
									lon: track.lon,
									label: `${track.callsign} · ${track.type}`,
									hot: roleRank(track.role) <= 3 || track.emergency
								})),
								selected,
								onSelect: setSelected
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-2 rounded-lg border border-border bg-surface px-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
										className: "size-4 text-muted",
										"aria-hidden": true
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: query,
										onChange: (event) => {
											setQuery(event.target.value);
											setShown(40);
										},
										placeholder: "Callsign, hex, tail, type",
										className: "h-11 w-full bg-transparent text-sm text-fg outline-none placeholder:text-muted"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex gap-2 overflow-x-auto pb-1",
									children: ROLES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setRole(item);
											setShown(40);
										},
										className: `h-11 shrink-0 rounded-lg px-3 text-sm ${role === item ? "bg-primary text-bg" : "bg-surface text-fg"}`,
										children: item
									}, item))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setAirOnly((value) => !value),
									className: "h-11 rounded-lg border border-border bg-surface px-3 text-left text-sm",
									children: [
										airOnly ? "Airborne only" : "Including aircraft on the ground",
										" · ",
										filtered.length,
										" shown"
									]
								}),
								picture.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rounded-lg border border-border bg-surface px-3 py-3 text-sm text-muted",
									children: "The air picture did not load. It will retry on its own."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "flex flex-col gap-2",
									children: filtered.slice(0, shown).map((track) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrackRow, {
										track,
										active: track.hex === selected,
										pinned: pins.some((pin) => pin.hex === track.hex),
										onOpen: () => setSelected(track.hex === selected ? null : track.hex),
										onPin: () => togglePin(track)
									}) }, track.hex))
								}),
								shown < filtered.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "h-11 rounded-lg bg-surface text-sm",
									onClick: () => setShown((count) => count + 40),
									children: "Show more"
								}),
								filtered.length === 0 && !picture.isPending && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: "Nothing in this filter is broadcasting right now."
								})
							]
						})]
					}),
					tab === "wire" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "flex flex-col gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "rounded-lg border border-border bg-surface p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-xs tracking-widest text-primary",
											children: "NEMICO.CO"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `font-mono text-xs ${wire.data?.nemico.ok ? "text-accent" : "text-muted"}`,
											children: wire.data ? wire.data.nemico.ok ? "LIVE" : "QUIET" : "…"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-sm leading-relaxed text-muted",
										children: wire.data?.nemico.note ?? "Checking the public Nemico page."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-3 flex gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
											href: "https://nemico.co/",
											target: "_blank",
											rel: "noreferrer",
											className: "inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-bg",
											children: "Open nemico.co"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => void reloadWire(),
											className: "inline-flex h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
												className: "size-4",
												"aria-hidden": true
											}), "Refresh"]
										})]
									})
								]
							}),
							(wire.data?.items ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: item.href,
								target: "_blank",
								rel: "noreferrer",
								className: "block rounded-lg border border-border bg-surface p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-mono text-xs text-muted",
										children: [
											item.lane === "defcon" ? "DEFCON" : item.lane === "nemico" ? "NEMICO" : "OPEN WIRE",
											" · ",
											item.source,
											item.time ? ` · ${ageLabel(item.time) || item.time}` : ""
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-base font-semibold leading-snug",
										children: item.title
									}),
									item.summary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-sm leading-relaxed text-muted",
										children: item.summary
									})
								]
							}, item.id)),
							wire.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "The wire did not load. Refresh to try again."
							}),
							wire.isPending && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "Pulling headlines…"
							})
						]
					}),
					tab === "pins" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "flex flex-col gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "Saved on this phone. Pins stay even after a track goes dark."
							}),
							pins.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "No pins yet. Open Air and bookmark a hex."
							}),
							pins.map((pin) => {
								const live = aircraft.find((track) => track.hex === pin.hex);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										if (!live) return;
										setSelected(pin.hex);
										setTab("air");
									},
									className: "rounded-lg border border-border bg-surface p-4 text-left",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-baseline justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-base",
											children: pin.callsign
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-xs text-muted",
											children: pin.hex.toUpperCase()
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-sm text-muted",
										children: [
											pin.type,
											" · ",
											pin.role,
											live ? ` · ${formatAlt(live)} · ${live.theater}` : " · not broadcasting"
										]
									})]
								}, pin.hex);
							})
						]
					})
				]
			}),
			selectedTrack && tab === "air" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-x-0 bottom-16 z-30 mx-auto w-full max-w-lg px-4 md:max-w-5xl",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg border border-border bg-surface-2 p-4 shadow-lg",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-lg",
								children: selectedTrack.callsign
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm text-muted",
								children: [
									selectedTrack.desc || selectedTrack.type,
									" · ",
									selectedTrack.role
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "h-11 px-2 text-sm text-muted",
								onClick: () => setSelected(null),
								children: "Close"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "mt-3 grid grid-cols-2 gap-2 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, {
									label: "Alt",
									value: formatAlt(selectedTrack)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, {
									label: "Speed",
									value: `${selectedTrack.gs} kt`
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, {
									label: "Hex",
									value: selectedTrack.hex.toUpperCase()
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, {
									label: "Tail",
									value: selectedTrack.reg || "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, {
									label: "Squawk",
									value: selectedTrack.squawk || "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, {
									label: "Source",
									value: selectedTrack.source
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, {
									label: "Theater",
									value: selectedTrack.theater
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, {
									label: "Seen",
									value: `${selectedTrack.seen}s`
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => togglePin(selectedTrack),
							className: "mt-3 h-11 w-full rounded-lg bg-primary text-sm font-semibold text-bg",
							children: pins.some((pin) => pin.hex === selectedTrack.hex) ? "Remove pin" : "Pin this hex"
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto grid max-w-lg grid-cols-6 md:max-w-5xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
							label: "Desk",
							active: tab === "desk",
							onClick: () => setTab("desk"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutDashboard, {
								className: "size-4",
								"aria-hidden": true
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
							label: "Local",
							active: tab === "local",
							onClick: () => setTab("local"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
								className: "size-4",
								"aria-hidden": true
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
							label: "Level",
							active: tab === "level",
							onClick: () => setTab("level"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gauge, {
								className: "size-4",
								"aria-hidden": true
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
							label: "Air",
							active: tab === "air",
							onClick: () => setTab("air"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, {
								className: "size-4",
								"aria-hidden": true
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
							label: "Wire",
							active: tab === "wire",
							onClick: () => setTab("wire"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, {
								className: "size-4",
								"aria-hidden": true
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
							label: "Pins",
							active: tab === "pins",
							onClick: () => setTab("pins"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, {
								className: "size-4",
								"aria-hidden": true
							})
						})
					]
				})
			})
		]
	});
}
function Fact({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
		className: "font-mono text-xs text-muted",
		children: label
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
		className: "font-mono text-sm",
		children: value
	})] });
}
function NavButton({ label, active, onClick, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick,
		className: `flex h-16 flex-col items-center justify-center gap-1 text-xs ${active ? "text-primary" : "text-muted"}`,
		children: [children, label]
	});
}
function TrackRow({ track, active, pinned, onOpen, onPin }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `flex items-stretch rounded-lg border ${active ? "border-primary" : "border-border"} bg-surface`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: onOpen,
			className: "min-h-11 flex-1 px-3 py-3 text-left",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-baseline justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-mono text-base",
					children: track.callsign
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-mono text-sm text-primary",
					children: formatAlt(track)
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-muted",
				children: [
					track.type,
					" · ",
					track.role,
					" · ",
					track.theater,
					track.source === "mlat" ? " · MLAT" : "",
					track.emergency ? " · squawk alert" : ""
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			"aria-label": pinned ? "Remove pin" : "Pin aircraft",
			onClick: onPin,
			className: `w-12 ${pinned ? "text-primary" : "text-muted"}`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, {
				className: "mx-auto size-4",
				"aria-hidden": true
			})
		})]
	});
}
function OverheadBoard({ place, craft, note, updated, loading, now }) {
	const [picked, setPicked] = (0, import_react.useState)(null);
	const age = updated ? Math.max(0, Math.round((now - Date.parse(updated)) / 1e3)) : 0;
	const points = craft.map((item) => ({
		id: item.hex,
		lat: item.lat,
		lon: item.lon,
		label: `${item.callsign} · ${item.type || "unknown"}`,
		hot: !item.ground || item.emergency
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "flex flex-col gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-baseline justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Overhead"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-mono text-xs text-primary",
					children: loading && !updated ? "linking" : `live ${age}s`
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm text-muted",
				children: [
					place.label,
					" · ",
					note || "Reading aircraft that are broadcasting."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "h-72 overflow-hidden rounded-lg border border-border",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AirMap, {
					className: "h-full",
					points,
					selected: picked,
					onSelect: setPicked,
					center: [place.lat, place.lon],
					zoom: 9
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "flex flex-col gap-2",
				children: [craft.slice(0, 8).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setPicked(item.hex),
					className: `w-full rounded-lg border px-3 py-3 text-left ${picked === item.hex ? "border-primary" : "border-border"} bg-surface`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-baseline justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-sm",
								children: item.callsign
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-sm text-primary",
								children: [
									item.bearing != null ? `${cardinal(item.bearing)} ` : "",
									item.distNm,
									" nm"
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "mt-1 block text-sm text-muted",
							children: [item.type || "type unknown", item.emergency ? " · squawk alert" : ""]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 block text-sm text-muted",
							children: overheadFacts(item, item.seen + age)
						})
					]
				}) }, item.hex || item.callsign)), !loading && craft.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "text-sm text-muted",
					children: "Nothing is broadcasting inside 40 nm."
				})]
			})
		]
	});
}
function DeskHome({ airborne, tankers, isr, priority, pictureError, pictureLoading, sources, updated, wireItems, nemicoNote, onOpenAir, onOpenWire, onOpenLevel, onOpenLocal, placeLabel, placeAlerts, placeOverhead, sky, skyNote, skyUpdated, skyLoading, now, place, defconLevel, defconName, onSelect }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OverheadBoard, {
				place,
				craft: sky,
				note: skyNote,
				updated: skyUpdated,
				loading: skyLoading,
				now
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: onOpenLevel,
				className: "rounded-lg bg-surface px-3 py-3 text-left",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-xs text-muted",
						children: "DEFCON LEVEL · OSINT ESTIMATE"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1 font-mono text-2xl",
						children: [defconLevel ?? "—", defconName ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-2 text-base text-primary",
							children: defconName
						}) : null]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: "Not an official U.S. posture. Tap for commands, sources, and feeds."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: onOpenLocal,
				className: "rounded-lg bg-surface px-3 py-3 text-left",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-xs text-muted",
						children: "LOCAL WATCH"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-base font-semibold",
						children: placeLabel
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: placeAlerts == null ? "Reading the point…" : `${placeAlerts} weather alerts · ${placeOverhead ?? 0} overhead`
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-3 gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Airborne",
						value: pictureLoading ? "…" : String(airborne)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Tankers",
						value: pictureLoading ? "…" : String(tankers)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "ISR",
						value: pictureLoading ? "…" : String(isr)
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "font-mono text-xs text-muted",
				children: [
					"adsb.lol ",
					sources?.lol.ok ? sources.lol.detail : sources?.lol.detail || "…",
					" · adsb.fi",
					" ",
					sources?.fi.ok ? sources.fi.detail : sources?.fi.detail || "…",
					updated ? ` · ${ageLabel(updated)}` : ""
				]
			}),
			pictureError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: "Live air is unavailable. The desk will keep trying."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-2 flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Priority tracks"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onOpenAir,
					className: "h-11 text-sm text-primary",
					children: "Full picture"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "flex flex-col gap-2",
				children: [priority.map((track) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onSelect(track.hex),
					className: "flex min-h-11 w-full items-center justify-between rounded-lg bg-surface px-3 py-3 text-left",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono",
						children: track.callsign
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "mt-1 block text-sm text-muted",
						children: [
							track.role,
							" · ",
							track.type,
							" · ",
							track.theater
						]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono text-sm text-primary",
						children: formatAlt(track)
					})]
				}) }, track.hex)), priority.length === 0 && !pictureLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "text-sm text-muted",
					children: "No command, bomber, ISR, or tanker tracks are up right now."
				})]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-2 flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-semibold",
						children: "Wire"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onOpenWire,
						className: "h-11 text-sm text-primary",
						children: "All headlines"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-2 text-sm text-muted",
					children: nemicoNote
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "flex flex-col gap-2",
					children: wireItems.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-lg border border-border px-3 py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-xs text-muted",
							children: item.source
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm leading-snug",
							children: item.title
						})]
					}, item.id))
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-lg border border-border p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "What this picture misses"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "mt-2 flex flex-col gap-2 text-sm leading-relaxed text-muted",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Crews turn ADS-B off for sensitive flights. Fighters and strike packages are usually dark." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "You only see tracks a volunteer receiver heard. Oceans and remote areas drop out." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "MLAT needs several stations. A missing dot is not proof the aircraft is absent." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "This is not an official or complete operational picture." })
					]
				})]
			})
		]
	});
}
function Stat({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-lg bg-surface px-3 py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "font-mono text-xs text-muted",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 font-mono text-2xl text-fg",
			children: value
		})]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DeskApp, {});
}
//#endregion
export { Home as component };
