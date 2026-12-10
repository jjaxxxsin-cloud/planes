import { RefreshCw } from "lucide-react";
import type { DefconBrief } from "@/lib/air-types";

const SCALE: Array<{ n: number; name: string; meaning: string }> = [
  { n: 5, name: "FADE OUT", meaning: "Normal peacetime readiness. Routine training." },
  { n: 4, name: "DOUBLE TAKE", meaning: "Above normal readiness. Intelligence gathering picks up." },
  { n: 3, name: "ROUND HOUSE", meaning: "Increased force readiness. Air Force ready to move in 15 minutes." },
  { n: 2, name: "FAST PACE", meaning: "High alert, one step below maximum. Forces ready within hours." },
  { n: 1, name: "COCKED PISTOL", meaning: "Maximum readiness. Official descriptions tie it to imminent nuclear conflict." },
];

export function LevelPanel({
  brief,
  loading,
  error,
  onRefresh,
}: {
  brief?: DefconBrief;
  loading: boolean;
  error: boolean;
  onRefresh: () => void;
}) {
  const level = brief?.level ?? null;

  return (
    <section className="flex flex-col gap-4">
      <article className="rounded-lg border border-border bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs tracking-widest text-primary">DEFCON LEVEL</p>
            <p className="mt-1 font-mono text-3xl text-fg">{loading && level == null ? "…" : level ?? "—"}</p>
            <p className="text-sm text-muted">{brief?.codename || "OSINT estimate"}</p>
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
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {brief?.note ?? "Reading the public Defcon Level pages."}
          {brief?.asOf ? ` Updated ${brief.asOf}.` : ""}
        </p>
        <dl className="mt-3 grid grid-cols-3 gap-2">
          <Mini label="24h alerts" value={brief?.alerts24h != null ? String(brief.alerts24h) : "—"} />
          <Mini label="In queue" value={brief?.queue != null ? String(brief.queue) : "—"} />
          <Mini label="Nuclear risk" value={brief?.nuclear != null ? String(brief.nuclear) : "—"} />
        </dl>
        {error && <p className="mt-3 text-sm text-muted">The level page did not load. Refresh to try again.</p>}
      </article>

      <div className="grid grid-cols-5 gap-2">
        {SCALE.map((step) => {
          const current = step.n === level;
          return (
            <div
              key={step.n}
              className={`rounded-lg px-1 py-2 text-center ${current ? "bg-primary text-bg" : "bg-surface text-fg"}`}
            >
              <p className="font-mono text-lg">{step.n}</p>
              <p className={`font-mono text-xs ${current ? "text-bg" : "text-muted"}`}>{current ? "NOW" : ""}</p>
            </div>
          );
        })}
      </div>

      <ul className="flex flex-col gap-2">
        {SCALE.map((step) => (
          <li key={step.name} className="rounded-lg border border-border px-3 py-3">
            <p className="font-mono text-sm">
              {step.n} · {step.name}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{step.meaning}</p>
          </li>
        ))}
      </ul>

      <section>
        <h2 className="text-base font-semibold">Command readiness</h2>
        <p className="mt-1 text-sm text-muted">
          Their own estimates for 14 commands, separate from the single global number. Not a confirmed government posture.
        </p>
        <ul className="mt-2 flex flex-col gap-2">
          {(brief?.commands ?? []).map((command) => (
            <li key={command.code}>
              <a
                href={command.href}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-surface px-3 py-3"
              >
                <span>
                  <span className="font-mono text-sm">{command.code}</span>
                  <span className="mt-1 block text-sm text-muted">{command.name}</span>
                </span>
                <span className="text-right">
                  <span className="block font-mono text-lg text-primary">{command.level}</span>
                  <span className="font-mono text-xs text-muted">{command.posture}</span>
                </span>
              </a>
            </li>
          ))}
          {!loading && (brief?.commands.length ?? 0) === 0 && (
            <li className="text-sm text-muted">Command postures did not parse. Open the source page from the list below.</li>
          )}
        </ul>
      </section>

      <section>
        <h2 className="text-base font-semibold">Sources and feeds</h2>
        <ul className="mt-2 flex flex-col gap-2">
          {(brief?.sources ?? []).map((source) => (
            <li key={source.name} className="rounded-lg border border-border px-3 py-3">
              <p className="text-sm font-semibold">{source.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{source.detail}</p>
              {source.href && (
                <a href={source.href} target="_blank" rel="noreferrer" className="mt-2 inline-flex h-11 items-center text-sm text-primary">
                  Open feed
                </a>
              )}
            </li>
          ))}
        </ul>
        <a
          href="https://www.defconlevel.com/current-level"
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex h-11 items-center text-sm text-primary"
        >
          Current level on defconlevel.com
        </a>
      </section>
    </section>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-2 px-2 py-2">
      <dt className="font-mono text-xs text-muted">{label}</dt>
      <dd className="font-mono text-lg">{value}</dd>
    </div>
  );
}
