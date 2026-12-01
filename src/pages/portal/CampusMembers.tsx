import { useEffect, useMemo, useState } from "react";
import { useLive } from "../../lib/live";
import { Navigate } from "react-router";
import { Search } from "lucide-react";
import { api } from "../../lib/api";
import { useMe } from "../../lib/auth";
import { usePortal } from "../../lib/portal";
import { levelLabel } from "../../lib/format";
import { isAlumni } from "../../lib/academic";
import type { CampusMember } from "../../lib/types";
import { Avatar } from "../../components/Avatar";
import { Alert, EmptyState, PageHeader, Spinner } from "../../components/ui";

/** A confirmed member's view of others confirmed at their own campus. Names and photos only — no contact details. */
export function CampusMembersPage() {
  const me = useMe();
  const { lookup } = usePortal();
  const [rows, setRows] = useState<CampusMember[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    document.title = "Campus members — MSAK";
    api
      .institutionMembers()
      .then(setRows)
      .catch(() => setFailed(true));
  }, []);
  useLive(["profiles", "leader_roles"], () => api.institutionMembers().then(setRows).catch(() => undefined));

  const campus = lookup.institution(me.profile?.institution_id)?.name;
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (rows ?? []).filter((m) => !t || m.full_name.toLowerCase().includes(t) || m.course.toLowerCase().includes(t));
  }, [rows, q]);

  // only confirmed members may use this page
  if (me.profile && me.profile.verification !== "verified") return <Navigate to="/app" replace />;
  if (!me.profile) return <Navigate to="/app" replace />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Campus members" eyebrow={campus ?? undefined} />

      {failed ? (
        <Alert tone="error">The members list couldn't be loaded. Please try again shortly.</Alert>
      ) : rows === null ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <EmptyState title="No other confirmed members yet">You're the first confirmed member at this campus.</EmptyState>
      ) : (
        <>
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name or course"
              aria-label="Search campus members"
              className="input w-full pl-9"
            />
          </div>
          {(
            [
              ["Current students", filtered.filter((m) => !isAlumni(m)).sort((a, b) => b.year_of_study - a.year_of_study || a.full_name.localeCompare(b.full_name))],
              ["Alumni", filtered.filter((m) => isAlumni(m)).sort((a, b) => b.expected_completion_year - a.expected_completion_year || a.full_name.localeCompare(b.full_name))],
            ] as const
          ).map(([title, list]) =>
            list.length === 0 ? null : (
              <section key={title} aria-label={title} className="flex flex-col gap-3">
                <h2 className="font-serif text-xl font-semibold text-navy-900">
                  {title} <span className="font-sans text-sm font-normal text-muted">{list.length}</span>
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((m) => (
                    <li key={m.id} className="card flex items-center gap-3 p-4">
                      <Avatar name={m.full_name} path={m.photo_path} size={48} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy-900">
                          {m.full_name}
                          {m.id === me.userId && <span className="ml-1 text-[12px] font-normal text-muted">(you)</span>}
                        </p>
                        <p className="truncate text-[13px] text-body">{m.course}</p>
                        <p className="text-[12px] text-muted">
                          {isAlumni(m) ? `Completed ${m.expected_completion_year}` : `Year ${m.year_of_study}`}
                          {m.leader_level && ` · ${m.leader_position ?? `${levelLabel[m.leader_level]} leader`}`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ),
          )}
          {filtered.length === 0 && <p className="text-sm text-muted">No one matches “{q}”.</p>}
        </>
      )}
    </div>
  );
}
