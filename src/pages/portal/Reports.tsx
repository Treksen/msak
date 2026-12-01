import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import { ChevronDown, Download, FileText } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { useMe } from "../../lib/auth";
import { usePortal } from "../../lib/portal";
import { useLive } from "../../lib/live";
import { formatDay, isAlumni, isRoleActive, kenyaToday } from "../../lib/academic";
import { levelLabel } from "../../lib/format";
import { termLabel, termText } from "../../lib/terms";
import { downloadWorkbook, type Sheet } from "../../lib/xlsx";
import type { LeaderRole, MemberRow } from "../../lib/types";
import { Alert, PageHeader, Spinner } from "../../components/ui";

type Leader = { role: LeaderRole; name: string; phone: string };
type Counts = { members: number; confirmed: number; waiting: number; students: number; alumni: number; male: number; female: number; new30: number };
type CampusRow = Counts & { id: number; name: string; county: string; assocId: number | null; assoc: string; leaders: Leader[] };
type RegionRow = Counts & {
  id: number;
  code: string;
  name: string;
  campuses: number;
  withMembers: number;
  withLeader: number;
  regional: Leader[];
  list: CampusRow[];
};

const COUNT_KEYS = ["members", "confirmed", "waiting", "students", "alumni", "male", "female", "new30"] as const;
const zero = (): Counts => ({ members: 0, confirmed: 0, waiting: 0, students: 0, alumni: 0, male: 0, female: 0, new30: 0 });
/** add only the counts (a region row also has a name, leaders and its campus list, which must not be touched) */
const add = (a: Counts, b: Counts) => COUNT_KEYS.forEach((k) => (a[k] += b[k]));
const leaderText = (l: Leader) => `${l.name} (${l.role.position})`;
/** "2026-11" in Kenyan time */
const monthOf = (iso: string) => new Date(Date.parse(iso) + 3 * 3_600_000).toISOString().slice(0, 7);
const monthLabel = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("en-KE", { month: "short", year: "2-digit" });

/**
 * Leadership reports: members and leaders per region and campus, campuses without a leader, terms ending soon,
 * new members per month, for the whole country. Only the owner can open it.
 */
export function ReportsPage() {
  const me = useMe();
  const { lookup } = usePortal();
  const [rows, setRows] = useState<MemberRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [pdfBusy, setPdfBusy] = useState(false);

  // owner only: other administrators and leaders don't see this page or its menu link
  const allowed = !!me.isOwner;
  const load = useCallback(() => {
    api
      .listMembers()
      .then(setRows)
      .catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(() => {
    document.title = "Leadership reports — MSAK";
    if (allowed) load();
  }, [allowed, load]);
  useLive(["profiles", "leader_roles"], load);

  // associations this person reports on
  const scope = useMemo(() => lookup.associations.map((a) => a.id), [lookup]);

  const report = useMemo(() => {
    if (!rows) return null;
    const today = kenyaToday();
    const since30 = Date.now() - 30 * 86_400_000;
    const people = rows.filter((m) => m.verification !== "declined");
    const leaders: Leader[] = people.flatMap((m) => m.roles.filter(isRoleActive).map((role) => ({ role, name: m.full_name, phone: m.phone })));

    // campuses
    const campus = new Map<number, CampusRow>();
    const campusRow = (id: number): CampusRow => {
      let c = campus.get(id);
      if (!c) {
        const a = lookup.associationOfInstitution(id);
        c = {
          ...zero(),
          id,
          name: lookup.institution(id)?.name ?? "Unknown campus",
          county: lookup.countyOfInstitution(id)?.name ?? "",
          assocId: a?.id ?? null,
          assoc: a?.code ?? "",
          leaders: [],
        };
        campus.set(id, c);
      }
      return c;
    };
    for (const m of people) {
      const c = campusRow(m.institution_id);
      c.members++;
      if (m.verification === "verified") c.confirmed++;
      else c.waiting++;
      if (isAlumni(m)) c.alumni++;
      else c.students++;
      if (m.gender === "Male") c.male++;
      if (m.gender === "Female") c.female++;
      if (Date.parse(m.created_at) >= since30) c.new30++;
    }
    for (const l of leaders) if (l.role.level === "institutional" && l.role.institution_id != null) campusRow(l.role.institution_id).leaders.push(l);

    // regions
    const regions: RegionRow[] = scope
      .map((id) => lookup.association(id))
      .filter((a): a is NonNullable<typeof a> => !!a)
      .map((a) => {
        const list = [...campus.values()].filter((c) => c.assocId === a.id).sort((x, y) => y.members - x.members || x.name.localeCompare(y.name));
        const r: RegionRow = {
          ...zero(),
          id: a.id,
          code: a.code,
          name: a.name,
          campuses: lookup.institutionsInAssociation(a.id).length,
          withMembers: list.filter((c) => c.members > 0).length,
          withLeader: list.filter((c) => c.leaders.length > 0).length,
          regional: leaders.filter((l) => l.role.level === "regional" && l.role.association_id === a.id),
          list,
        };
        list.forEach((c) => add(r, c));
        return r;
      });
    const total = zero();
    regions.forEach((r) => add(total, r));
    const inScope = new Set(scope);
    const scopedLeaders = leaders.filter((l) =>
      l.role.level === "national"
        ? true
        : l.role.level === "regional"
          ? inScope.has(l.role.association_id!)
          : inScope.has(lookup.associationOfInstitution(l.role.institution_id)?.id ?? -1),
    );
    const noLeader = regions.flatMap((r) => r.list.filter((c) => c.members > 0 && c.leaders.length === 0)).sort((a, b) => b.members - a.members);
    const soon = new Date(Date.parse(`${today}T12:00:00Z`) + 60 * 86_400_000).toISOString().slice(0, 10);
    const ending = scopedLeaders
      .filter((l) => l.role.term_ends_on && l.role.term_ends_on <= soon)
      .sort((a, b) => (a.role.term_ends_on ?? "").localeCompare(b.role.term_ends_on ?? ""));

    // new members per month, last 12 months
    const months: string[] = [];
    const d = new Date(`${today.slice(0, 7)}-15T12:00:00Z`);
    for (let i = 11; i >= 0; i--) {
      const x = new Date(d);
      x.setUTCMonth(d.getUTCMonth() - i);
      months.push(x.toISOString().slice(0, 7));
    }
    const scopedPeople = people.filter((m) => inScope.has(lookup.associationOfInstitution(m.institution_id)?.id ?? -1));
    const joins = months.map((m) => ({ month: m, count: scopedPeople.filter((p) => monthOf(p.created_at) === m).length }));

    return {
      regions,
      total,
      leaders: scopedLeaders,
      byLevel: {
        national: scopedLeaders.filter((l) => l.role.level === "national").length,
        regional: scopedLeaders.filter((l) => l.role.level === "regional").length,
        institutional: scopedLeaders.filter((l) => l.role.level === "institutional").length,
      },
      noLeader,
      ending,
      joins,
      withMembers: regions.reduce((n, r) => n + r.withMembers, 0),
    };
  }, [rows, lookup, scope]);

  if (!allowed) return <Navigate to="/app" replace />;

  /** The structured PDF: cover, summary, growth, regions, campus detail, gaps, changeover, directory. No phone numbers. */
  async function exportPdf() {
    if (!report) return;
    setPdfBusy(true);
    try {
      const [{ buildLeadershipPdf }, crest] = await Promise.all([
        import("../../lib/reportPdf"), // loaded only when needed
        fetch("/icons/icon-192.png")
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .catch(() => null),
      ]);
      const where = (l: Leader) =>
        l.role.level === "national"
          ? "National"
          : l.role.level === "regional"
            ? lookup.association(l.role.association_id)?.code ?? ""
            : lookup.institution(l.role.institution_id)?.name ?? "";
      const rank = { national: 0, regional: 1, institutional: 2 } as const;
      const levelName = { national: "National", regional: "Regional", institutional: "Campus" } as const;
      const bytes = await buildLeadershipPdf(
        {
          made: new Date(),
          preparedBy: "the MSAK Administrator",
          totals: report.total,
          leaders: report.byLevel,
          campusesWithMembers: report.withMembers,
          months: report.joins.map((j) => ({ label: monthLabel(j.month), count: j.count })),
          regions: report.regions.map((g) => ({
            code: g.code,
            name: g.name,
            members: g.members,
            waiting: g.waiting,
            students: g.students,
            alumni: g.alumni,
            new30: g.new30,
            campusesWithMembers: g.withMembers,
            campusesTotal: g.campuses,
            noLeader: g.list.filter((c) => c.members > 0 && c.leaders.length === 0).length,
            regionalLeaders: g.regional.map(leaderText),
            campuses: g.list.map((c) => ({
              name: c.name,
              county: c.county,
              members: c.members,
              waiting: c.waiting,
              students: c.students,
              alumni: c.alumni,
              leaders: c.leaders.map(leaderText),
            })),
          })),
          noLeader: report.noLeader.map((c) => ({ name: c.name, county: c.county, assoc: c.assoc, members: c.members })),
          ending: report.ending.map((l) => ({
            name: l.name,
            level: levelName[l.role.level],
            position: l.role.position,
            where: where(l),
            ends: formatDay(l.role.term_ends_on),
            renewal: !!l.role.renewal_requested_at,
          })),
          directory: report.leaders
            .slice()
            .sort((a, b) => rank[a.role.level] - rank[b.role.level] || a.name.localeCompare(b.name))
            .map((l) => ({
              name: l.name,
              level: levelName[l.role.level],
              position: l.role.position,
              where: where(l),
              term: l.role.term_year != null ? termLabel(l.role.term_year) : "Not chosen",
            })),
        },
        crest,
      );
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `MSAK-leadership-report-${kenyaToday()}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      setError(`The PDF couldn't be made: ${errorMessage(e)}`);
    } finally {
      setPdfBusy(false);
    }
  }

  function exportExcel() {
    if (!report) return;
    const made = new Date();
    const t = report.total;
    const campusRows = (list: CampusRow[]) =>
      list.map((c) => ({
        Campus: c.name,
        County: c.county,
        Association: c.assoc,
        Members: c.members,
        Confirmed: c.confirmed,
        Waiting: c.waiting,
        Students: c.students,
        Alumni: c.alumni,
        Male: c.male,
        Female: c.female,
        "New (30 days)": c.new30,
        "Campus leaders": c.leaders.map(leaderText).join("; "),
      }));
    const sheets: Sheet[] = [
      {
        name: "Summary",
        columns: ["Measure", "Value"],
        note: `MSAK leadership report · ${made.toLocaleString("en-KE")}`,
        rows: [
          { Measure: "Members (confirmed + waiting)", Value: t.members },
          { Measure: "Confirmed members", Value: t.confirmed },
          { Measure: "Waiting for confirmation", Value: t.waiting },
          { Measure: "Students", Value: t.students },
          { Measure: "Alumni", Value: t.alumni },
          { Measure: "New members, last 30 days", Value: t.new30 },
          { Measure: "Active national leaders", Value: report.byLevel.national },
          { Measure: "Active regional leaders", Value: report.byLevel.regional },
          { Measure: "Active campus leaders", Value: report.byLevel.institutional },
          { Measure: "Campuses with members", Value: report.withMembers },
          { Measure: "…of those, without a campus leader", Value: report.noLeader.length },
          { Measure: "Leaders whose term ends within 60 days", Value: report.ending.length },
        ],
      },
      {
        name: "By region",
        rows: report.regions.map((r) => ({
          Association: r.code,
          Name: r.name,
          Members: r.members,
          Confirmed: r.confirmed,
          Waiting: r.waiting,
          Students: r.students,
          Alumni: r.alumni,
          Male: r.male,
          Female: r.female,
          "New (30 days)": r.new30,
          "Campuses in directory": r.campuses,
          "Campuses with members": r.withMembers,
          "With a campus leader": r.withLeader,
          "Without a campus leader": r.withMembers - r.list.filter((c) => c.members > 0 && c.leaders.length > 0).length,
          "Regional leaders": r.regional.map(leaderText).join("; "),
        })),
      },
      { name: "By campus", rows: campusRows(report.regions.flatMap((r) => r.list)) },
      { name: "No campus leader", rows: campusRows(report.noLeader) },
      {
        name: "Active leaders",
        rows: report.leaders
          .slice()
          .sort((a, b) => a.role.level.localeCompare(b.role.level) || a.name.localeCompare(b.name))
          .map((l) => ({
            Name: l.name,
            Phone: l.phone,
            Level: levelLabel[l.role.level],
            Position: l.role.position,
            Where:
              l.role.level === "national"
                ? "National"
                : l.role.level === "regional"
                  ? lookup.association(l.role.association_id)?.code ?? ""
                  : lookup.placeLabel(l.role.institution_id),
            Term: termText(l.role.level, l.role.term_year ?? null),
            "Term ends": l.role.term_ends_on,
          })),
      },
      {
        name: "Terms ending soon",
        rows: report.ending.map((l) => ({
          Name: l.name,
          Phone: l.phone,
          Level: levelLabel[l.role.level],
          Position: l.role.position,
          Where: l.role.level === "institutional" ? lookup.placeLabel(l.role.institution_id) : lookup.association(l.role.association_id)?.code ?? "National",
          "Term ends": l.role.term_ends_on,
          "Renewal asked": l.role.renewal_requested_at ? "Yes" : "No",
        })),
      },
      { name: "New members by month", rows: report.joins.map((j) => ({ Month: monthLabel(j.month), "New members": j.count })) },
    ];
    downloadWorkbook(`MSAK-leadership-report-${kenyaToday()}.xlsx`, sheets);
  }

  const tiles = report
    ? [
        ["Members", report.total.members, `${report.total.confirmed} confirmed · ${report.total.waiting} waiting`],
        ["Students / alumni", `${report.total.students} / ${report.total.alumni}`, `${report.total.new30} joined in the last 30 days`],
        [
          "Active leaders",
          report.leaders.length,
          `${`${report.byLevel.national} national · `}${report.byLevel.regional} regional · ${report.byLevel.institutional} campus`,
        ],
        ["Campuses with members", report.withMembers, `${report.noLeader.length} without a campus leader`],
      ]
    : [];
  const maxJoin = report ? Math.max(1, ...report.joins.map((j) => j.count)) : 1;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Owner only" title="Leadership reports" />

      {error ? (
        <Alert tone="error">{error}</Alert>
      ) : !report ? (
        <Spinner />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <span className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={() => void exportPdf()} disabled={pdfBusy}>
                <FileText className="size-4" aria-hidden="true" />
                {pdfBusy ? "Making PDF…" : "Download PDF"}
              </button>
              <button type="button" className="btn btn-outline" onClick={exportExcel}>
                <Download className="size-4" aria-hidden="true" />
                Download Excel
              </button>
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tiles.map(([label, value, note]) => (
              <div key={label as string} className="card p-4">
                <dt className="text-[13px] text-muted">{label}</dt>
                <dd className="mt-1 font-serif text-2xl font-bold text-navy-900">{value}</dd>
                <dd className="mt-0.5 text-[12px] text-body">{note}</dd>
              </div>
            ))}
          </dl>

          {/* New members per month */}
          <section aria-labelledby="joins-h" className="card p-5">
            <h2 id="joins-h" className="font-serif text-lg font-semibold text-navy-900">
              New members per month
            </h2>
            <p className="text-[13px] text-muted">Last 12 months, by date of sign-up</p>
            <div className="mt-4 flex h-40 items-end gap-1.5 border-b border-line" role="img" aria-label="Bar chart of new members per month; the same numbers are in the Excel download">
              {report.joins.map((j) => (
                <div key={j.month} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                  <span className="pointer-events-none absolute -top-1 z-10 hidden -translate-y-full whitespace-nowrap rounded bg-navy-900 px-2 py-1 text-[12px] text-white group-hover:block">
                    {monthLabel(j.month)}: {j.count}
                  </span>
                  {j.count > 0 && <span className="mb-1 text-[11px] text-body">{j.count}</span>}
                  <div
                    className="w-full max-w-7 rounded-t bg-navy-800 group-hover:bg-gold-600"
                    style={{ height: `${(j.count / maxJoin) * 82}%`, minHeight: j.count > 0 ? 3 : 0 }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-1.5">
              {report.joins.map((j, i) => (
                <span key={j.month} className="flex-1 text-center text-[11px] text-muted">
                  {i % 2 === report.joins.length % 2 ? monthLabel(j.month) : ""}
                </span>
              ))}
            </div>
          </section>

          {/* Regions, folding open to campuses */}
          <section aria-labelledby="regions-h" className="card overflow-hidden">
            <h2 id="regions-h" className="border-b border-line px-5 py-4 font-serif text-lg font-semibold text-navy-900">
              By region
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-paper text-[12px] uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Association</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Members</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Waiting</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Students</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Alumni</th>
                    <th className="px-3 py-2.5 text-right font-semibold">New 30d</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Campuses</th>
                    <th className="px-3 py-2.5 text-right font-semibold">No leader</th>
                    <th className="px-4 py-2.5 font-semibold">Regional leaders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efebe0]">
                  {report.regions.map((r) => {
                    const isOpen = open.has(r.id);
                    const gaps = r.list.filter((c) => c.members > 0 && c.leaders.length === 0).length;
                    return (
                      <RegionRows
                        key={r.id}
                        r={r}
                        gaps={gaps}
                        isOpen={isOpen}
                        toggle={() =>
                          setOpen((prev) => {
                            const next = new Set(prev);
                            if (next.has(r.id)) next.delete(r.id);
                            else next.add(r.id);
                            return next;
                          })
                        }
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section aria-labelledby="gap-h" className="card p-5">
              <h2 id="gap-h" className="font-serif text-lg font-semibold text-navy-900">
                Campuses without a campus leader ({report.noLeader.length})
              </h2>
              <p className="text-[13px] text-muted">Campuses that have members but no approved, current campus leader.</p>
              {report.noLeader.length === 0 ? (
                <p className="mt-3 text-sm text-body">Every campus with members has a leader.</p>
              ) : (
                <ul className="mt-3 divide-y divide-[#efebe0] text-sm">
                  {report.noLeader.slice(0, 40).map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-navy-900">{c.name}</span>
                        <span className="text-[12px] text-muted">
                          {c.county} · {c.assoc}
                        </span>
                      </span>
                      <span className="flex-none text-body">
                        {c.members} {c.members === 1 ? "member" : "members"}
                      </span>
                    </li>
                  ))}
                  {report.noLeader.length > 40 && <li className="py-2 text-muted">…and {report.noLeader.length - 40} more in the Excel download.</li>}
                </ul>
              )}
            </section>

            <section aria-labelledby="ending-h" className="card p-5">
              <h2 id="ending-h" className="font-serif text-lg font-semibold text-navy-900">
                Terms ending in the next 60 days ({report.ending.length})
              </h2>
              <p className="text-[13px] text-muted">They'll need a renewal, or a new leader, at the changeover.</p>
              {report.ending.length === 0 ? (
                <p className="mt-3 text-sm text-body">No terms end in the next 60 days.</p>
              ) : (
                <ul className="mt-3 divide-y divide-[#efebe0] text-sm">
                  {report.ending.slice(0, 40).map((l) => (
                    <li key={l.role.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-navy-900">{l.name}</span>
                        <span className="text-[12px] text-muted">
                          {levelLabel[l.role.level]} · {l.role.position} ·{" "}
                          {l.role.level === "institutional"
                            ? lookup.institution(l.role.institution_id)?.name
                            : l.role.level === "regional"
                              ? lookup.association(l.role.association_id)?.code
                              : "National"}
                        </span>
                      </span>
                      <span className="flex-none text-right text-[13px] text-body">
                        {formatDay(l.role.term_ends_on)}
                        {l.role.renewal_requested_at && <span className="block text-[12px] text-green-800">renewal asked</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function RegionRows({ r, gaps, isOpen, toggle }: { r: RegionRow; gaps: number; isOpen: boolean; toggle: () => void }) {
  const withMembers = r.list.filter((c) => c.members > 0);
  return (
    <>
      <tr className="cursor-pointer hover:bg-paper" onClick={toggle}>
        <td className="px-4 py-3">
          <button type="button" className="flex items-center gap-2 font-semibold text-navy-900" aria-expanded={isOpen} onClick={(e) => (e.stopPropagation(), toggle())}>
            <ChevronDown className={`size-4 transition-transform ${isOpen ? "" : "-rotate-90"}`} aria-hidden="true" />
            {r.code}
          </button>
        </td>
        <td className="px-3 py-3 text-right font-semibold text-navy-900">{r.members}</td>
        <td className="px-3 py-3 text-right">{r.waiting}</td>
        <td className="px-3 py-3 text-right">{r.students}</td>
        <td className="px-3 py-3 text-right">{r.alumni}</td>
        <td className="px-3 py-3 text-right">{r.new30}</td>
        <td className="px-3 py-3 text-right">
          {r.withMembers}
          <span className="text-muted"> / {r.campuses}</span>
        </td>
        <td className={`px-3 py-3 text-right ${gaps > 0 ? "font-semibold text-gold-800" : ""}`}>{gaps}</td>
        <td className="px-4 py-3 text-[13px]">{r.regional.length ? r.regional.map(leaderText).join(", ") : <span className="text-gold-800">None</span>}</td>
      </tr>
      {isOpen && (
        <tr>
          <td colSpan={9} className="bg-paper px-4 pb-4 pt-1">
            {withMembers.length === 0 ? (
              <p className="py-2 text-sm text-muted">No members in {r.code} yet.</p>
            ) : (
              <table className="w-full text-left text-[13px]">
                <thead className="text-[11px] uppercase tracking-wide text-muted">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Campus</th>
                    <th className="px-3 py-2 text-right font-semibold">Members</th>
                    <th className="px-3 py-2 text-right font-semibold">Waiting</th>
                    <th className="px-3 py-2 text-right font-semibold">Students</th>
                    <th className="px-3 py-2 text-right font-semibold">Alumni</th>
                    <th className="py-2 pl-3 font-semibold">Campus leaders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e6e1d3]">
                  {withMembers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 pr-3">
                        <span className="font-semibold text-navy-900">{c.name}</span>
                        <span className="block text-[12px] text-muted">{c.county}</span>
                      </td>
                      <td className="px-3 py-2 text-right">{c.members}</td>
                      <td className="px-3 py-2 text-right">{c.waiting}</td>
                      <td className="px-3 py-2 text-right">{c.students}</td>
                      <td className="px-3 py-2 text-right">{c.alumni}</td>
                      <td className="py-2 pl-3">{c.leaders.length ? c.leaders.map(leaderText).join(", ") : <span className="font-semibold text-gold-800">No leader</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
