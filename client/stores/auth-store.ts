"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
};

export type AuthOrganization = {
  organizationId: string;
  name: string;
  slug: string;
  role: string;
};

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  organizations: AuthOrganization[];
  activeOrganizationId: string | null;
  hydrated: boolean;

  setSession: (input: {
    token: string;
    user: AuthUser;
    organizations: AuthOrganization[];
    activeOrganizationId: string | null;
  }) => void;
  setUser: (user: AuthUser) => void;
  setOrganizations: (orgs: AuthOrganization[]) => void;
  setActiveOrganization: (id: string | null) => void;
  setHydrated: (v: boolean) => void;
  clear: () => void;
};

const AUTH_HINT_COOKIE = "tenancy.logged_in";
const HINT_MAX_AGE = 60 * 60 * 24 * 7;

function setHintCookie() {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_HINT_COOKIE}=1; path=/; max-age=${HINT_MAX_AGE}; SameSite=Lax`;
}

function clearHintCookie() {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_HINT_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      organizations: [],
      activeOrganizationId: null,
      hydrated: false,

      setSession: ({ token, user, organizations, activeOrganizationId }) => {
        set({ token, user, organizations, activeOrganizationId });
        setHintCookie();
      },

      setUser: (user) => set({ user }),

      setOrganizations: (organizations) => set({ organizations }),

      setActiveOrganization: (activeOrganizationId) =>
        set({ activeOrganizationId }),

      setHydrated: (hydrated) => set({ hydrated }),

      clear: () => {
        set({
          token: null,
          user: null,
          organizations: [],
          activeOrganizationId: null,
        });
        clearHintCookie();
      },
    }),
    {
      name: "tenancy.auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        organizations: state.organizations,
        activeOrganizationId: state.activeOrganizationId,
      }),
      // ❌ REMOVED: onRehydrateStorage — unreliable, was causing the hang
    },
  ),
);

// ─── Hydration tracking via the modern persist API ────────────────────────
// `onRehydrateStorage` silently fails in several cases (parse errors,
// storage init failures, some HMR paths) and leaves `hydrated` at false.
// `onFinishHydration` + `hasHydrated` fire on every completion path.
if (typeof window !== "undefined") {
  if (useAuthStore.persist.hasHydrated()) {
    useAuthStore.setState({ hydrated: true });
  } else {
    const unsub = useAuthStore.persist.onFinishHydration(() => {
      useAuthStore.setState({ hydrated: true });
      unsub();
    });
  }
}