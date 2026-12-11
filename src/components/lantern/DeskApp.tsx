import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Gauge, LayoutDashboard, MapPin, Plane, Radio, RefreshCw, Search } from "lucide-react";
import { cardinal, formatAlt, formatMiles, formatSpeed, overheadFacts, roleRank, ROLES, type Overhead, type PlaceHit, type Role, type Track } from "@/lib/air-types";
import { getDefcon, getOverhead, getPicture, getPlace, getWire, refreshDefcon, refreshPlace, refreshWire } from "@/lib/desk.functions";
import { AirMap, type MapPoint } from "./AirMap";
import { LevelPanel } from "./LevelPanel";
import { PlacePanel } from "./PlacePanel";

type Tab = "desk" | "level" | "air" | "wire" | "pins" | "local";

const PLACE_KEY = "lantern-place";
const DEFAULT_PLACE: PlaceHit = { label: "Here", lat: 29.027, lon: -81.993 };

function readPlace(): PlaceHit {
  if (typeof window === "undefined") return DEFAULT_PLACE;
  try {
    const raw = localStorage.getItem(PLACE_KEY);
    const parsed = raw ? (JSON.parse(raw) as PlaceHit) : null;
    if (parsed && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lon) && parsed.label) return parsed;
  } catch {
    /* keep the default watch */
  }
  return DEFAULT_PLACE;
}

type Pin = {
  hex: string;
  callsign: string;
  type: string;
  role: Role;
  savedAt: string;
};

const PIN_KEY = "lantern-pins";

function readPins(): Pin[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PIN_KEY);
    const parsed = raw ? (JSON.parse(raw) as Pin[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function ageLabel(iso: string): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "";
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  return `${hours}h ago`;
}

export function DeskApp() {
  const [tab, setTab] = useState<Tab>("desk");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<(typeof ROLES)[number]>("All");
  const [airOnly, setAirOnly] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [shown, setShown] = useState(40);
  const [pins, setPins] = useState<Pin[]>([]);
  const [place, setPlace] = useState<PlaceHit>(DEFAULT_PLACE);
  const [zulu, setZulu] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const client = useQueryClient();

  useEffect(() => {
    setPins(readPins());
    setPlace(readPlace());
    const tick = () => {
      const stamp = new Date();
      setZulu(stamp.toISOString().slice(11, 19) + "Z");
      setNow(stamp.getTime());
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const picture = useQuery({
    queryKey: ["picture"],
    queryFn: () => getPicture(),
    refetchInterval: 20_000,
  });

  const wire = useQuery({
    queryKey: ["wire"],
    queryFn: () => getWire(),
    refetchInterval: 10 * 60_000,
  });

  const defcon = useQuery({
    queryKey: ["defcon"],
    queryFn: () => getDefcon(),
    refetchInterval: 10 * 60_000,
  });

  const local = useQuery({
    queryKey: ["place", place.lat, place.lon],
    queryFn: () => getPlace({ data: { lat: place.lat, lon: place.lon } }),
    refetchInterval: 45_000,
  });

  const sky = useQuery({
    queryKey: ["sky", place.lat, place.lon],
    queryFn: () => getOverhead({ data: { lat: place.lat, lon: place.lon } }),
  });

  useEffect(() => {
    const pull = () => {
      void getOverhead({ data: { lat: place.lat, lon: place.lon } }).then((data) => {
        client.setQueryData(["sky", place.lat, place.lon], data);
      });
    };
    const id = window.setInterval(pull, 1_000);
    return () => window.clearInterval(id);
  }, [client, place.lat, place.lon]);

  useEffect(() => {
    if ((place.label === "Here" || place.label === "This phone") && local.data?.city) {
      const named = { ...place, label: local.data.city };
      setPlace(named);
      localStorage.setItem(PLACE_KEY, JSON.stringify(named));
    }
  }, [local.data?.city, place]);

  const aircraft = picture.data?.aircraft ?? [];

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return aircraft
      .filter((track) => (airOnly ? !track.ground : true))
      .filter((track) => (role === "All" ? true : track.role === role))
      .filter((track) => {
        if (!needle) return true;
        return (
          track.callsign.toLowerCase().includes(needle) ||
          track.hex.includes(needle) ||
          track.reg.toLowerCase().includes(needle) ||
          track.type.toLowerCase().includes(needle) ||
          track.desc.toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => {
        if (a.emergency !== b.emergency) return a.emergency ? -1 : 1;
        const rank = roleRank(a.role) - roleRank(b.role);
        if (rank !== 0) return rank;
        return (b.altFt ?? 0) - (a.altFt ?? 0);
      });
  }, [aircraft, airOnly, role, query]);

  const selectedTrack = aircraft.find((track) => track.hex === selected) ?? null;
  const airborne = aircraft.filter((track) => !track.ground);
  const tankers = airborne.filter((track) => track.role === "Tanker").length;
  const isr = airborne.filter((track) => track.role === "ISR").length;
  const priority = airborne.filter((track) => roleRank(track.role) <= 3).slice(0, 6);

  function togglePin(track: Track) {
    setPins((current) => {
      const next = current.some((pin) => pin.hex === track.hex)
        ? current.filter((pin) => pin.hex !== track.hex)
        : [
            {
              hex: track.hex,
              callsign: track.callsign,
              type: track.type,
              role: track.role,
              savedAt: new Date().toISOString(),
            },
            ...current,
          ].slice(0, 40);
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

  function choosePlace(next: PlaceHit) {
    const picked = next.label === "This phone" && local.data?.city ? { ...next, label: local.data.city } : next;
    setPlace(picked);
    localStorage.setItem(PLACE_KEY, JSON.stringify(picked));
    setTab("local");
  }

  async function reloadPlace() {
    const next = await refreshPlace({ data: { lat: place.lat, lon: place.lon } });
    client.setQueryData(["place", place.lat, place.lon], next);
    if (place.label === "This phone" && next.city) {
      const named = { ...place, label: next.city };
      setPlace(named);
      localStorage.setItem(PLACE_KEY, JSON.stringify(named));
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-bg text-fg md:max-w-5xl">
      <header className="sticky top-0 z-20 border-b border-border bg-bg/95 px-4 py-3 backdrop-blur">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="font-mono text-xs tracking-widest text-primary">LANTERN</p>
            <h1 className="text-lg font-semibold leading-tight">Air picture and local watch</h1>
          </div>
          <p className="font-mono text-sm text-muted">{zulu || "—"}</p>
        </div>
        <p className="mt-1 text-sm text-muted">
          adsb.lol + adsb.fi · only aircraft that are broadcasting
        </p>
      </header>

      <main className="flex-1 px-4 pb-28 pt-4">
        {tab === "desk" && (
          <DeskHome
            airborne={airborne.length}
            tankers={tankers}
            isr={isr}
            priority={priority}
            pictureError={picture.isError}
            pictureLoading={picture.isPending}
            sources={picture.data?.sources}
            updated={picture.data?.updated}
            wireItems={wire.data?.items.slice(0, 4) ?? []}
            nemicoNote={wire.data?.nemico.note}
            onOpenAir={() => setTab("air")}
            onOpenWire={() => setTab("wire")}
            onOpenLevel={() => setTab("level")}
            onOpenLocal={() => setTab("local")}
            placeLabel={local.data?.city || place.label}
            placeAlerts={local.data?.alerts.length ?? null}
            placeOverhead={sky.data?.aircraft.length ?? local.data?.overhead.length ?? null}
            sky={sky.data?.aircraft ?? []}
            skyNote={sky.data?.note ?? ""}
            skyUpdated={sky.data?.updated ?? ""}
            skyLoading={sky.isPending}
            now={now}
            place={place}
            defconLevel={defcon.data?.level ?? null}
            defconName={defcon.data?.codename ?? ""}
            onSelect={(hex) => {
              setSelected(hex);
              setTab("air");
            }}
          />
        )}

        {tab === "level" && (
          <LevelPanel
            brief={defcon.data}
            loading={defcon.isPending}
            error={defcon.isError}
            onRefresh={() => void reloadDefcon()}
          />
        )}

        {tab === "local" && (
          <PlacePanel
            label={place.label}
            brief={local.data}
            loading={local.isPending}
            error={local.isError}
            onPick={choosePlace}
            onRefresh={() => void reloadPlace()}
            live={sky.data?.aircraft}
            liveNote={sky.data?.note}
            liveUpdated={sky.data?.updated}
            now={now}
          />
        )}

        {tab === "air" && (
          <section className="flex flex-col gap-3 md:grid md:grid-cols-2 md:items-start">
            <div className="h-72 overflow-hidden rounded-lg border border-border md:sticky md:top-24 md:h-[32rem]">
              <AirMap
                className="h-full"
                points={filtered.map((track) => ({
                  id: track.hex,
                  lat: track.lat,
                  lon: track.lon,
                  label: `${track.callsign} · ${track.type}`,
                  hot: roleRank(track.role) <= 3 || track.emergency,
                }))}
                selected={selected}
                onSelect={setSelected}
              />
            </div>
            <div className="flex flex-col gap-3">
              <label className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3">
                <Search className="size-4 text-muted" aria-hidden />
                <input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setShown(40);
                  }}
                  placeholder="Callsign, hex, tail, type"
                  className="h-11 w-full bg-transparent text-sm text-fg outline-none placeholder:text-muted"
                />
              </label>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {ROLES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setRole(item);
                      setShown(40);
                    }}
                    className={`h-11 shrink-0 rounded-lg px-3 text-sm ${
                      role === item ? "bg-primary text-bg" : "bg-surface text-fg"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setAirOnly((value) => !value)}
                className="h-11 rounded-lg border border-border bg-surface px-3 text-left text-sm"
              >
                {airOnly ? "Airborne only" : "Including aircraft on the ground"} · {filtered.length} shown
              </button>
              {picture.isError && (
                <p className="rounded-lg border border-border bg-surface px-3 py-3 text-sm text-muted">
                  The air picture did not load. It will retry on its own.
                </p>
              )}
              <ul className="flex flex-col gap-2">
                {filtered.slice(0, shown).map((track) => (
                  <li key={track.hex}>
                    <TrackRow
                      track={track}
                      active={track.hex === selected}
                      pinned={pins.some((pin) => pin.hex === track.hex)}
                      onOpen={() => setSelected(track.hex === selected ? null : track.hex)}
                      onPin={() => togglePin(track)}
                    />
                  </li>
                ))}
              </ul>
              {shown < filtered.length && (
                <button
                  type="button"
                  className="h-11 rounded-lg bg-surface text-sm"
                  onClick={() => setShown((count) => count + 40)}
                >
                  Show more
                </button>
              )}
              {filtered.length === 0 && !picture.isPending && (
                <p className="text-sm text-muted">Nothing in this filter is broadcasting right now.</p>
              )}
            </div>
          </section>
        )}

        {tab === "wire" && (
          <section className="flex flex-col gap-3">
            <article className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-xs tracking-widest text-primary">NEMICO.CO</p>
                <span className={`font-mono text-xs ${wire.data?.nemico.ok ? "text-accent" : "text-muted"}`}>
                  {wire.data ? (wire.data.nemico.ok ? "LIVE" : "QUIET") : "…"}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {wire.data?.nemico.note ?? "Checking the public Nemico page."}
              </p>
              <div className="mt-3 flex gap-2">
                <a
                  href="https://nemico.co/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-bg"
                >
                  Open nemico.co
                </a>
                <button
                  type="button"
                  onClick={() => void reloadWire()}
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm"
                >
                  <RefreshCw className="size-4" aria-hidden />
                  Refresh
                </button>
              </div>
            </article>
            {(wire.data?.items ?? []).map((item) => (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="block rounded-lg border border-border bg-surface p-4"
              >
                <p className="font-mono text-xs text-muted">
                  {item.lane === "defcon" ? "DEFCON" : item.lane === "nemico" ? "NEMICO" : "OPEN WIRE"} · {item.source}
                  {item.time ? ` · ${ageLabel(item.time) || item.time}` : ""}
                </p>
                <p className="mt-1 text-base font-semibold leading-snug">{item.title}</p>
                {item.summary && <p className="mt-2 text-sm leading-relaxed text-muted">{item.summary}</p>}
              </a>
            ))}
            {wire.isError && <p className="text-sm text-muted">The wire did not load. Refresh to try again.</p>}
            {wire.isPending && <p className="text-sm text-muted">Pulling headlines…</p>}
          </section>
        )}

        {tab === "pins" && (
          <section className="flex flex-col gap-2">
            <p className="text-sm text-muted">Saved on this phone. Pins stay even after a track goes dark.</p>
            {pins.length === 0 && <p className="text-sm text-muted">No pins yet. Open Air and bookmark a hex.</p>}
            {pins.map((pin) => {
              const live = aircraft.find((track) => track.hex === pin.hex);
              return (
                <button
                  key={pin.hex}
                  type="button"
                  onClick={() => {
                    if (!live) return;
                    setSelected(pin.hex);
                    setTab("air");
                  }}
                  className="rounded-lg border border-border bg-surface p-4 text-left"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-mono text-base">{pin.callsign}</p>
                    <p className="font-mono text-xs text-muted">{pin.hex.toUpperCase()}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {pin.type} · {pin.role}
                    {live ? ` · ${formatAlt(live)} · ${live.theater}` : " · not broadcasting"}
                  </p>
                </button>
              );
            })}
          </section>
        )}
      </main>

      {selectedTrack && tab === "air" && (
        <div className="fixed inset-x-0 bottom-16 z-30 mx-auto w-full max-w-lg px-4 md:max-w-5xl">
          <div className="rounded-lg border border-border bg-surface-2 p-4 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-lg">{selectedTrack.callsign}</p>
                <p className="text-sm text-muted">
                  {selectedTrack.desc || selectedTrack.type} · {selectedTrack.role}
                </p>
              </div>
              <button type="button" className="h-11 px-2 text-sm text-muted" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <Fact label="Alt" value={formatAlt(selectedTrack)} />
              <Fact label="Speed" value={formatSpeed(selectedTrack.gs)} />
              <Fact label="Hex" value={selectedTrack.hex.toUpperCase()} />
              <Fact label="Tail" value={selectedTrack.reg || "—"} />
              <Fact label="Squawk" value={selectedTrack.squawk || "—"} />
              <Fact label="Source" value={selectedTrack.source} />
              <Fact label="Theater" value={selectedTrack.theater} />
              <Fact label="Seen" value={`${selectedTrack.seen}s`} />
            </dl>
            <button
              type="button"
              onClick={() => togglePin(selectedTrack)}
              className="mt-3 h-11 w-full rounded-lg bg-primary text-sm font-semibold text-bg"
            >
              {pins.some((pin) => pin.hex === selectedTrack.hex) ? "Remove pin" : "Pin this hex"}
            </button>
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg">
        <div className="mx-auto grid max-w-lg grid-cols-6 md:max-w-5xl">
          <NavButton label="Desk" active={tab === "desk"} onClick={() => setTab("desk")}>
            <LayoutDashboard className="size-4" aria-hidden />
          </NavButton>
          <NavButton label="Local" active={tab === "local"} onClick={() => setTab("local")}>
            <MapPin className="size-4" aria-hidden />
          </NavButton>
          <NavButton label="Level" active={tab === "level"} onClick={() => setTab("level")}>
            <Gauge className="size-4" aria-hidden />
          </NavButton>
          <NavButton label="Air" active={tab === "air"} onClick={() => setTab("air")}>
            <Plane className="size-4" aria-hidden />
          </NavButton>
          <NavButton label="Wire" active={tab === "wire"} onClick={() => setTab("wire")}>
            <Radio className="size-4" aria-hidden />
          </NavButton>
          <NavButton label="Pins" active={tab === "pins"} onClick={() => setTab("pins")}>
            <Bookmark className="size-4" aria-hidden />
          </NavButton>
        </div>
      </nav>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-mono text-xs text-muted">{label}</dt>
      <dd className="font-mono text-sm">{value}</dd>
    </div>
  );
}

function NavButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-16 flex-col items-center justify-center gap-1 text-xs ${active ? "text-primary" : "text-muted"}`}
    >
      {children}
      {label}
    </button>
  );
}

function TrackRow({
  track,
  active,
  pinned,
  onOpen,
  onPin,
}: {
  track: Track;
  active: boolean;
  pinned: boolean;
  onOpen: () => void;
  onPin: () => void;
}) {
  return (
    <div className={`flex items-stretch rounded-lg border ${active ? "border-primary" : "border-border"} bg-surface`}>
      <button type="button" onClick={onOpen} className="min-h-11 flex-1 px-3 py-3 text-left">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-mono text-base">{track.callsign}</span>
          <span className="font-mono text-sm text-primary">{formatAlt(track)}</span>
        </div>
        <p className="mt-1 text-sm text-muted">
          {track.type} · {track.role} · {track.theater}
          {track.source === "mlat" ? " · MLAT" : ""}
          {track.emergency ? " · squawk alert" : ""}
        </p>
      </button>
      <button
        type="button"
        aria-label={pinned ? "Remove pin" : "Pin aircraft"}
        onClick={onPin}
        className={`w-12 ${pinned ? "text-primary" : "text-muted"}`}
      >
        <Bookmark className="mx-auto size-4" aria-hidden />
      </button>
    </div>
  );
}

function OverheadBoard({
  place,
  craft,
  note,
  updated,
  loading,
  now,
}: {
  place: PlaceHit;
  craft: Overhead[];
  note: string;
  updated: string;
  loading: boolean;
  now: number;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const age = updated ? Math.max(0, Math.round((now - Date.parse(updated)) / 1000)) : 0;
  const points: MapPoint[] = craft.map((item) => ({
    id: item.hex,
    lat: item.lat,
    lon: item.lon,
    label: `${item.callsign} · ${item.type || "unknown"}`,
    hot: !item.ground || item.emergency,
  }));

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">Overhead</h2>
        <p className="font-mono text-xs text-primary">{loading && !updated ? "linking" : `live ${age}s`}</p>
      </div>
      <p className="text-sm text-muted">
        {place.label} · {note || "Reading aircraft that are broadcasting."}
      </p>
      <div className="h-72 overflow-hidden rounded-lg border border-border">
        <AirMap
          className="h-full"
          points={points}
          selected={picked}
          onSelect={setPicked}
          center={[place.lat, place.lon]}
          zoom={9}
        />
      </div>
      <ul className="flex flex-col gap-2">
        {craft.slice(0, 8).map((item) => (
          <li key={item.hex || item.callsign}>
            <button
              type="button"
              onClick={() => setPicked(item.hex)}
              className={`w-full rounded-lg border px-3 py-3 text-left ${picked === item.hex ? "border-primary" : "border-border"} bg-surface`}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-mono text-sm">{item.callsign}</span>
                <span className="font-mono text-sm text-primary">
                  {item.bearing != null ? `${cardinal(item.bearing)} ` : ""}
                  {formatMiles(item.distNm)}
                </span>
              </span>
              <span className="mt-1 block text-sm text-muted">
                {item.type || "type unknown"}
                {item.emergency ? " · squawk alert" : ""}
              </span>
              <span className="mt-1 block text-sm text-muted">{overheadFacts(item, item.seen + age)}</span>
            </button>
          </li>
        ))}
        {!loading && craft.length === 0 && <li className="text-sm text-muted">Nothing is broadcasting inside 46 miles.</li>}
      </ul>
    </section>
  );
}

function DeskHome({
  airborne,
  tankers,
  isr,
  priority,
  pictureError,
  pictureLoading,
  sources,
  updated,
  wireItems,
  nemicoNote,
  onOpenAir,
  onOpenWire,
  onOpenLevel,
  onOpenLocal,
  placeLabel,
  placeAlerts,
  placeOverhead,
  sky,
  skyNote,
  skyUpdated,
  skyLoading,
  now,
  place,
  defconLevel,
  defconName,
  onSelect,
}: {
  airborne: number;
  tankers: number;
  isr: number;
  priority: Track[];
  pictureError: boolean;
  pictureLoading: boolean;
  sources?: { lol: { ok: boolean; detail: string }; fi: { ok: boolean; detail: string } };
  updated?: string;
  wireItems: Array<{ id: string; title: string; source: string }>;
  nemicoNote?: string;
  onOpenAir: () => void;
  onOpenWire: () => void;
  onOpenLevel: () => void;
  onOpenLocal: () => void;
  placeLabel: string;
  placeAlerts: number | null;
  placeOverhead: number | null;
  sky: Overhead[];
  skyNote: string;
  skyUpdated: string;
  skyLoading: boolean;
  now: number;
  place: PlaceHit;
  defconLevel: number | null;
  defconName: string;
  onSelect: (hex: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <OverheadBoard
        place={place}
        craft={sky}
        note={skyNote}
        updated={skyUpdated}
        loading={skyLoading}
        now={now}
      />
      <button type="button" onClick={onOpenLevel} className="rounded-lg bg-surface px-3 py-3 text-left">
        <p className="font-mono text-xs text-muted">DEFCON LEVEL · OSINT ESTIMATE</p>
        <p className="mt-1 font-mono text-2xl">
          {defconLevel ?? "—"}
          {defconName ? <span className="ml-2 text-base text-primary">{defconName}</span> : null}
        </p>
        <p className="mt-1 text-sm text-muted">Not an official U.S. posture. Tap for commands, sources, and feeds.</p>
      </button>
      <button type="button" onClick={onOpenLocal} className="rounded-lg bg-surface px-3 py-3 text-left">
        <p className="font-mono text-xs text-muted">LOCAL WATCH</p>
        <p className="mt-1 text-base font-semibold">{placeLabel}</p>
        <p className="mt-1 text-sm text-muted">
          {placeAlerts == null ? "Reading the point…" : `${placeAlerts} weather alerts · ${placeOverhead ?? 0} overhead`}
        </p>
      </button>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Airborne" value={pictureLoading ? "…" : String(airborne)} />
        <Stat label="Tankers" value={pictureLoading ? "…" : String(tankers)} />
        <Stat label="ISR" value={pictureLoading ? "…" : String(isr)} />
      </div>
      <p className="font-mono text-xs text-muted">
        adsb.lol {sources?.lol.ok ? sources.lol.detail : sources?.lol.detail || "…"} · adsb.fi{" "}
        {sources?.fi.ok ? sources.fi.detail : sources?.fi.detail || "…"}
        {updated ? ` · ${ageLabel(updated)}` : ""}
      </p>
      {pictureError && <p className="text-sm text-muted">Live air is unavailable. The desk will keep trying.</p>}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold">Priority tracks</h2>
          <button type="button" onClick={onOpenAir} className="h-11 text-sm text-primary">
            Full picture
          </button>
        </div>
        <ul className="flex flex-col gap-2">
          {priority.map((track) => (
            <li key={track.hex}>
              <button
                type="button"
                onClick={() => onSelect(track.hex)}
                className="flex min-h-11 w-full items-center justify-between rounded-lg bg-surface px-3 py-3 text-left"
              >
                <span>
                  <span className="font-mono">{track.callsign}</span>
                  <span className="mt-1 block text-sm text-muted">
                    {track.role} · {track.type} · {track.theater}
                  </span>
                </span>
                <span className="font-mono text-sm text-primary">{formatAlt(track)}</span>
              </button>
            </li>
          ))}
          {priority.length === 0 && !pictureLoading && (
            <li className="text-sm text-muted">No command, bomber, ISR, or tanker tracks are up right now.</li>
          )}
        </ul>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold">Wire</h2>
          <button type="button" onClick={onOpenWire} className="h-11 text-sm text-primary">
            All headlines
          </button>
        </div>
        <p className="mb-2 text-sm text-muted">{nemicoNote}</p>
        <ul className="flex flex-col gap-2">
          {wireItems.map((item) => (
            <li key={item.id} className="rounded-lg border border-border px-3 py-3">
              <p className="font-mono text-xs text-muted">{item.source}</p>
              <p className="mt-1 text-sm leading-snug">{item.title}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-lg border border-border p-4">
        <h2 className="text-base font-semibold">What this picture misses</h2>
        <ul className="mt-2 flex flex-col gap-2 text-sm leading-relaxed text-muted">
          <li>Crews turn ADS-B off for sensitive flights. Fighters and strike packages are usually dark.</li>
          <li>You only see tracks a volunteer receiver heard. Oceans and remote areas drop out.</li>
          <li>MLAT needs several stations. A missing dot is not proof the aircraft is absent.</li>
          <li>This is not an official or complete operational picture.</li>
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface px-3 py-3">
      <p className="font-mono text-xs text-muted">{label}</p>
      <p className="mt-1 font-mono text-2xl text-fg">{value}</p>
    </div>
  );
}
