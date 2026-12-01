import { createContext, useCallback, useContext, useEffect, useMemo, useState, type Context, type ReactNode } from "react";
import { useLive } from "./live";
import { api } from "./api";
import { noteDevice, watchRemoteSignOut } from "./device";
import type { Audience, Directory, LeaderLevel, LeaderRole, Me } from "./types";
import { isRoleActive } from "./academic";

type AuthState = {
  /** undefined while we are still finding out; null when logged out. */
  me: Me | null | undefined;
  refresh: () => Promise<void>;
  directory: Directory | null;
  directoryError: string | null;
  reloadDirectory: () => Promise<void>;
};

// One context for the whole visit. In development, Vite can hot-reload this file on its own; keeping the
// context on globalThis stops that from causing "useAuth must be used inside <AuthProvider>".
const holder = globalThis as { __msakAuthContext?: Context<AuthState | null> };
const AuthContext = (holder.__msakAuthContext ??= createContext<AuthState | null>(null));

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [directory, setDirectory] = useState<Directory | null>(null);
  const [directoryError, setDirectoryError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const m = await api.getMe();
      setMe(m);
      if (m) void noteDevice(m.userId);
    } catch {
      setMe(null);
    }
  }, []);

  const reloadDirectory = useCallback(async () => {
    try {
      setDirectory(await api.getDirectory());
      setDirectoryError(null);
    } catch (e) {
      setDirectoryError(e instanceof Error ? e.message : "Could not load the directory.");
    }
  }, []);

  useEffect(() => {
    void reloadDirectory();
    return api.onAuthChange(() => void refresh());
  }, [refresh, reloadDirectory]);
  // the owner signed this device out from "Signed-in devices": leave the portal
  const signedInAs = me ? me.userId : null;
  useEffect(() => {
    if (!signedInAs) return;
    return watchRemoteSignOut(() => {
      void api
        .signOut()
        .catch(() => undefined)
        .finally(() => window.location.replace("/login?signedout=remote"));
    });
  }, [signedInAs]);
  // a role approved or a membership confirmed shows up straight away (menus, permissions)
  useLive(["leader_roles", "profiles"], refresh);

  const value = useMemo(
    () => ({ me, refresh, directory, directoryError, reloadDirectory }),
    [me, refresh, directory, directoryError, reloadDirectory],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** The logged-in member (only call inside the portal, where login is required). */
export function useMe(): Me {
  const { me } = useAuth();
  if (!me) throw new Error("Not logged in");
  return me;
}

/** Roles that currently carry privileges: approved and within their term (until 31 August). */
export function approvedRoles(me: Me | null | undefined): LeaderRole[] {
  return me ? me.roles.filter(isRoleActive) : [];
}

export function roleOf(me: Me | null | undefined, level: LeaderLevel): LeaderRole | undefined {
  return approvedRoles(me).find((r) => r.level === level);
}

/** What the caller may do — mirrors the database rules for showing/hiding buttons. */
export function permissions(me: Me | null | undefined, myAssociationId: number | null) {
  const roles = approvedRoles(me);
  const isAdmin = !!me?.isAdmin;
  const isLeader = roles.length > 0;
  const levels: LeaderLevel[] = roles.map((r) => r.level);
  const postAudiences: Audience[] = isAdmin
    ? ["institutional", "regional", "national", "alumni"]
    : [...levels, ...(levels.includes("national") ? (["alumni"] as const) : [])];
  return {
    isAdmin,
    isLeader,
    postAudiences,
    canPost: postAudiences.length > 0,
    canReviewLeaders: isAdmin || !!roleOf(me, "regional") || !!roleOf(me, "national"),
    /** National leaders approve everything the admin approves (not the admin-only editing tools). */
    approvesAll: isAdmin || !!roleOf(me, "national"),
    canSeeMembers: isAdmin || isLeader,
    canManageChurchesIn(associationId: number) {
      return (
        isAdmin ||
        roles.some((r) => r.level === "national" || r.association_id === associationId)
      );
    },
    /** Associations where the caller can publish churches directly. */
    churchAssociations(all: number[]): number[] {
      return all.filter((id) => this.canManageChurchesIn(id));
    },
    myAssociationId,
  };
}
