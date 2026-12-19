import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Gauge, MapPin, Plane, Radio, RefreshCw, Search } from "lucide-react";
import { formatAlt, formatSpeed, roleRank, ROLES, type EarlyItem, type PlaceHit, type Role, type Track } from "@/lib/air-types";
import { getDefcon, getEarly, getOverhead, getPicture, getPlace, getRadar, getWire, refreshDefcon, refreshPlace, refreshWire } from "@/lib/desk.functions";
import { AirMap } from "./AirMap";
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
  });

  const wire = useQuery({
    queryKey: ["wire"],
    queryFn: () => getWire(),
    refetchInterval: 10 * 60_000,
  });

  const early = useQuery({
    queryKey: ["early", place.lat, place.lon],
    queryFn: () => getEarly({ data: { lat: place.lat, lon: place.lon } }),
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

  const radar = useQuery({
    queryKey: ["radar", place.lat, place.lon],
    queryFn: () => getRadar({ data: { lat: place.lat, lon: place.lon } }),
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000,
  });

  const sky = useQuery({
    queryKey: ["sky", place.lat, place.lon],
    queryFn: () => getOverhead({ data: { lat: place.lat, lon: place.lon } }),
  });

  useEffect(() => {
    const pull = () => {
      void getPicture().then((data) => {
        client.setQueryData(["picture"], data);
      });
    };
    pull();
    const id = window.setInterval(pull, 2_000);
    return () => window.clearInterval(id);
  }, [client]);

  useEffect(() => {
    const pull = () => {
      void getEarly({ data: { lat: place.lat, lon: place.lon } }).then((data) => {
        client.setQueryData(["early", place.lat, place.lon], data);
      });
    };
    const id = window.setInterval(pull, 30_000);
    return () => window.clearInterval(id);
  }, [client, place.lat, place.lon]);

  useEffect(() => {
    if (tab !== "local") return;
    const pull = () => {
      void getOverhead({ data: { lat: place.lat, lon: place.lon } }).then((data) => {
        client.setQueryData(["sky", place.lat, place.lon], data);
      });
    };
    const id = window.setInterval(pull, 2_000);
    return () => window.clearInterval(id);
  }, [client, place.lat, place.lon, tab]);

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
      .sort((a, b) => a.seen - b.seen || roleRank(a.role) - roleRank(b.role));
  }, [aircraft, airOnly, role, query]);

  const selectedTrack = aircraft.find((track) => track.hex === selected) ?? null;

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
    setTab("desk");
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
            <p className="font-mono text-xs tracking-widest text-primary">
              {tab === "local" ? "LOCAL WATCH" : "MILITARY"}
            </p>
            <h1 className="text-lg font-semibold leading-tight">
              {tab === "local" ? local.data?.city || place.label : "Drones and fresh tracks"}
            </h1>
          </div>
          <p className="font-mono text-sm text-primary">
            {picture.data?.updated
              ? `live ${Math.max(0, Math.round((now - Date.parse(picture.data.updated)) / 1000))}s`
              : "linking"}
          </p>
        </div>
        <p className="mt-1 text-sm text-muted">
          {tab === "local"
            ? sky.data?.note || "Weather, overhead traffic, and headlines for this point."
            : picture.data?.sources.map((source) => `${source.id} ${source.detail}`).join(" · ") ||
              "Pinging ADS-B military feeds."}
        </p>
      </header>

      <main className="flex-1 px-4 pb-28 pt-4">
        {tab === "desk" && (
          <>
            <EarlyStrip items={(early.data?.items ?? []).slice(0, 4)} now={now} note={early.data?.note} />
            <MilBoard
            tracks={aircraft}
            updated={picture.data?.updated ?? ""}
            loading={picture.isPending && aircraft.length === 0}
            now={now}
            selected={selected}
            onSelect={setSelected}
          />
          </>
        )}

        {(tab === "local") && (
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
            lat={place.lat}
            lon={place.lon}
            radar={radar.data}
            radarLoading={radar.isPending}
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
                  heading: track.track,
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
              <p className="font-mono text-xs tracking-widest text-primary">FIRST</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {early.data?.note ?? "Reading quake, weather, and cyclone feeds."}
              </p>
            </article>
            <EarlyList items={early.data?.items ?? []} now={now} />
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
          <NavButton label="Live" active={tab === "desk"} onClick={() => setTab("desk")}>
            <Plane className="size-4" aria-hidden />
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

function freshAge(iso: string, now: number): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "";
  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  return `${Math.round(seconds / 3600)}h ago`;
}

const EARLY_KIND: Record<EarlyItem["kind"], string> = {
  quake: "QUAKE",
  weather: "WARNING",
  storm: "STORM",
  fire: "SATELLITE",
  headline: "HEADLINE",
};

function EarlyStrip({ items, now, note }: { items: EarlyItem[]; now: number; note?: string }) {
  return (
    <section className="mb-4 flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">First</h2>
        <p className="font-mono text-xs text-primary">30s</p>
      </div>
      <p className="text-sm text-muted">{note ?? "Reading sensors before the wires."}</p>
      <EarlyList items={items} now={now} />
    </section>
  );
}

function EarlyList({ items, now }: { items: EarlyItem[]; now: number }) {
  if (items.length === 0) return <p className="text-sm text-muted">Nothing new on the sensor feeds.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.id}>
          <a href={item.href} target="_blank" rel="noreferrer" className="block rounded-lg border border-border bg-surface px-3 py-3">
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-xs text-primary">
                {EARLY_KIND[item.kind]} · {item.source}
              </span>
              <span className="font-mono text-xs text-muted">{freshAge(item.time, now)}</span>
            </span>
            <span className="mt-1 block text-sm font-semibold leading-snug">{item.title}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function MilBoard({
  tracks,
  updated,
  loading,
  now,
  selected,
  onSelect,
}: {
  tracks: Track[];
  updated: string;
  loading: boolean;
  now: number;
  selected: string | null;
  onSelect: (hex: string) => void;
}) {
  const age = updated ? Math.max(0, Math.round((now - Date.parse(updated)) / 1000)) : 0;
  const drones = tracks.filter((track) => track.role === "Drone" && track.seen + age <= 180);
  const military = tracks
    .filter((track) => track.role !== "Drone" && !track.ground && track.seen + age <= 20)
    .slice(0, 24);
  const shown = [...drones, ...military];
  const points = shown.map((track) => ({
    id: track.hex,
    lat: track.lat,
    lon: track.lon,
    label: `${track.callsign} · ${track.role}`,
    hot: track.role === "Drone" || track.emergency,
    heading: track.track,
  }));

  return (
    <section className="flex flex-col gap-3">
      <div className="h-80 overflow-hidden rounded-lg border border-border">
        <AirMap className="h-full" points={points} selected={selected} onSelect={onSelect} />
      </div>
      <div>
        <h2 className="text-base font-semibold">Drones</h2>
        <ul className="mt-2 flex flex-col gap-2">
          {drones.map((track) => (
            <FreshRow key={track.hex} track={track} age={age} active={track.hex === selected} onOpen={() => onSelect(track.hex)} />
          ))}
          {!loading && drones.length === 0 && (
            <li className="text-sm text-muted">No drone is broadcasting right now.</li>
          )}
        </ul>
      </div>
      <div>
        <h2 className="text-base font-semibold">Most recent military</h2>
        <ul className="mt-2 flex flex-col gap-2">
          {military.map((track) => (
            <FreshRow key={track.hex} track={track} age={age} active={track.hex === selected} onOpen={() => onSelect(track.hex)} />
          ))}
          {!loading && military.length === 0 && (
            <li className="text-sm text-muted">No military track has been heard in the last 20 seconds.</li>
          )}
        </ul>
      </div>
    </section>
  );
}

function FreshRow({
  track,
  age,
  active,
  onOpen,
}: {
  track: Track;
  age: number;
  active: boolean;
  onOpen: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={`w-full rounded-lg border px-3 py-3 text-left ${active ? "border-primary" : "border-border"} bg-surface`}
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className="font-mono text-sm">{track.callsign}</span>
          <span className="font-mono text-sm text-primary">{formatAlt(track)}</span>
        </span>
        <span className="mt-1 block text-sm text-muted">
          {track.role} · {track.type !== "—" ? track.type : track.desc || "type unknown"} · {track.theater}
        </span>
        <span className="mt-1 block text-sm text-muted">
          {formatSpeed(track.gs)} · heard {track.seen + age}s{track.squawk ? ` · sq ${track.squawk}` : ""}
        </span>
      </button>
    </li>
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
