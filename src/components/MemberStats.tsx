import { useCallback, useEffect, useState, type ReactNode } from "react";
import { BadgeCheck, Building2, MapPin, Users } from "lucide-react";
import { api } from "../lib/api";
import { useLive } from "../lib/live";
import type { MemberStats } from "../lib/types";

/* Same validated colours as the admin dashboard (colour-blind safe, 3:1 contrast on the light surface). */
const STUDENT = "#3B5FB0";
const ALUMNI = "#A97C2E";

const monthLabel = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("en-KE", { month: "short" });
/** "Jomo Kenyatta University … (JKUAT)" → "JKUAT"; keeps the real name when the brackets aren't an abbreviation. */
const shortName = (name: string) => {
  const m = name.match(/\(([^),]{2,12})\)\s*$/);
  const base = name.replace(/\s*\([^)]*\)\s*$/, "");
  return m ? m[1] : base.length > 34 ? `${base.slice(0, 32)}…` : base;
};
const fmt = (n: number) => n.toLocaleString("en-KE");
const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;

/** "MSAK in numbers": counts and charts for every member. No names, no contact details. */
export function MemberStatsPanel() {
  const [data, setData] = useState<MemberStats | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    api
      .memberStats()
      .then((d) => {
        setData(d);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);
  useLive(["profiles", "leader_roles", "churches"], load);

  // statistics are a bonus: if they can't load (e.g. offline), the rest of Overview carries on
  if (failed || !data) return null;

  const t = data.totals;
  const leaders = data.leaders.national + data.leaders.regional + data.leaders.institutional;
  const maxRegion = Math.max(1, ...data.by_association.map((r) => r.members));
  const maxMonth = Math.max(1, ...data.monthly.map((m) => m.count));
  const joinedYear = data.monthly.reduce((n, m) => n + m.count, 0);
  const maxTop = Math.max(1, ...data.top_campuses.map((c) => c.members));
  const myCode = data.my_region?.code;
  const mc = data.my_campus;

  return (
    <section aria-labelledby="stats-h" className="flex flex-col gap-5">
      <h2 id="stats-h" className="font-serif text-2xl font-semibold text-navy-900">
        MSAK in numbers
      </h2>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={<Users />} label="Members" value={t.members} note={`${fmt(t.students)} students · ${fmt(t.alumni)} alumni`} />
        <Tile icon={<Building2 />} label="Campuses" value={t.campuses} note="with MSAK members" />
        <Tile icon={<MapPin />} label="Churches on the map" value={t.churches} note={`${fmt(t.churches_confirmed)} pins confirmed on site`} />
        <Tile
          icon={<BadgeCheck />}
          label="Serving leaders"
          value={leaders}
          note={`${data.leaders.national} national · ${data.leaders.regional} regional · ${data.leaders.institutional} campus`}
        />
      </ul>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* members per region: horizontal bars, your region in gold */}
        <Card id="reg-h" title="Members per region" sub={myCode ? `Your region, ${myCode}, is in gold` : undefined}>
          <ul className="flex flex-col gap-2.5">
            {data.by_association.map((r) => {
              const mine = r.code === myCode;
              return (
                <li key={r.code} className="grid grid-cols-[4.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm" title={`${r.name}: ${r.members} ${r.members === 1 ? "member" : "members"}`}>
                  <span className={`font-semibold ${mine ? "text-gold-800" : "text-navy-900"}`}>{r.code}</span>
                  <span className="h-3 rounded-r bg-line">
                    <span
                      className="block h-3 rounded-r"
                      style={{ width: `${(r.members / maxRegion) * 100}%`, minWidth: r.members ? 4 : 0, background: mine ? "var(--color-gold-500)" : "var(--chart-bar, var(--color-navy-800))" }}
                    />
                  </span>
                  <span className="text-right tabular-nums text-body">{r.members}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        {/* growth: columns per month */}
        <Card id="grow-h" title="New members per month" sub={`${fmt(joinedYear)} joined in the last 12 months`}>
          <Columns items={data.monthly.map((m) => ({ key: m.month, label: monthLabel(m.month), value: m.count, tip: `${monthLabel(m.month)}: ${m.count}` }))} max={maxMonth} />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* top campuses */}
        <Card id="top-h" title="Top campuses" sub="Most members" className="lg:col-span-1">
          <ol className="flex flex-col gap-2.5">
            {data.top_campuses.map((c, i) => {
              const mine = mc?.name === c.name;
              return (
                <li key={c.name} className="text-sm" title={`${c.name} (${c.association ?? ""}): ${c.members} ${c.members === 1 ? "member" : "members"}`}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`min-w-0 truncate ${mine ? "font-semibold text-gold-800" : "text-navy-900"}`}>
                      <span className="mr-1.5 tabular-nums text-muted">{i + 1}.</span>
                      {shortName(c.name)}
                      {c.association && <span className="ml-1 text-[12px] text-muted">{c.association}</span>}
                    </span>
                    <span className="flex-none tabular-nums text-body">{c.members}</span>
                  </div>
                  <span className="mt-1 block h-1.5 rounded-r bg-line">
                    <span className="block h-1.5 rounded-r" style={{ width: `${(c.members / maxTop) * 100}%`, background: mine ? "var(--color-gold-500)" : "var(--chart-bar, var(--color-navy-800))" }} />
                  </span>
                </li>
              );
            })}
          </ol>
        </Card>

        {/* your campus */}
        {mc && (
          <Card id="camp-h" title="Your campus" sub={mc.name}>
            <p className="font-serif text-3xl font-semibold tabular-nums text-navy-900">
              {mc.members} <span className="font-sans text-sm font-normal text-muted">{mc.members === 1 ? "member" : "members"}</span>
            </p>
            {mc.rank_in_region != null && myCode && (
              <p className="text-sm text-body">
                {ordinal(mc.rank_in_region)} of {mc.campuses_in_region} {mc.campuses_in_region === 1 ? "campus" : "campuses"} in {myCode}
              </p>
            )}
            {mc.members > 0 && (
              <div className="mt-3">
                <div className="flex h-3 overflow-hidden rounded" role="img" aria-label={`${mc.students} students and ${mc.alumni} alumni`}>
                  {mc.students > 0 && <span style={{ width: `${(mc.students / mc.members) * 100}%`, background: STUDENT }} />}
                  {mc.students > 0 && mc.alumni > 0 && <span className="w-0.5 bg-white" />}
                  {mc.alumni > 0 && <span style={{ width: `${(mc.alumni / mc.members) * 100}%`, background: ALUMNI }} />}
                </div>
                <p className="mt-1.5 flex gap-4 text-[13px] text-body">
                  <Legend color={STUDENT}>{mc.students} students</Legend>
                  <Legend color={ALUMNI}>{mc.alumni} alumni</Legend>
                </p>
              </div>
            )}
            {mc.by_year.length > 0 && (
              <div className="mt-4">
                <p className="mb-1 text-[13px] font-semibold text-navy-900">Students by year of study</p>
                <Columns
                  small
                  items={mc.by_year.map((y) => ({ key: String(y.year), label: `Yr ${y.year}`, value: y.count, tip: `Year ${y.year}: ${y.count}` }))}
                  max={Math.max(1, ...mc.by_year.map((y) => y.count))}
                />
              </div>
            )}
          </Card>
        )}

        {/* your region */}
        {data.my_region && (
          <Card id="myreg-h" title="Your region" sub={data.my_region.name}>
            <dl className="grid grid-cols-3 gap-2 text-center">
              {(
                [
                  ["Members", data.my_region.members],
                  ["Campuses", data.my_region.campuses],
                  ["Churches", data.my_region.churches],
                ] as const
              ).map(([label, n]) => (
                <div key={label} className="rounded-md bg-paper p-3">
                  <dd className="font-serif text-2xl font-semibold tabular-nums text-navy-900">{n}</dd>
                  <dt className="text-[12px] text-muted">{label}</dt>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-body">
              {data.my_region.code} is {ordinal(data.my_region.rank)} of {data.my_region.regions} regions by members.
            </p>
          </Card>
        )}
      </div>
    </section>
  );
}

function Tile({ icon, label, value, note }: { icon: ReactNode; label: string; value: number; note: string }) {
  return (
    <li className="card flex flex-col gap-1 p-4">
      <span className="flex items-center gap-2 text-[13px] text-muted [&_svg]:size-4 [&_svg]:text-gold-700">
        {icon}
        {label}
      </span>
      <span className="font-serif text-3xl font-semibold tabular-nums text-navy-900">{fmt(value ?? 0)}</span>
      <span className="text-[12px] text-body">{note}</span>
    </li>
  );
}

function Card({ id, title, sub, children, className = "" }: { id: string; title: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`card p-5 ${className}`}>
      <h3 id={id} className="font-serif text-lg font-semibold text-navy-900">
        {title}
      </h3>
      {sub && <p className="mb-4 text-[13px] text-muted">{sub}</p>}
      {!sub && <div className="mb-4" />}
      {children}
    </section>
  );
}

function Legend({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-2.5 rounded-sm" style={{ background: color }} aria-hidden="true" />
      {children}
    </span>
  );
}

/** Simple column chart with values on hover; the number is shown above each non-empty column. */
function Columns({ items, max, small }: { items: { key: string; label: string; value: number; tip: string }[]; max: number; small?: boolean }) {
  return (
    <div>
      <div className={`flex items-end gap-1.5 border-b border-line ${small ? "h-24" : "h-36"}`} role="img" aria-label={items.map((i) => i.tip).join(", ")}>
        {items.map((i) => (
          <div key={i.key} className="group relative flex h-full flex-1 flex-col items-center justify-end">
            <span className="pointer-events-none absolute -top-1 z-10 hidden -translate-y-full whitespace-nowrap rounded bg-navy-900 px-2 py-1 text-[12px] text-white group-hover:block">
              {i.tip}
            </span>
            {i.value > 0 && <span className="mb-0.5 text-[11px] tabular-nums text-body">{i.value}</span>}
            <div
              className="w-full max-w-7 rounded-t group-hover:opacity-80"
              style={{ height: `${(i.value / max) * 78}%`, minHeight: i.value > 0 ? 3 : 0, background: "var(--chart-bar, var(--color-navy-800))" }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5">
        {items.map((i) => (
          <span key={i.key} className="flex-1 truncate text-center text-[11px] text-muted">
            {i.label}
          </span>
        ))}
      </div>
    </div>
  );
}
