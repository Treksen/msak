import { useState } from "react";
import { Link } from "react-router";
import { Cookie } from "lucide-react";

const KEY = "msak-cookie-notice";

/**
 * One-time notice that the site only stores what it needs (no tracking), with a link to the Cookie Policy.
 * Not a consent prompt: there is nothing optional to accept or decline. "Got it" hides it on this device.
 */
export function CookieNotice({ aboveTabs = false }: { aboveTabs?: boolean }) {
  const [show, setShow] = useState(() => {
    try {
      return !localStorage.getItem(KEY);
    } catch {
      return false; // storage blocked: don't nag on every page
    }
  });
  if (!show) return null;

  const close = () => {
    try {
      localStorage.setItem(KEY, "seen");
    } catch {
      /* ignore */
    }
    setShow(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className={`fixed inset-x-3 z-[1050] mx-auto max-w-2xl ${aboveTabs ? "bottom-20 lg:bottom-4" : "bottom-3 sm:bottom-4"}`}
    >
      <div className="flex flex-col gap-3 rounded-lg border border-navy-700 bg-navy-900 p-4 text-sm text-navy-100 shadow-lg sm:flex-row sm:items-center">
        <Cookie className="hidden size-6 flex-none text-gold-300 sm:block" aria-hidden="true" />
        <p className="flex-1 leading-snug">
          MSAK only stores what's needed to run the site, like keeping you signed in and remembering your choices.{" "}
          <Link to="/policies/cookies" className="font-semibold text-gold-300 underline">
            Cookie Policy
          </Link>
        </p>
        <button type="button" className="btn btn-gold btn-sm flex-none self-end sm:self-auto" onClick={close}>
          Got it
        </button>
      </div>
    </div>
  );
}
