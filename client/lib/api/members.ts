import { apiFetch } from "./client";

export type MemberStatus = "active" | "suspended";

export type Member = {
  id: string;
  userId: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  status: MemberStatus;
  joinedAt: string;
};

export async function listMembers(): Promise<Member[]> {
  return apiFetch("/members");
}

export async function updateMemberRole(
  memberId: string,
  roleId: string,
): Promise<Member> {
  return apiFetch(`/members/${memberId}`, {
    method: "PATCH",
    body: JSON.stringify({ roleId }),
  });
}

export async function setMemberStatus(
  memberId: string,
  status: MemberStatus,
): Promise<Member> {
  return apiFetch(`/members/${memberId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function removeMember(memberId: string): Promise<void> {
  await apiFetch(`/members/${memberId}`, { method: "DELETE" });
}