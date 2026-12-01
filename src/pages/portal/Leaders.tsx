import { useCallback, useEffect, useState } from "react";
import { useLive } from "../../lib/live";
import { currentTermYear, pastTermYears, requestableTerms, termEnd, termLabel, termRange, termText } from "../../lib/terms";
import { Navigate, useSearchParams } from "react-router";
import { ChevronDown, Eye, EyeOff, Phone } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { usePortal } from "../../lib/portal";
import { formatDate, levelLabel, timeAgo } from "../../lib/format";
import type { LeaderRoleWithPerson, PastRole } from "../../lib/types";
import { formatDay, roleState, type RoleState } from "../../lib/academic";
import { Alert, EmptyState, PageHeader, Spinner, StatusBadge } from "../../components/ui";
import { PastLeadersBoard } from "../../components/PastLeadership";
import { PastForm } from "../../components/ManageMember";
import { useMe } from "../../lib/auth";
import { pastLeadersPublic } from "../../lib/pastLeadersSetting";

type Tab = "waiting" | "active" | "rejected" | "ended";
const tabs: { id: Tab; label: string; states: RoleState[] }[] = [
  { id: "waiting", label: "Waiting", states: ["pending", "renewal"] },
  { id: "active", label: "Active leaders", states: ["active"] },
  { id: "rejected", label: "Declined", states: ["rejected"] },
  // shown under Past leaders: terms that ended, and roles revoked or stepped down from
  { id: "ended", label: "Ended terms", states: ["expired", "revoked"] },
];

/**
 * Leader verification.
 * Admins and national leaders: every level. Regional leaders: campus leaders in their association.
 */
export function LeadersPage() {
  const { lookup, perms } = usePortal();
  const me = useMe();
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "past" ? "past" : "current";
  const [rows, setRows] = useState<LeaderRoleWithPerson[] | null>(null);
  const [past, setPast] = useState<PastRole[] | null>(null);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [tab, setTab] = useState<Tab>("waiting");
  const [error, setError] = useState<string | null>(null);
  const [approveTerm, setApproveTerm] = useState<Record<string, number>>({});
  const nextTerm = (r: LeaderRoleWithPerson) => Math.max((r.term_year ?? currentTermYear(r.level)) + 1, currentTermYear(r.level));
  /** Terms a reviewer can approve: the one asked for, plus the current and next. */
  const termOptions = (r: LeaderRoleWithPerson) =>
    [...new Set([...(r.term_year != null ? [r.term_year] : []), ...requestableTerms(r.level).map((t) => t.year)])].sort();
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    api
      .listLeaderRoles()
      .then(setRows)
      .catch((e) => setError(errorMessage(e)));
    // past leadership this reviewer can see (not their own), with names
    Promise.all([api.listPastRoles(), api.listMembers().catch(() => [])])
      .then(([p, members]) => {
        setPast(p.filter((r) => r.user_id !== me.userId));
        setNames(new Map(members.map((m) => [m.id, m.full_name])));
      })
      .catch(() => setPast([]));
  }, [me.userId]);
  useEffect(() => {
    document.title = "Leaders — MSAK";
    load();
  }, [load]);
  useLive(["leader_roles", "past_roles", "profiles", "site_settings"], load);

  const [openPeople, setOpenPeople] = useState<Set<string>>(new Set());
  const [pastTab, setPastTab] = useState<"ended" | "added">("ended");
  // bulk approve: tick several waiting requests and approve them together
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState<string | null>(null);
  if (!perms.canReviewLeaders) return <Navigate to="/app" replace />;

  /** A waiting request that can go in a bulk approval: not your own, and its term is known. */
  const bulkable = (r: LeaderRoleWithPerson) =>
    r.user_id !== me.userId &&
    (roleState(r) === "renewal" || (roleState(r) === "pending" && (approveTerm[r.id] ?? r.term_year) != null));
  const togglePick = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  async function approvePicked(list: LeaderRoleWithPerson[]) {
    if (list.length === 0) return;
    const people = new Set(list.map((r) => r.user_id)).size;
    if (!confirm(`Approve ${list.length} ${list.length === 1 ? "request" : "requests"} (${people} ${people === 1 ? "person" : "people"})?`)) return;
    const note = prompt("Optional note for all of them (how you verified):");
    if (note === null) return;
    setError(null);
    const failed: string[] = [];
    let done = 0;
    for (const r of list) {
      setBulkBusy(`Approving ${done + 1} of ${list.length}…`);
      try {
        await api.reviewLeaderRole(
          r.id,
          true,
          note.trim() || undefined,
          roleState(r) === "pending" ? (approveTerm[r.id] ?? r.term_year ?? undefined) : undefined,
        );
      } catch (e) {
        failed.push(`${r.person?.full_name ?? "Member"} (${r.position}): ${errorMessage(e)}`);
      }
      done++;
    }
    setBulkBusy(null);
    setPicked(new Set());
    if (failed.length) setError(`Some couldn't be approved — ${failed.join("; ")}`);
    load();
  }

  async function act(id: string, fn: () => Promise<void>) {
    setBusyId(id);
    setError(null);
    try {
      await fn();
      load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  const inTab = (t: Tab) => (r: LeaderRoleWithPerson) => tabs.find((x) => x.id === t)!.states.includes(roleState(r));
  const listTab: Tab = view === "past" ? "ended" : tab;
  const shown = (rows ?? []).filter(inTab(listTab));
  // one card per person; their roles listed newest term first
  const people = (() => {
    const byPerson = new Map<string, { person: { key: string; name: string; institutionId: number | null; phone: string | null }; roles: LeaderRoleWithPerson[] }>();
    for (const r of shown) {
      const key = r.user_id;
      const g = byPerson.get(key) ?? {
        person: { key, name: r.person?.full_name ?? "Member", institutionId: r.person?.institution_id ?? null, phone: r.person?.phone ?? null },
        roles: [],
      };
      g.roles.push(r);
      byPerson.set(key, g);
    }
    const rank = { national: 1, regional: 2, institutional: 3 } as const;
    const latestFirst = (a: LeaderRoleWithPerson, b: LeaderRoleWithPerson) =>
      (b.term_year ?? 0) - (a.term_year ?? 0) || rank[a.level] - rank[b.level] || b.requested_at.localeCompare(a.requested_at);
    return [...byPerson.values()].map((g) => ({ ...g, roles: [...g.roles].sort(latestFirst) }));
  })();
  const count = (t: Tab) => (rows ?? []).filter(inTab(t)).length;

  return (
    <div>
      <PageHeader eyebrow={perms.isAdmin ? "Administration" : "Leader tools"} title="Leaders" />
      {/* Two categories, each with its own count */}
      <div role="tablist" aria-label="Category" className="mb-6 grid max-w-3xl gap-2 sm:grid-cols-2">
        {(
          [
            [
              "current",
              "Current leaders",
              (rows ?? []).filter((r) => ["active", "renewal"].includes(roleState(r))).length,
              "active",
              (rows ?? []).filter((r) => ["pending", "renewal"].includes(roleState(r))).length,
            ],
            [
              "past",
              "Past leaders",
              (rows ?? []).filter(inTab("ended")).length + (past ?? []).filter((r) => r.status === "confirmed").length,
              "served",
              (past ?? []).filter((r) => r.status === "pending").length,
            ],
          ] as const
        ).map(([id, label, total, totalWord, waiting]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setParams(id === "past" ? { view: "past" } : {}, { replace: true })}
            className={`flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-left ${
              view === id ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white text-navy-900 hover:border-line-strong"
            }`}
          >
            <span className="min-w-0">
              <span className="block font-semibold">{label}</span>
              <span className={`block text-[12px] ${view === id ? "text-navy-100" : "text-muted"}`}>
                {waiting > 0 ? `${waiting} waiting for you` : "Nothing waiting"}
              </span>
            </span>
            <span className="flex flex-none items-center gap-2">
              {waiting > 0 && (
                <span className="flex min-w-7 items-center justify-center rounded-full bg-gold-500 px-2 py-0.5 text-xs font-bold text-navy-950" aria-hidden="true">
                  {waiting}
                </span>
              )}
              <span className="flex flex-col items-end leading-none" aria-label={`${total} ${totalWord}`}>
                <span className="font-serif text-2xl font-bold">{total}</span>
                <span className={`mt-0.5 text-[11px] uppercase tracking-wide ${view === id ? "text-navy-100" : "text-muted"}`}>{totalWord}</span>
              </span>
            </span>
          </button>
        ))}
      </div>

      {view === "past" && perms.isAdmin && <PublicPageSwitch />}
      {view === "past" && (
        <div role="tablist" aria-label="Past leaders" className="mb-4 flex flex-wrap gap-1 rounded-md bg-[#f1eee5] p-1 sm:inline-flex">
          {(
            [
              ["ended", "Ended terms", (rows ?? []).filter(inTab("ended")).length],
              ["added", "Added past positions", (past ?? []).length],
            ] as const
          ).map(([id, label, n]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={pastTab === id}
              onClick={() => setPastTab(id)}
              className={`rounded px-3.5 py-2 text-sm font-semibold ${pastTab === id ? "bg-white text-navy-900 shadow-sm" : "text-muted"}`}
            >
              {label} <span className="ml-1 opacity-70">{n}</span>
            </button>
          ))}
        </div>
      )}
      {view === "past" && pastTab === "added" ? (
        past === null ? (
          <Spinner />
        ) : (
          <PastLeadersBoard
            rows={past}
            names={names}
            onChanged={load}
            adminEditor={
              perms.isAdmin ? (r, done, cancel) => <PastForm lookup={lookup} initial={r} onCancel={cancel} onSaved={done} /> : undefined
            }
          />
        )
      ) : (
      <>
      {view === "current" && (
      <div role="tablist" aria-label="Status" className="mb-4 flex flex-wrap gap-1 rounded-md bg-[#f1eee5] p-1 sm:inline-flex">
        {tabs.filter((t) => t.id !== "ended").map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded px-3.5 py-2 text-sm font-semibold ${tab === t.id ? "bg-white text-navy-900 shadow-sm" : "text-muted"}`}
          >
            {t.label} <span className="ml-1 opacity-70">{count(t.id)}</span>
          </button>
        ))}
      </div>
      )}

      {error && (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      {listTab === "waiting" &&
        (() => {
          const eligible = shown.filter(bulkable);
          if (eligible.length < 2) return null;
          const chosen = eligible.filter((r) => picked.has(r.id));
          const notReady = shown.filter((r) => r.user_id !== me.userId && !bulkable(r)).length;
          return (
            <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-gold-500 bg-gold-50 px-4 py-3 text-sm">
              <label className="flex items-center gap-2 font-semibold text-navy-900">
                <input
                  type="checkbox"
                  className="size-4 accent-navy-900"
                  checked={chosen.length === eligible.length}
                  ref={(el) => {
                    if (el) el.indeterminate = chosen.length > 0 && chosen.length < eligible.length;
                  }}
                  onChange={(e) => setPicked(e.target.checked ? new Set(eligible.map((r) => r.id)) : new Set())}
                />
                Select all
              </label>
              <span className="text-muted">
                {chosen.length} of {eligible.length} selected
                {notReady > 0 && ` · ${notReady} without a term (pick it first)`}
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm ml-auto"
                disabled={chosen.length === 0 || bulkBusy !== null}
                onClick={() => void approvePicked(chosen)}
              >
                {bulkBusy ?? `Approve selected (${chosen.length})`}
              </button>
            </div>
          );
        })()}

      {rows === null ? (
        <Spinner />
      ) : shown.length === 0 ? (
        <EmptyState title={listTab === "waiting" ? "No requests waiting" : "Nothing here"} />
      ) : (
        <ul className="card divide-y divide-[#efebe0]">
          {people.map(({ person, roles: list }) => {
            const [latest, ...older] = list;
            const isOpen = openPeople.has(person.key);
            const roleRow = (r: LeaderRoleWithPerson, first: boolean) => (
              <div key={r.id} className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${first ? "" : "border-t border-line pt-3"}`}>
                <div className="min-w-0">
                <p className="text-sm text-body">
                  {listTab === "waiting" && bulkable(r) && (
                    <input
                      type="checkbox"
                      className="mr-2 size-4 align-[-3px] accent-navy-900"
                      checked={picked.has(r.id)}
                      onChange={() => togglePick(r.id)}
                      aria-label={`Select ${r.person?.full_name ?? "this request"} — ${r.position}`}
                    />
                  )}
                  <strong>{levelLabel[r.level]}</strong> · {r.position} ·{" "}
                  {r.level === "institutional"
                    ? lookup.institution(r.institution_id)?.name
                    : r.level === "regional"
                      ? lookup.association(r.association_id)?.code
                      : "National"}
                </p>
                <p className="mt-0.5 text-[13px] text-muted">
                  <span>
                    {roleState(r) === "pending"
                      ? `requested ${timeAgo(r.requested_at)}`
                      : roleState(r) === "renewal"
                        ? `renewal requested ${timeAgo(r.renewal_requested_at!)} · current term ends ${formatDay(r.term_ends_on)}`
                        : r.status === "approved"
                          ? `${roleState(r) === "expired" ? "term ended" : "term ends"} ${formatDay(r.term_ends_on)}`
                          : `${r.status} ${r.reviewed_at ? formatDate(r.reviewed_at) : ""}`}
                  </span>
                </p>
                <p className="mt-0.5 text-[13px] text-body">
                  {roleState(r) === "pending" ? (
                    r.term_year != null ? (
                      <>
                        Term asked for: <strong className="text-navy-900">{termText(r.level, r.term_year)}</strong>
                      </>
                    ) : (
                      <span className="font-semibold text-gold-800">Term not chosen — pick it below before approving.</span>
                    )
                  ) : roleState(r) === "renewal" ? (
                    <>
                      Renewal for <strong className="text-navy-900">{termText(r.level, nextTerm(r))}</strong>
                    </>
                  ) : r.status === "approved" ? (
                    <>Term: {termText(r.level, r.term_year)}</>
                  ) : null}
                </p>
                {r.review_note && <p className="mt-1 text-[13px] italic text-muted">“{r.review_note}”</p>}
                {perms.isAdmin && r.hidden_by_admin && (
                  <p className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-gold-800">
                    <EyeOff className="size-3.5" aria-hidden="true" />
                    Hidden from the public Past leaders page
                  </p>
                )}
              </div>
              <div className="flex flex-none flex-wrap items-center gap-2">
                {roleState(r) === "renewal" && <span className="badge badge-pending self-center">Renewal</span>}
                {roleState(r) === "pending" && (
                  <select
                    className="input h-9 w-auto py-1 text-[13px]"
                    aria-label={`Term to approve for ${r.person?.full_name ?? "this member"}`}
                    value={approveTerm[r.id] ?? r.term_year ?? ""}
                    onChange={(e) => setApproveTerm({ ...approveTerm, [r.id]: Number(e.target.value) })}
                  >
                    {r.term_year == null && approveTerm[r.id] == null && <option value="">Choose term…</option>}
                    {termOptions(r).map((y) => (
                      <option key={y} value={y}>
                        {termLabel(y)} · {termRange(r.level, y)}
                      </option>
                    ))}
                  </select>
                )}
                {roleState(r) === "pending" || roleState(r) === "renewal" ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === r.id || (roleState(r) === "pending" && r.term_year == null && approveTerm[r.id] == null)}
                      onClick={() =>
                        act(r.id, () =>
                          api.reviewLeaderRole(
                            r.id,
                            true,
                            prompt("Optional note (how you verified):") ?? undefined,
                            roleState(r) === "pending" ? (approveTerm[r.id] ?? r.term_year ?? undefined) : undefined,
                          ),
                        )
                      }
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={busyId === r.id}
                      onClick={() => {
                        const note = prompt("Reason for declining (shown to the member):");
                        if (note === null) return;
                        void act(r.id, () => api.reviewLeaderRole(r.id, false, note));
                      }}
                    >
                      Decline
                    </button>
                  </>
                ) : null}
                {perms.isAdmin && (r.status === "approved" || r.status === "revoked") && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busyId === r.id}
                    title={r.hidden_by_admin ? "Hidden from the public Past leaders page" : "Shown on the public Past leaders page"}
                    onClick={() => void act(r.id, () => api.adminHideLeaderRole(r.id, !r.hidden_by_admin))}
                  >
                    {r.hidden_by_admin ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
                    {r.hidden_by_admin ? "Show on public" : "Hide from public"}
                  </button>
                )}
                {perms.isAdmin && r.status === "approved" && (
                  <label className="flex items-center gap-1.5 text-[13px] text-muted">
                    Term
                    <select
                      className="input h-9 w-auto py-1 text-[13px]"
                      aria-label={`Term for ${r.person?.full_name ?? "this leader"} (${r.position})`}
                      value={r.term_year ?? ""}
                      disabled={busyId === r.id}
                      onChange={(e) => {
                        const y = Number(e.target.value);
                        if (!confirm(`Change the term of ${r.position} to ${termText(r.level, y)}? This corrects the term; it doesn't add a year served.`)) return;
                        void act(r.id, () =>
                          api.adminUpdateRole(r.id, {
                            level: r.level,
                            position: r.position,
                            association_id: r.association_id,
                            institution_id: r.institution_id,
                            status: "approved",
                            term_ends_on: termEnd(r.level, y),
                          }),
                        );
                      }}
                    >
                      {r.term_year == null && <option value="">Choose…</option>}
                      {pastTermYears(currentTermYear(r.level) + 1, r.term_year).map((y) => (
                        <option key={y} value={y}>
                          {termLabel(y)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {roleState(r) === "pending" || roleState(r) === "renewal" ? null : roleState(r) === "active" ? (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busyId === r.id}
                    onClick={() => {
                      const note = prompt("Reason for revoking this role:");
                      if (note === null) return;
                      void act(r.id, () => api.revokeLeaderRole(r.id, note));
                    }}
                  >
                    Revoke
                  </button>
                ) : (
                  <StatusBadge status={roleState(r)} />
                )}
              </div>
              </div>
            );
            return (
              <li key={person.key} className="flex flex-col gap-3 px-5 py-4">
                <div>
                  <p className="font-bold text-navy-900">{person.name}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-muted">
                    <span>Studies at {lookup.placeLabel(person.institutionId)}</span>
                    {person.phone && (
                      <a href={`tel:${person.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1">
                        <Phone className="size-3.5" aria-hidden="true" />
                        {person.phone}
                      </a>
                    )}
                  </p>
                </div>
                {roleRow(latest, true)}
                {older.length > 0 && (
                  <>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 self-start text-[13px] font-semibold text-gold-800"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenPeople((prev) => {
                          const next = new Set(prev);
                          if (next.has(person.key)) next.delete(person.key);
                          else next.add(person.key);
                          return next;
                        })
                      }
                    >
                      <ChevronDown className={`size-4 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                      {isOpen ? "Hide" : "Show"} {older.length} more {older.length === 1 ? "role" : "roles"}
                    </button>
                    {isOpen && <div className="flex flex-col gap-3 rounded-md bg-paper p-3">{older.map((r) => roleRow(r, false))}</div>}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      </>
      )}
    </div>
  );
}

/** Administrators: switch the public Past leaders page on or off. */
function PublicPageSwitch() {
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void pastLeadersPublic(true).then(setOn);
  }, []);
  if (on === null) return null;
  async function flip() {
    setBusy(true);
    setError(null);
    try {
      await api.setPastLeadersPublic(!on);
      setOn(await pastLeadersPublic(true));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-4 py-3">
      <div>
        <p className="font-semibold text-navy-900">
          Public Past leaders page: <span className={on ? "text-success" : "text-danger"}>{on ? "On" : "Off"}</span>
        </p>
        <p className="text-[13px] text-muted">
          {on ? "Visible at /past-leaders, linked from “Our story” and the footer." : "Hidden from the public website; the links are removed too."}
        </p>
        {error && <p className="field-error">{error}</p>}
      </div>
      <button type="button" className={on ? "btn btn-outline btn-sm" : "btn btn-primary btn-sm"} onClick={() => void flip()} disabled={busy}>
        {busy ? "Saving…" : on ? "Turn off" : "Turn on"}
      </button>
    </div>
  );
}
