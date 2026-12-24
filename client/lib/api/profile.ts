import { apiFetch } from "./client";
import type { AuthUser } from "@/stores/auth-store";

export async function updateProfile(input: {
  name: string;
}): Promise<AuthUser> {
  return apiFetch("/users/me", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await apiFetch("/users/me/password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}