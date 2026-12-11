import { useState } from "react";
import { RefreshCw } from "lucide-react";
import type { Overhead, PlaceBrief, PlaceHit } from "@/lib/air-types";
import { cardinal, formatMiles, overheadFacts } from "@/lib/air-types";
import { searchPlaces } from "@/lib/desk.functions";

const QUICK: PlaceHit[] = [
  { label: "Ocala, FL", lat: 29.187, lon: -82.14 },
  { label: "Summerfield, FL", lat: 29.008, lon: -82.037 },
];

export function PlacePanel({
  label,
  brief,
  loading,
  error,
  onPick,
  onRefresh,
  live,
  liveNote,
  liveUpdated,
  now,
}: {
  label: string;
  brief?: PlaceBrief;
  loading: boolean;
  error: boolean;
  onPick: (hit: PlaceHit) => void;
  onRefresh: () => void;
  live?: Overhead[];
  liveNote?: string;
  liveUpdated?: string;
  now: number;
}) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [gpsNote, setGpsNote] = useState("");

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
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsNote("");
        onPick({ label: "This phone", lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      () => setGpsNote("Location was blocked. Search for a place instead."),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <article className="rounded-lg border border-border bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs tracking-widest text-primary">LOCAL WATCH</p>
            <p className="mt-1 text-lg font-semibold">{brief?.city || label}</p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm"
          >
            <RefreshCw className="size-4" aria-hidden />
            Refresh
          </button>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {brief?.note ?? "Reading weather, overhead traffic, and local headlines."}
        </p>
        {error && <p className="mt-2 text-sm text-muted">The watch did not load. Refresh to try again.</p>}
      </article>

      <div className="flex gap-2">
        {QUICK.map((hit) => (
          <button
            key={hit.label}
            type="button"
            onClick={() => onPick(hit)}
            className="h-11 rounded-lg border border-border px-3 text-sm"
          >
            {hit.label.split(",")[0]}
          </button>
        ))}
        <button type="button" onClick={usePhone} className="h-11 rounded-lg bg-primary px-3 text-sm font-semibold text-bg">
          This phone
        </button>
      </div>
      {gpsNote && <p className="text-sm text-muted">{gpsNote}</p>}

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void find();
        }}
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="City or address"
          className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-sm outline-none"
        />
        <button type="submit" className="h-11 rounded-lg border border-border px-3 text-sm">
          {busy ? "…" : "Find"}
        </button>
      </form>
      {hits.length > 0 && (
        <ul className="flex flex-col gap-2">
          {hits.map((hit) => (
            <li key={`${hit.lat},${hit.lon}`}>
              <button
                type="button"
                onClick={() => {
                  setHits([]);
                  onPick(hit);
                }}
                className="min-h-11 w-full rounded-lg bg-surface px-3 py-3 text-left text-sm"
              >
                {hit.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      <section>
        <h2 className="text-base font-semibold">Weather</h2>
        {loading && !brief && <p className="mt-2 text-sm text-muted">Reading the forecast…</p>}
        {!loading && (brief?.alerts.length ?? 0) === 0 && (
          <p className="mt-2 text-sm text-muted">No active National Weather Service alerts for this point.</p>
        )}
        <ul className="mt-2 flex flex-col gap-2">
          {(brief?.alerts ?? []).map((alert) => (
            <li key={alert.id} className="rounded-lg border border-border px-3 py-3">
              <p className="font-mono text-xs text-primary">{alert.severity || "Alert"}</p>
              <p className="mt-1 text-sm font-semibold">{alert.event}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{alert.headline}</p>
            </li>
          ))}
          {(brief?.forecast ?? []).map((period) => (
            <li key={period.name} className="flex items-baseline justify-between gap-3 rounded-lg bg-surface px-3 py-3">
              <span>
                <span className="block text-sm font-semibold">{period.name}</span>
                <span className="mt-1 block text-sm text-muted">
                  {period.short}
                  {period.wind ? ` · ${period.wind}` : ""}
                </span>
              </span>
              <span className="font-mono text-lg text-primary">{period.temp}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold">Overhead</h2>
          <p className="font-mono text-xs text-muted">{liveNote || brief?.overheadNote || ""}</p>
        </div>
        <ul className="flex flex-col gap-2">
          {(live ?? brief?.overhead ?? []).map((craft) => {
            const age = liveUpdated ? Math.max(0, Math.round((now - Date.parse(liveUpdated)) / 1000)) : 0;
            return (
              <li key={craft.hex || craft.callsign} className="rounded-lg bg-surface px-3 py-3">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-mono text-sm">{craft.callsign}</span>
                  <span className="font-mono text-sm text-primary">
                    {craft.bearing != null ? `${cardinal(craft.bearing)} ` : ""}
                    {formatMiles(craft.distNm)}
                  </span>
                </span>
                <span className="mt-1 block text-sm text-muted">
                  {craft.type || "type unknown"}
                  {craft.emergency ? " · squawk alert" : ""}
                </span>
                <span className="mt-1 block text-sm text-muted">{overheadFacts(craft, craft.seen + age)}</span>
              </li>
            );
          })}
          {!loading && (live ?? brief?.overhead ?? []).length === 0 && (
            <li className="text-sm text-muted">Nothing broadcasting inside 46 miles right now.</li>
          )}
        </ul>
      </section>

      <section>
        <h2 className="text-base font-semibold">Local headlines</h2>
        <ul className="mt-2 flex flex-col gap-2">
          {(brief?.stories ?? []).map((story) => (
            <li key={story.href}>
              <a href={story.href} target="_blank" rel="noreferrer" className="block rounded-lg border border-border px-3 py-3">
                <p className="font-mono text-xs text-muted">{story.source}</p>
                <p className="mt-1 text-sm leading-snug">{story.title}</p>
              </a>
            </li>
          ))}
          {!loading && (brief?.stories.length ?? 0) === 0 && (
            <li className="text-sm text-muted">No local headlines came back for this point.</li>
          )}
        </ul>
      </section>
    </section>
  );
}
