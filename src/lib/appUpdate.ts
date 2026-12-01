import { useSyncExternalStore } from "react";
import { registerSW } from "virtual:pwa-register";

/**
 * Getting new versions of the site onto phones quickly.
 * - Pages are always fetched fresh (see vite.config.ts), so a normal refresh shows the latest version.
 * - The app checks for a new version every minute and whenever someone returns to the tab or app.
 * - A new version takes over at once. If the page isn't being looked at, it reloads straight away;
 *   if someone is using it, a small "New version ready" bar appears (UpdateBanner) and it reloads as soon
 *   as they leave the page — so nobody loses a half-filled form to a surprise reload.
 */
let ready = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function updateNow() {
  window.location.reload();
}

function markReady() {
  if (ready) return;
  ready = true;
  notify();
  if (document.visibilityState === "hidden") updateNow();
}

export function startUpdates() {
  if (!("serviceWorker" in navigator)) return;
  // was this page already controlled by a service worker? (first visits shouldn't show the bar)
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController) markReady();
  });

  const apply = registerSW({
    immediate: true,
    onNeedRefresh() {
      // an older worker still waiting: switch to the new one now
      void apply(true);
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
