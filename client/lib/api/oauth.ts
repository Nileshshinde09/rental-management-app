import { apiFetch } from "./client";
import { useAuthStore } from "@/stores/auth-store";
import type { LoginResponse } from "./auth";

/**
 * Exchanges a one-time OAuth login code (issued by POST /auth/oauth/exchange)
 * for a full session — same response shape as POST /auth/login.
 *
 * On success the auth store is populated, so subsequent pages read the
 * user/orgs from Zustand without an extra /auth/me roundtrip.
 */
export async function exchangeOAuthCode(code: string): Promise<LoginResponse> {
  const data = await apiFetch<LoginResponse>("/auth/oauth/exchange", {
    method: "POST",
    body: JSON.stringify({ code }),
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