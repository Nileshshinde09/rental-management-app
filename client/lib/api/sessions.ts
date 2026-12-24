import { apiFetch } from "./client";

export type Session = {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  lastUsedAt: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

export async function listSessions(): Promise<Session[]> {
  return await apiFetch("/sessions");
}

export async function revokeSession(id: string): Promise<void> {
  await apiFetch(`/sessions/${id}`, { method: "DELETE" });
}
