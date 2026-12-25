import { apiFetch } from "./client";

export type Organization = {
  id: string;
  name: string;
  slug: string;
};

export type PendingInvitation = {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  roleName: string;
  invitedByName: string | null;
  expiresAt: string;
  createdAt: string;
};

export async function createOrganization(input: {
  name: string;
  slug: string;
}): Promise<Organization> {
  return apiFetch("/organizations", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * List pending invitations addressed to a given email.
 * The email is passed as a path param — encode it so `+` and `@` survive.
 */
export async function listPendingInvitations(
  email: string,
): Promise<PendingInvitation[]> {
  const path = `/invitations/mine/${encodeURIComponent(email.toLowerCase())}`;
  const res = await apiFetch<
    PendingInvitation[] | { data: PendingInvitation[] }
  >(path);
  // Handle both plain-array and wrapped responses defensively
  return Array.isArray(res) ? res : (res as { data: PendingInvitation[] }).data;
}

export async function acceptInvitationById(
  invitationId: string,
): Promise<{ organizationId: string; organizationName: string }> {
  return apiFetch("/invitations/accept-by-id", {
    method: "POST",
    body: JSON.stringify({ invitationId }),
  });
}
export async function updateOrganization(
  orgId: string,
  input: { name?: string; slug?: string },
): Promise<Organization> {
  return apiFetch(`/organizations/${orgId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteOrganization(orgId: string): Promise<void> {
  await apiFetch(`/organizations/${orgId}`, { method: "DELETE" });
}
