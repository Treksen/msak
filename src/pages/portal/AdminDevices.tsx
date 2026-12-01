import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import { Laptop, LogOut, MapPin, Search, ShieldCheck, Smartphone, Tablet } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { useMe } from "../../lib/auth";
import { describeDevice, deviceId } from "../../lib/device";
import { formatDate, timeAgo } from "../../lib/format";
import type { DeviceRow } from "../../lib/types";
import { Avatar } from "../../components/Avatar";
import { Alert, EmptyState, PageHeader, Spinner } from "../../components/ui";

type Range = "day" | "week" | "all";
const DAY = 24 * 60 * 60 * 1000;
const countryName = (code: string | null) => {
  if (!code) return "";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

/** Owner only: every device people are signed in on, with approximate town and last activity. */
export function AdminDevicesPage() {
  const me = useMe();
  const [rows, setRows] = useState<DeviceRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [range, setRange] = useState<Range>("week");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const thisDevice = deviceId();

  const load = () =>
    api
      .adminDevices()
      .then(setRows)
      .catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    document.title = "Signed-in devices — MSAK";
    if (!me.isOwner) return;
    void load();
  }, [me.isOwner]);

  // how many devices each person is still signed in on
  const activeCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) if (!r.signed_out_at) m.set(r.user_id, (m.get(r.user_id) ?? 0) + 1);
    return m;
  }, [rows]);

  async function signOut(r: DeviceRow, all: boolean) {
    const who = r.full_name ?? r.email ?? "this person";
    const question = all
      ? `Sign ${who} out of ALL their devices? They'll need to log in again on each one.`
      : `Sign ${who} out of ${describeDevice(r.user_agent).label}? They'll need to log in again on it.`;
    if (!confirm(question)) return;
    setBusyId(r.id);
    setNotice(null);
    try {
      const n = await api.signOutDevice(r.id, all);
      setNotice(
        `${who} ${n === 1 ? "was signed out of 1 device" : `was signed out of ${n} devices`}. ` +
          "An open app leaves the portal within about a minute (or as soon as it's opened).",
      );
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const since = range === "day" ? Date.now() - DAY : range === "week" ? Date.now() - 7 * DAY : 0;
    return (rows ?? []).filter(
      (r) =>
        new Date(r.last_seen).getTime() >= since &&
        (!t || [r.full_name, r.email, r.city, r.ip, describeDevice(r.user_agent).label].some((v) => (v ?? "").toLowerCase().includes(t))),
    );
  }, [rows, q, range]);

  const stats = useMemo(() => {
    const list = rows ?? [];
    const active = (ms: number) => list.filter((r) => !r.signed_out_at && Date.now() - new Date(r.last_seen).getTime() < ms);
    return {
      today: new Set(active(DAY).map((r) => r.user_id)).size,
      week: new Set(active(7 * DAY).map((r) => r.user_id)).size,
      devices: list.filter((r) => !r.signed_out_at).length,
    };
  }, [rows]);

  if (!me.isOwner) return <Navigate to="/app" replace />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Administration" title="Signed-in devices">
        Phones and computers people use to sign in, with the approximate town of their connection. Only you, as owner, can see this —
        other administrators can't.
      </PageHeader>

      <Alert tone="info">
        Towns are worked out from the internet connection, so they're a rough guide — mobile data in Kenya often shows as Nairobi wherever
        the person is.
      </Alert>

      {notice && <Alert tone="success">{notice}</Alert>}
      {error ? (
        <Alert tone="error">{error}</Alert>
      ) : rows === null ? (
        <Spinner />
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-3">
            {[
              ["Active today", stats.today, "people"],
              ["Active this week", stats.week, "people"],
              ["Signed-in devices", stats.devices, "devices"],
            ].map(([label, n, unit]) => (
              <div key={label} className="card p-4">
                <dt className="text-[13px] text-muted">{label}</dt>
                <dd className="mt-1 font-serif text-2xl font-bold text-navy-900">
                  {n} <span className="text-sm font-normal text-muted">{unit}</span>
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative max-w-sm flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, email, town or device"
                aria-label="Search devices"
                className="input w-full pl-9"
              />
            </div>
            <div role="tablist" aria-label="Active within" className="inline-flex rounded-md bg-[#f1eee5] p-1 text-sm">
              {(
                [
                  ["day", "24 hours"],
                  ["week", "7 days"],
                  ["all", "All"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={range === id}
                  onClick={() => setRange(id)}
                  className={`rounded px-3 py-1.5 font-semibold ${range === id ? "bg-white text-navy-900 shadow-sm" : "text-muted"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {shown.length === 0 ? (
            <EmptyState title="No devices here">
              {rows.length === 0 ? "Devices appear here as people sign in." : "Nothing matches — try a wider time range or another search."}
            </EmptyState>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {shown.map((r) => {
                const dev = describeDevice(r.user_agent);
                const Icon = dev.kind === "phone" ? Smartphone : dev.kind === "tablet" ? Tablet : Laptop;
                const town = [r.city, countryName(r.country)].filter(Boolean).join(", ");
                const mine = r.user_id === me.userId && r.device_id === thisDevice;
                const others = activeCount.get(r.user_id) ?? 0;
                return (
                  <li key={r.id} className="card flex flex-col gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={r.full_name ?? "Admin"} path={r.photo_path} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-navy-900">
                          {r.full_name ?? "Administrator account"}
                          {r.is_admin && <ShieldCheck className="ml-1 inline size-4 text-gold-700" aria-label="Administrator" />}
                        </p>
                        {r.email && <p className="truncate text-[13px] text-muted">{r.email}</p>}
                      </div>
                      {r.revoked_at && r.signed_out_at ? (
                        <span className="badge badge-muted">Signed out by you</span>
                      ) : r.signed_out_at ? (
                        <span className="badge badge-muted">Signed out</span>
                      ) : mine ? (
                        <span className="badge badge-ok">This device</span>
                      ) : (
                        <span className="badge badge-ok">Signed in</span>
                      )}
                    </div>
                    <div className="grid gap-1.5 text-sm text-body sm:grid-cols-2">
                      <p className="flex items-center gap-2">
                        <Icon className="size-4 flex-none text-muted" aria-hidden="true" />
                        {dev.label}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="size-4 flex-none text-muted" aria-hidden="true" />
                        {town || "Town unknown"}
                      </p>
                      <p className="text-[13px] text-muted">
                        Last active <span className="font-semibold text-body">{timeAgo(r.last_seen)}</span>
                        {r.signed_out_at && ` · signed out ${timeAgo(r.signed_out_at)}`}
                      </p>
                      <p className="text-[13px] text-muted">
                        First seen {formatDate(r.first_seen)}
                        {r.ip && <span className="ml-1 font-mono text-[12px]">· {r.ip}</span>}
                      </p>
                    </div>
                    {!r.signed_out_at && !mine && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={busyId !== null}
                          onClick={() => void signOut(r, false)}
                        >
                          <LogOut className="size-4" aria-hidden="true" />
                          {busyId === r.id ? "Signing out…" : "Sign out this device"}
                        </button>
                        {others > 1 && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm text-red-700"
                            disabled={busyId !== null}
                            onClick={() => void signOut(r, true)}
                          >
                            Sign out all {others} devices
                          </button>
                        )}
                      </div>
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
