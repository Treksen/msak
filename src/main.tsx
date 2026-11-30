import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { startUpdates } from "./lib/appUpdate";
import { UpdateBanner } from "./components/UpdateBanner";
// Map styles first, so the site's own styles (index.css) can adjust them.
import "leaflet/dist/leaflet.css";
import "./index.css";
import { App } from "./App";
import { installErrorReporting } from "./lib/errorReporting";
import { applyPortalTheme } from "./lib/theme";

// open the portal in the saved appearance straight away (no white flash before dark mode)
if (location.pathname.startsWith("/app")) applyPortalTheme(true);

// Installable app + offline support. New versions are picked up within a minute (see lib/appUpdate.ts).
startUpdates();

// After a new release, an open tab may ask for page files that no longer exist. Reload once to get the new ones.
window.addEventListener("vite:preloadError", (e) => {
  e.preventDefault();
  if (!sessionStorage.getItem("msak-reloaded")) {
    sessionStorage.setItem("msak-reloaded", "1");
    location.reload();
  }
});
window.addEventListener("load", () => setTimeout(() => sessionStorage.removeItem("msak-reloaded"), 10_000));
installErrorReporting();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <UpdateBanner />
  </StrictMode>,
);
