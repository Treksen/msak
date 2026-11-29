import { useState } from "react";
import type { Profile } from "./types";

/**
 * "You're now alumni" notice: shown until the member acknowledges it (on the dashboard or profile).
 * Remembered on this device, tied to the completion year so it returns if that changes.
 * Members who signed up as alumni (already past their completion year) never see it.
 */
export function useAlumniNotice(userId: string, profile: Pick<Profile, "created_at" | "expected_completion_year"> | null | undefined) {
  const key = `msak-alumni-ok-${userId}-${profile?.expected_completion_year ?? ""}`;
  const joinedAsAlumni = !!profile && profile.created_at.slice(0, 10) > `${profile.expected_completion_year}-08-31`;
  const read = () => {
    try {
      return !!localStorage.getItem(key);
    } catch {
      return false;
    }
  };
  const [acked, setAcked] = useState<string | null>(() => (read() ? key : null));
  const done = joinedAsAlumni || acked === key || read();
  const acknowledge = () => {
    try {
      localStorage.setItem(key, "yes");
    } catch {
      /* storage blocked: hidden for this visit */
    }
    setAcked(key);
  };
  return [done, acknowledge] as const;
}
