import { api } from "./api";

/** A random id for this browser, so each phone/computer shows once on the admin "Signed-in devices" page. */
export function deviceId(): string | null {
  try {
    let id = localStorage.getItem("msak-device-id");
    if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem("msak-device-id", id);
    }
    return id;
  } catch {
    return null; // storage blocked: not recorded
  }
}

async function approximateTown(): Promise<{ city: string | null; country: string | null }> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch("/api/geo", { signal: ctrl.signal, cache: "no-store" });
    clearTimeout(t);
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("json")) return { city: null, country: null };
    const j = (await res.json()) as { city?: string | null; country?: string | null };
    return { city: j.city ?? null, country: j.country ?? null };
  } catch {
    return { city: null, country: null }; // e.g. on localhost, or offline
  }
}

/** Note this device for the signed-in person: on sign-in, then at most every 30 minutes while in use. */
export async function noteDevice(userId: string) {
  const id = deviceId();
  if (!id) return;
  const key = `msak-device-seen-${userId}`;
  try {
    const last = Number(localStorage.getItem(key) ?? 0);
    if (Date.now() - last < 30 * 60 * 1000) return;
    localStorage.setItem(key, String(Date.now()));
  } catch {
    /* ignore */
  }
  try {
    const { city, country } = await approximateTown();
    await api.recordDevice(id, city, country);
  } catch {
    /* never get in the way of using the portal */
  }
}

/**
 * Signed out remotely: the owner can end a sign-in from "Signed-in devices". This checks now, every minute
 * while the app is open, and whenever it's brought back to the front; when it happens, onSignedOut runs once.
 * Returns a function that stops checking.
 */
export function watchRemoteSignOut(onSignedOut: () => void): () => void {
  const id = deviceId();
  if (!id) return () => undefined;
  let done = false;
  let busy = false;
  const check = async () => {
    if (done || busy || document.visibilityState === "hidden" || navigator.onLine === false) return;
    busy = true;
    try {
      if (await api.deviceSignedOut(id)) {
        done = true;
        onSignedOut();
      }
    } catch {
      /* try again later */
    } finally {
      busy = false;
    }
  };
  void check();
  const timer = setInterval(check, 60_000);
  const onVisible = () => document.visibilityState === "visible" && void check();
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", onVisible);
  return () => {
    done = true;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", onVisible);
  };
}

/** Plain-language device name from a browser's user-agent text, e.g. "Chrome on Android phone". */
export function describeDevice(ua: string | null | undefined): { label: string; kind: "phone" | "tablet" | "computer" } {
  const s = ua ?? "";
  const kind: "phone" | "tablet" | "computer" = /iPad|Tablet/i.test(s) || (/Android/i.test(s) && !/Mobile/i.test(s))
    ? "tablet"
    : /iPhone|Android|Mobile/i.test(s)
      ? "phone"
      : "computer";
  const os = /iPhone|iPad|iOS/i.test(s)
    ? kind === "tablet" ? "iPad" : "iPhone"
    : /Android/i.test(s)
      ? `Android ${kind}`
      : /Windows/i.test(s)
        ? "Windows computer"
        : /Mac OS X|Macintosh/i.test(s)
          ? "Mac"
          : /CrOS/i.test(s)
            ? "Chromebook"
            : /Linux/i.test(s)
              ? "Linux computer"
              : "Unknown device";
  const browser = /Edg\//.test(s)
    ? "Edge"
    : /OPR\/|Opera/.test(s)
      ? "Opera"
      : /SamsungBrowser/.test(s)
        ? "Samsung Internet"
        : /Firefox|FxiOS/.test(s)
          ? "Firefox"
          : /Chrome|CriOS/.test(s)
            ? "Chrome"
            : /Safari/.test(s)
              ? "Safari"
              : "";
  return { label: browser ? `${browser} on ${os}` : os, kind };
}
