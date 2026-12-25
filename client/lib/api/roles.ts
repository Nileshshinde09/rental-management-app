import { apiFetch } from "./client";

export type Role = {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[]; // permission keys
  memberCount: number;
};

export type Permission = {
  id: string;
  key: string;
  description: string | null;
};

export async function listRoles(): Promise<Role[]> {
  return apiFetch("/roles");
}

export async function listPermissions(): Promise<Permission[]> {
  return apiFetch("/permissions");
}

export async function createRole(input: {
  name: string;
  description?: string;
  permissionKeys: string[];
}): Promise<Role> {
  return apiFetch("/roles", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateRole(
  roleId: string,
  input: { name?: string; description?: string; permissionKeys?: string[] },
): Promise<Role> {
  return apiFetch(`/roles/${roleId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteRole(roleId: string): Promise<void> {
  await apiFetch(`/roles/${roleId}`, { method: "DELETE" });
}