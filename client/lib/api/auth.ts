import { apiFetch, clearToken } from "./client";
import {
  useAuthStore,
  type AuthUser,
  type AuthOrganization,
} from "@/stores/auth-store";

export type { AuthUser, AuthOrganization };

export type LoginResponse = {
  token: string;
  tokenType: "Bearer";
  expiresAt: string;
  user: AuthUser;
  organizations: AuthOrganization[];
};

export type MeResponse = {
  user: AuthUser;
  activeOrganizationId: string | null;
  organizations: AuthOrganization[];
};

export async function register(input: {
  email: string;
  name: string;
  password: string;
}): Promise<AuthUser> {
  return apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<LoginResponse> {
  const data = await apiFetch<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });

  useAuthStore.getState().setSession({
    token: data.token,
    user: data.user,
    organizations: data.organizations,
    activeOrganizationId:
      data.organizations.length === 1
        ? data.organizations[0].organizationId
        : null,
  });

  return data;
}

export async function logout(): Promise<void> {
  try {
    await apiFetch("/auth/logout", { method: "POST" });
  } finally {
    clearToken();
  }
}

export async function logoutAll(): Promise<void> {
  try {
    await apiFetch("/auth/logout-all", { method: "POST" });
  } finally {
    clearToken();
  }
}

export async function me(): Promise<MeResponse> {
  const data = await apiFetch<MeResponse>("/auth/me");

  // Keep the store fresh so components don't need a separate fetch
  useAuthStore.getState().setUser(data.user);
  useAuthStore.getState().setOrganizations(data.organizations);
  useAuthStore.getState().setActiveOrganization(data.activeOrganizationId);

  return data;
}

export async function switchOrganization(
  organizationId: string,
): Promise<{ activeOrganizationId: string }> {
  const data = await apiFetch<{ activeOrganizationId: string }>(
    "/auth/switch-organization",
    {
      method: "POST",
      body: JSON.stringify({ organizationId }),
    },
  );

  useAuthStore.getState().setActiveOrganization(data.activeOrganizationId);

  return data;
}
