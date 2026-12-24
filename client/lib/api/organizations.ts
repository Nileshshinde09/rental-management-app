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

export async function listPendingInvitations(): Promise<PendingInvitation[]> {
  return apiFetch("/invitations/mine");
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