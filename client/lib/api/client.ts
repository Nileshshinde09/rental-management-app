"use client";

import { useAuthStore } from "@/stores/auth-store";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getToken(): string | null {
  return useAuthStore.getState().token;
}

export function isAuthenticated(): boolean {
  return !!useAuthStore.getState().token;
}

export function clearToken(): void {
  useAuthStore.getState().clear();
}

/**
 * Wait for Zustand to finish reading localStorage, with a timeout so a
 * broken persist setup can never deadlock API calls.
 */
async function waitForHydration(): Promise<void> {
  if (typeof window === "undefined") return;

  const state = useAuthStore.getState();

  // Fast path 1: flag already set
  if (state.hydrated) return;

  // Fast path 2: token already loaded (implies hydration ran)
  if (state.token) {
    useAuthStore.setState({ hydrated: true });
    return;
  }

  // Fast path 3: persist middleware says it's done
  if (useAuthStore.persist.hasHydrated()) {
    useAuthStore.setState({ hydrated: true });
    return;
  }

  // Slow path: wait for hydration, capped at 500ms
  return new Promise<void>((resolve) => {
    let unsub: (() => void) | undefined;
    let resolved = false;

    const finish = () => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timeout);
      unsub?.();
      resolve();
    };

    const timeout = setTimeout(() => {
      console.warn(
        "[auth] waitForHydration timed out after 500ms — proceeding anyway",
        {
          hasHydrated: useAuthStore.persist.hasHydrated(),
          token: !!useAuthStore.getState().token,
        },
      );
      finish();
    }, 500);

    // Subscribe to state changes
    unsub = useAuthStore.subscribe((next) => {
      if (next.hydrated) finish();
    });

    // Also hook onFinishHydration in case the flag is set externally
    const unsubFinish = useAuthStore.persist.onFinishHydration(() => {
      useAuthStore.setState({ hydrated: true });
      unsubFinish();
      finish();
    });
  });
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  await waitForHydration();

  const token = useAuthStore.getState().token;

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    useAuthStore.getState().clear();
  }

  if (!res.ok) {
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = await res.text();
    }

    const message =
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof (body as { message: unknown }).message === "string"
        ? (body as { message: string }).message
        : res.statusText || "Request failed";

    throw new ApiError(res.status, message, body);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
