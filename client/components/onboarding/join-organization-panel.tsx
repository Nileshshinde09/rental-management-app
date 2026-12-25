"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Users } from "lucide-react";
import {
  acceptInvitationById,
  listPendingInvitations,
  type PendingInvitation,
} from "@/lib/api/organizations";
import { switchOrganization } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

type State = "loading" | "ready" | "error";

export function JoinOrganizationPanel() {
  const router = useRouter();
  const email = useAuthStore((s) => s.user?.email ?? null);
  const hydrated = useAuthStore((s) => s.hydrated);

  const [state, setState] = useState<State>("loading");
  const [invitations, setInvitations] = useState<PendingInvitation[]>([]);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Wait for the auth store to hydrate and the user object to be available
    if (!hydrated) return;
    if (!email) {
      setError("You must be signed in to view invitations.");
      setState("error");
      return;
    }

    setState("loading");
    listPendingInvitations(email)
      .then((data) => {
        setInvitations(data);
        setState("ready");
      })
      .catch((err) => {
        console.error("[JoinOrg] listPendingInvitations failed:", err);
        setError(
          err instanceof ApiError
            ? `Unable to load invitations: ${err.message} (${err.status})`
            : "Unable to load invitations. Please try again.",
        );
        setState("error");
      });
  }, [hydrated, email]);

  async function handleAccept(invitation: PendingInvitation) {
    setAcceptingId(invitation.id);
    setError(null);
    try {
      await acceptInvitationById(invitation.id);
      try {
        await switchOrganization(invitation.organizationId);
      } catch {
        // Non-fatal
      }
      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to accept invitation.",
      );
      setAcceptingId(null);
    }
  }

  if (state === "loading") {
    return (
      <div>
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-widest text-orange-600 dark:text-orange-400">
            Getting started
          </p>
          <h1 className="mt-2 font-serif text-3xl font-normal tracking-tight">
            Join an organization
          </h1>
        </div>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div>
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-widest text-orange-600 dark:text-orange-400">
            Getting started
          </p>
          <h1 className="mt-2 font-serif text-3xl font-normal tracking-tight">
            Join an organization
          </h1>
        </div>
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => window.location.reload()}
        >
          Try again
        </Button>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link
            href="/onboarding/create-organization"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Or create a new workspace
          </Link>
        </p>
      </div>
    );
  }

  if (invitations.length === 0) {
    return (
      <div>
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-widest text-orange-600 dark:text-orange-400">
            Getting started
          </p>
          <h1 className="mt-2 font-serif text-3xl font-normal tracking-tight">
            Join an organization
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Accept an invitation to join a team on Tenancy.
          </p>
        </div>

        <div className="rounded-xl border border-dashed border-border/60 bg-muted/20 p-6 text-center">
          <span className="mx-auto inline-grid h-10 w-10 place-items-center rounded-full bg-muted">
            <Users className="h-5 w-5 text-muted-foreground" />
          </span>
          <p className="mt-3 text-sm font-medium">No pending invitations</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Ask a team admin to invite you, or create your own organization to
            get started.
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link
            href="/onboarding/create-organization"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Create a new organization
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <p className="text-xs font-medium uppercase tracking-widest text-orange-600 dark:text-orange-400">
          Getting started
        </p>
        <h1 className="mt-2 font-serif text-3xl font-normal tracking-tight">
          Join an organization
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You&apos;ve been invited to join{" "}
          {invitations.length === 1
            ? "one organization"
            : `${invitations.length} organizations`}
          .
        </p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <ul className="space-y-3">
        {invitations.map((invitation) => {
          const isAccepting = acceptingId === invitation.id;
          const initial = invitation.organizationName.charAt(0).toUpperCase();

          return (
            <li
              key={invitation.id}
              className="rounded-xl border border-border/60 bg-card p-4"
            >
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-orange-500/10 text-sm font-semibold text-orange-600 dark:text-orange-400">
                  {initial}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {invitation.organizationName}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {invitation.roleName}
                    </span>
                    {invitation.invitedByName && (
                      <> · invited by {invitation.invitedByName}</>
                    )}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleAccept(invitation)}
                  disabled={!!acceptingId}
                >
                  {isAccepting && (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  )}
                  {isAccepting ? "Accepting…" : "Accept"}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link
          href="/onboarding/create-workspace"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Or create a new workspace
        </Link>
      </p>
    </div>
  );
}