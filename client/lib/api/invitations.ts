import { apiFetch } from "./client";

export type InvitationStatus = "pending" | "accepted" | "revoked" | "expired";

export type Invitation = {
  id: string;
  email: string;
  roleId: string;
  roleName: string;
  invitedByName: string | null;
  status: InvitationStatus;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
};

export async function listInvitations(): Promise<Invitation[]> {
  return apiFetch("/invitations");
}

export async function sendInvitation(input: {
  email: string;
  roleId: string;
}): Promise<Invitation> {
  return apiFetch("/invitations", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function revokeInvitation(id: string): Promise<void> {
  await apiFetch(`/invitations/${id}/revoke`, { method: "POST" });
}

export async function resendInvitation(id: string): Promise<void> {
  await apiFetch(`/invitations/${id}/resend`, { method: "POST" });
}