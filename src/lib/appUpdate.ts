import { useSyncExternalStore } from "react";
import { registerSW } from "virtual:pwa-register";

/**
 * Getting new versions of the site onto phones quickly.
 * - Checks for a new version every minute, and whenever someone comes back to the tab or app.
 * - If the page isn't being looked at (tab hidden / app in the background), it switches straight away.
 * - Otherwise a small "New version ready" bar appears (UpdateBanner); it also switches as soon as the
 *   page is hidden, so nobody loses a half-filled form to a surprise reload.
 */
let ready = false;
let apply: ((reload?: boolean) => Promise<void>) | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function updateNow() {
  void apply?.(true);
}

export function startUpdates() {
  apply = registerSW({
    immediate: true,
    onNeedRefresh() {
      ready = true;
      notify();
      if (document.visibilityState === "hidden") updateNow();
    },
    onRegisteredSW(_url: string, reg: ServiceWorkerRegistration | undefined) {
      if (!reg) return;
      const check = () => {
        if (navigator.onLine !== false) void reg.update().catch(() => undefined);
      };
      setInterval(check, 60_000);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check();
        else if (ready) updateNow(); // switch while nobody is looking
      });
      window.addEventListener("focus", check);
    },
  });
}

export function useUpdateReady(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => ready,
    () => false,
  );
}
