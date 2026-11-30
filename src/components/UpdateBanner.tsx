import { RefreshCw } from "lucide-react";
import { updateNow, useUpdateReady } from "../lib/appUpdate";

/** Shown when a new version of the site has been downloaded and is ready to switch to. */
export function UpdateBanner() {
  const ready = useUpdateReady();
  if (!ready) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-3 z-[1200] mx-auto max-w-md">
      <div className="flex items-center gap-3 rounded-full border border-gold-500/60 bg-navy-900 py-2 pl-4 pr-2 text-sm text-white shadow-lg">
        <RefreshCw className="size-4 flex-none text-gold-300" aria-hidden="true" />
        <span className="flex-1">A new version of MSAK is ready.</span>
        <button type="button" className="btn btn-gold btn-sm rounded-full" onClick={updateNow}>
          Update
        </button>
      </div>
    </div>
  );
}
