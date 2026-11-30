import { useEffect, useRef } from "react";
import { supabase } from "./supabase";

/**
 * Live updates: open pages reload their data within a second or two of a change anywhere,
 * using one shared Supabase Realtime connection. Supabase only sends a change to people allowed
 * to see that row (the same row rules as the rest of the portal); the page then fetches fresh data.
 * Also reloads when someone comes back to the tab after a while.
 * Needs step 22 (the tables must be in the "supabase_realtime" publication).
 */
export type LiveTable =
  | "announcements"
  | "leader_roles"
  | "past_roles"
  | "profiles"
  | "churches"
  | "church_reports"
  | "documents"
  | "feedback"
  | "home_banners"
  | "site_settings";

const ALL: LiveTable[] = [
  "announcements",
  "leader_roles",
  "past_roles",
  "profiles",
  "churches",
  "church_reports",
  "documents",
  "feedback",
  "home_banners",
  "site_settings",
];

type Listener = { tables: Set<LiveTable>; fire: () => void };
const listeners = new Set<Listener>();
type Channel = ReturnType<NonNullable<typeof supabase>["channel"]>;
let channel: Channel | null = null;

function ensureChannel() {
  if (channel || !supabase) return;
  let ch = supabase.channel("msak-live");
  for (const table of ALL) {
    ch = ch.on("postgres_changes", { event: "*", schema: "public", table }, () => {
      listeners.forEach((l) => l.tables.has(table) && l.fire());
    });
  }
  channel = ch.subscribe();
  // after signing in or out, reconnect so the right person's row rules apply
  supabase.auth.onAuthStateChange((event) => {
    if ((event === "SIGNED_IN" || event === "SIGNED_OUT") && channel) {
      const old = channel;
      channel = null;
      void supabase!.removeChannel(old).then(() => listeners.size && ensureChannel());
    }
  });
}

/**
 * Re-run `reload` when any of `tables` changes (bursts are combined), and when the person
 * returns to the page after 30 seconds or more away.
 */
export function useLive(tables: LiveTable[], reload: () => unknown) {
  const latest = useRef(reload);
  latest.current = reload;
  const key = tables.join(",");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fire = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void latest.current?.(), 400);
    };
    const me: Listener = { tables: new Set(key.split(",") as LiveTable[]), fire };
    listeners.add(me);
    ensureChannel();

    let hiddenAt = 0;
    const onVisible = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 30_000) fire();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      listeners.delete(me);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [key]);
}
