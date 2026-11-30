import { useEffect, useMemo, useState } from "react";
import { useLive } from "../../lib/live";
import { Link } from "react-router";
import { ChevronDown, Eye, EyeOff } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useSeo } from "../../lib/seo";
import { usePastLeadersPublic } from "../../lib/pastLeadersSetting";
import { termLabel, termRange } from "../../lib/terms";
import type { YearLeader } from "../../lib/types";
import { Alert, Spinner } from "../../components/ui";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

type Campus = { name: string; leaders: YearLeader[] };
type Region = { code: string; name: string | null; regional: YearLeader[]; campuses: Campus[]; total: number };
type Year = { year: number; serving: boolean; national: YearLeader[]; regions: Region[]; hasRegional: boolean };

/** Same person, same role, same year listed twice (approved in the portal and also added by hand): keep one. */
function dedupe(rows: YearLeader[]): YearLeader[] {
  const seen = new Map<string, YearLeader>();
  for (const r of rows) {
    const k = [r.term_year, r.level, r.association_code, r.institution_name, r.full_name.trim().toLowerCase(), r.title.trim().toLowerCase()].join("|");
    const prev = seen.get(k);
    if (!prev || (r.source === "role" && prev.source !== "role")) seen.set(k, r);
  }
  return [...seen.values()];
}

/**
 * Public roll of MSAK leaders, one section per term (newest first), current leaders included.
 * Only the newest year starts open. Inside a year: National, then each region (folded) with its
 * regional leaders and each campus (folded) with its campus leaders. Years with nobody listed don't appear.
 */
export function PastLeadersPage() {
  const { me } = useAuth();
  const isAdmin = !!me?.isAdmin;
  const on = usePastLeadersPublic();
  const [rows, setRows] = useState<YearLeader[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<number> | null>(null);
  // regions and campuses inside a year: all folded until tapped (keys like "2026-NAMSA", "2026-NAMSA-JKUAT")
  const [openParts, setOpenParts] = useState<Set<string>>(new Set());
  const togglePart = (k: string) =>
    setOpenParts((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  const [busy, setBusy] = useState<string | null>(null);

  useSeo({
    title: "Past leaders",
    description: "The students who have led MSAK nationally, in its regional associations and on campuses, year by year.",
    path: "/past-leaders",
  });

  const load = () =>
    api
      .leadersByYear()
      .then(setRows)
      .catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    void load();
  }, [isAdmin]);
  useLive(["leader_roles", "past_roles", "profiles", "site_settings"], load);

  const years: Year[] = useMemo(() => {
    const list = dedupe(rows ?? []);
    const byYear = new Map<number, YearLeader[]>();
    for (const r of list) byYear.set(r.term_year, [...(byYear.get(r.term_year) ?? []), r]);
    return [...byYear.entries()]
      .sort(([a], [b]) => b - a) // newest first
      .map(([year, rs]) => {
        const regions = new Map<string, Region & { byCampus: Map<string, YearLeader[]> }>();
        for (const r of rs) {
          if (r.level === "national" || !r.association_code) continue;
          const g = regions.get(r.association_code) ?? {
            code: r.association_code, name: r.association_name, regional: [], campuses: [], total: 0, byCampus: new Map<string, YearLeader[]>(),
          };
          if (r.level === "regional") g.regional.push(r);
          else {
            const k = r.institution_name ?? "Campus";
            g.byCampus.set(k, [...(g.byCampus.get(k) ?? []), r]);
          }
          g.total += 1;
          regions.set(r.association_code, g);
        }
        return {
          year,
          serving: rs.some((r) => r.serving),
          national: rs.filter((r) => r.level === "national"),
          regions: [...regions.values()]
            .map(({ byCampus, ...g }) => ({
              ...g,
              campuses: [...byCampus.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, leaders]) => ({ name, leaders })),
            }))
            .sort((a, b) => a.code.localeCompare(b.code)),
          hasRegional: rs.some((r) => r.level !== "national"),
        };
      });
  }, [rows]);

  // only the newest year starts open; the rest stay folded until tapped
  const isOpen = (y: number) => (open ? open.has(y) : years[0]?.year === y);
  const toggle = (y: number, force?: boolean) =>
    setOpen((prev) => {
      const next = new Set(prev ?? (years[0] ? [years[0].year] : []));
      if (force ?? !next.has(y)) next.add(y);
      else next.delete(y);
      return next;
    });
  const jump = (y: number) => {
    toggle(y, true);
    requestAnimationFrame(() => document.getElementById(`year-${y}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  async function hide(r: YearLeader) {
    setBusy(`${r.source}-${r.id}`);
    try {
      if (r.source === "role") await api.adminHideLeaderRole(r.id, !r.hidden);
      else await api.adminHidePastRole(r.id, !r.hidden);
      await load();
    } catch (e) {
      alert(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const Person = ({ r }: { r: YearLeader }) => (
    <li className={`card flex items-start gap-3 p-4 ${r.hidden ? "opacity-60" : ""}`}>
      <span className="mt-0.5 flex size-10 flex-none items-center justify-center rounded-full bg-navy-900 font-serif text-sm font-semibold text-gold-300" aria-hidden="true">
        {initials(r.full_name)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-navy-900">{r.full_name}</span>
        <span className="block text-sm text-body">{r.title}</span>
        {r.serving && <span className="mt-1 inline-block rounded-full bg-gold-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-gold-800">Serving</span>}
        {r.hidden && <span className="mt-1 block text-[12px] font-semibold text-muted">Hidden from the public</span>}
      </span>
      {isAdmin && (
        <button
          type="button"
          className="btn btn-ghost btn-sm flex-none"
          disabled={busy === `${r.source}-${r.id}`}
          onClick={() => void hide(r)}
          aria-label={r.hidden ? `Show ${r.full_name} publicly` : `Hide ${r.full_name} from the public`}
          title={r.hidden ? "Show publicly" : "Hide from the public"}
        >
          {r.hidden ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
        </button>
      )}
    </li>
  );

  return (
    <div className="container-page max-w-5xl py-10 lg:py-14">
      <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-gold-700">Our story</p>
      <h1 className="mt-2 font-serif text-4xl font-semibold text-navy-900 sm:text-5xl">Past leaders</h1>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-body">
        Students who have carried the lamp, year by year — nationally, in our regional associations and on our campuses. Every position
        here was confirmed by MSAK leadership.
      </p>
      {isAdmin && (
        <p className="mt-3 max-w-2xl text-sm text-muted">
          You're seeing this as an administrator: hidden entries appear faded, and the eye button hides or shows anyone.
        </p>
      )}

      {on === false && !isAdmin && (
        <p className="mt-10 rounded-lg border border-line bg-white p-6 text-body">The Past leaders page isn't available right now.</p>
      )}
      {error && (
        <div className="mt-6">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      {rows === null && !error && <Spinner label="Loading…" />}
      {(on !== false || isAdmin) && rows && years.length === 0 && (
        <p className="mt-10 rounded-lg border border-line bg-white p-6 text-body">
          The roll of leaders is being gathered. Served as an MSAK leader?{" "}
          <Link to="/login" className="font-semibold">
            Log in
          </Link>{" "}
          or{" "}
          <Link to="/register" className="font-semibold">
            join
          </Link>{" "}
          and add your past positions under Past leadership.
        </p>
      )}

      {years.length > 0 && (
        <nav aria-label="Jump to a year" className="sticky top-[76px] z-10 -mx-4 mt-8 overflow-x-auto bg-ivory/95 px-4 py-3 backdrop-blur sm:top-[92px] sm:mx-0 sm:px-0">
          <ul className="flex gap-2">
            {years.map((y) => (
              <li key={y.year} className="flex-none">
                <button
                  type="button"
                  onClick={() => jump(y.year)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                    y.serving ? "border-gold-500 bg-gold-500 text-navy-950" : "border-line-strong bg-white text-navy-900 hover:border-gold-500"
                  }`}
                >
                  {termLabel(y.year)}
                  {y.serving && <span className="ml-1 font-normal">· now</span>}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mt-6 flex flex-col gap-4">
        {years.map((y) => (
          <section key={y.year} id={`year-${y.year}`} aria-labelledby={`yh-${y.year}`} className="scroll-mt-[150px] rounded-lg border border-line bg-paper">
            <h2 id={`yh-${y.year}`}>
              <button
                type="button"
                onClick={() => toggle(y.year)}
                aria-expanded={isOpen(y.year)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <span>
                  <span className="font-serif text-2xl font-semibold text-navy-900">{termLabel(y.year)}</span>
                  {y.serving && (
                    <span className="ml-3 rounded-full bg-gold-500 px-2.5 py-0.5 align-middle text-xs font-bold uppercase tracking-wide text-navy-950">
                      Serving now
                    </span>
                  )}
                  <span className="mt-1 block text-[13px] font-normal text-muted">
                    {[
                      y.national.length ? `National · ${termRange("national", y.year)}` : null,
                      y.hasRegional ? `Regions & campuses · ${termRange("regional", y.year)}` : null,
                    ]
                      .filter(Boolean)
                      .join("   ·   ")}
                  </span>
                </span>
                <ChevronDown className={`size-5 flex-none text-muted transition-transform ${isOpen(y.year) ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
            </h2>

            {isOpen(y.year) && (
              <div className="flex flex-col gap-8 border-t border-line px-5 py-6">
                {y.national.length > 0 && (
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-navy-900">National</h3>
                    <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {y.national.map((r, i) => (
                        <Person key={`${r.source}-${r.id}-${i}`} r={r} />
                      ))}
                    </ul>
                  </div>
                )}
                {y.regions.length > 0 && (
                  <div className="flex flex-col gap-3">
                    {y.national.length > 0 && <h3 className="font-serif text-xl font-semibold text-navy-900">Regions</h3>}
                    {y.regions.map((g) => {
                      const rk = `${y.year}-${g.code}`;
                      const rOpen = openParts.has(rk);
                      return (
                        <div key={g.code} className="rounded-md border border-line bg-white/60">
                          <button
                            type="button"
                            onClick={() => togglePart(rk)}
                            aria-expanded={rOpen}
                            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                          >
                            <span className="min-w-0">
                              <span className="font-serif text-lg font-semibold text-navy-900">{g.code}</span>
                              {g.name && <span className="ml-2 text-sm text-muted">{g.name}</span>}
                              <span className="block text-[13px] text-muted">
                                {[
                                  g.regional.length ? `${g.regional.length} regional` : null,
                                  g.campuses.length ? `${g.campuses.reduce((n, c) => n + c.leaders.length, 0)} campus · ${g.campuses.length} ${g.campuses.length === 1 ? "institution" : "institutions"}` : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </span>
                            <ChevronDown className={`size-5 flex-none text-muted transition-transform ${rOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                          </button>
                          {rOpen && (
                            <div className="flex flex-col gap-4 border-t border-line px-4 py-4">
                              {g.regional.length > 0 && (
                                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                  {g.regional.map((r, i) => (
                                    <Person key={`${r.source}-${r.id}-${i}`} r={r} />
                                  ))}
                                </ul>
                              )}
                              {g.campuses.length > 0 && (
                                <div className="flex flex-col gap-2">
                                  <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-gold-700">Campus leaders</p>
                                  {g.campuses.map((c) => {
                                    const ck = `${rk}-${c.name}`;
                                    const cOpen = openParts.has(ck);
                                    return (
                                      <div key={c.name} className="rounded-md border border-line bg-white">
                                        <button
                                          type="button"
                                          onClick={() => togglePart(ck)}
                                          aria-expanded={cOpen}
                                          className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left"
                                        >
                                          <span className="min-w-0 font-semibold text-navy-900">
                                            {c.name}
                                            <span className="ml-2 text-[13px] font-normal text-muted">
                                              {c.leaders.length} {c.leaders.length === 1 ? "leader" : "leaders"}
                                            </span>
                                          </span>
                                          <ChevronDown className={`size-4 flex-none text-muted transition-transform ${cOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                                        </button>
                                        {cOpen && (
                                          <ul className="grid gap-3 border-t border-line p-3 sm:grid-cols-2 lg:grid-cols-3">
                                            {c.leaders.map((r, i) => (
                                              <Person key={`${r.source}-${r.id}-${i}`} r={r} />
                                            ))}
                                          </ul>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        ))}
      </div>

      {years.length > 0 && (
        <p className="mt-12 text-sm text-muted">
          Served as an MSAK leader and not listed? Add your past positions under{" "}
          <Link to="/app/past-leadership#past-leadership">Past leadership</Link> in the member portal.
        </p>
      )}
    </div>
  );
}
