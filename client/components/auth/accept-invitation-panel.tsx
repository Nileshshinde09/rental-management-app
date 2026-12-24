"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert, UserPlus } from "lucide-react";
import {
  acceptInvitation,
  previewInvitation,
  type InvitationPreview,
} from "@/lib/api/invitations";
import { ApiError, isAuthenticated } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

type Status = "loading" | "ready" | "invalid" | "accepted" | "error";

export function AcceptInvitationPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<Status>("loading");
  const [invitation, setInvitation] = useState<InvitationPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    setAuthenticated(isAuthenticated());

    if (!token) {
      setStatus("invalid");
      return;
    }

    previewInvitation(token)
      .then((preview) => {
        setInvitation(preview);
        setStatus("ready");
      })
      .catch((err) => {
        if (
          err instanceof ApiError &&
          (err.status === 404 || err.status === 410)
        ) {
          setStatus("invalid");
        } else {
          setStatus("error");
          setError(
            err instanceof ApiError
              ? err.message
              : "Unable to load invitation.",
          );
        }
      });
  }, [token]);

  async function onAccept() {
    if (!token) return;
    setAccepting(true);
    setError(null);
    try {
      await acceptInvitation(token);
      setStatus("accepted");
      setTimeout(() => router.replace("/dashboard"), 1200);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to accept invitation.",
      );
      setAccepting(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="text-center">
        <span className="inline-grid h-10 w-10 place-items-center rounded-full bg-muted">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </span>
        <h1 className="mt-4 font-mono text-3xl font-normal tracking-tight">
          Loading invitation…
        </h1>
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <div className="text-center">
        <span className="inline-grid h-10 w-10 place-items-center rounded-full bg-destructive/10">
          <ShieldAlert className="h-5 w-5 text-destructive" />
        </span>
        <h1 className="mt-4 font-mono text-3xl font-normal tracking-tight">
          Invitation not found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This invitation may have been used, revoked, or expired. Ask the
          person who invited you to send a new one.
        </p>
        <Button asChild className="mt-6 w-full">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </div>
    );
  }

  if (status === "accepted") {
    return (
      <div className="text-center">
        <span className="inline-grid h-10 w-10 place-items-center rounded-full bg-emerald-500/10">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        </span>
        <h1 className="mt-4 font-mono text-3xl font-normal tracking-tight">
          Welcome aboard
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You&apos;ve joined {invitation?.organizationName}. Redirecting to your
          dashboard…
        </p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="text-center">
        <span className="inline-grid h-10 w-10 place-items-center rounded-full bg-destructive/10">
          <ShieldAlert className="h-5 w-5 text-destructive" />
        </span>
        <h1 className="mt-4 font-mono text-3xl font-normal tracking-tight">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Button asChild className="mt-6 w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  // status === "ready"
  return (
    <div>
      <div className="mb-6">
        <span className="inline-grid h-10 w-10 place-items-center rounded-full bg-orange-500/10">
          <UserPlus className="h-5 w-5 text-orange-600 dark:text-orange-400" />
        </span>
        <h1 className="mt-4 font-mono text-3xl font-normal tracking-tight">
          You&apos;re invited
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {invitation?.invitedByName
            ? `${invitation.invitedByName} invited you to join`
            : "You've been invited to join"}{" "}
          <span className="font-medium text-foreground">
            {invitation?.organizationName}
          </span>{" "}
          as{" "}
          <span className="font-medium text-foreground">
            {invitation?.roleName}
          </span>
          .
        </p>
      </div>

      <div className="mb-6 rounded-lg border border-border/60 bg-muted/30 p-4 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Organization</span>
          <span className="font-medium">{invitation?.organizationName}</span>
        </div>
        <div className="mt-2 flex justify-between">
          <span className="text-muted-foreground">Role</span>
          <span className="font-medium">{invitation?.roleName}</span>
        </div>
        <div className="mt-2 flex justify-between">
          <span className="text-muted-foreground">Invited email</span>
          <span className="font-medium">{invitation?.email}</span>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {authenticated ? (
        <Button className="w-full" onClick={onAccept} disabled={accepting}>
          {accepting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {accepting ? "Accepting…" : "Accept invitation"}
        </Button>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Sign in or create an account with{" "}
            <span className="font-medium text-foreground">
              {invitation?.email}
            </span>{" "}
            to accept.
          </p>
          <Button asChild className="w-full">
            <Link href={`/login?invite=${encodeURIComponent(token ?? "")}`}>
              Sign in to accept
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href={`/register?invite=${encodeURIComponent(token ?? "")}`}>
              Create an account
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
