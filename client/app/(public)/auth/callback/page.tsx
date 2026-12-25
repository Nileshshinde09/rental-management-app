"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { exchangeOAuthCode } from "@/lib/api/oauth";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";

const INVITE_KEY = "tenancy.oauth.invite";

type Status = "exchanging" | "success" | "error";

type ErrorState = { title: string; description: string };

const ERROR_MAP: Record<string, ErrorState> = {
  access_denied: {
    title: "Sign-in cancelled",
    description: "You cancelled sign-in. Try again whenever you're ready.",
  },
  email_conflict: {
    title: "Email already registered",
    description:
      "This email is already linked to a password account. Sign in with your password instead.",
  },
  email_missing: {
    title: "Email not available",
    description:
      "Your provider didn't share an email address. Use another sign-in method.",
  },
  provider_error: {
    title: "Provider error",
    description: "Something went wrong with the sign-in provider. Please try again.",
  },
};

const FALLBACK_ERROR: ErrorState = {
  title: "Sign-in failed",
  description: "We couldn't complete sign-in. Please try again.",
};

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <OAuthCallbackContent />
    </Suspense>
  );
}

function OAuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const errorParam = searchParams.get("error");

  const [status, setStatus] = useState<Status>("exchanging");
  const [error, setError] = useState<ErrorState | null>(null);
  const ran = useRef(false);

  async function attempt() {
    setStatus("exchanging");
    setError(null);

    // Backend redirected here with an explicit error (user denied, provider failed, …)
    if (errorParam) {
      setError(ERROR_MAP[errorParam] ?? FALLBACK_ERROR);
      setStatus("error");
      return;
    }

    if (!code) {
      setError({
        title: "Missing code",
        description: "This sign-in link is incomplete. Start over to continue.",
      });
      setStatus("error");
      return;
    }

    try {
      const data = await exchangeOAuthCode(code);
      setStatus("success");

      // Let the success state breathe before navigating away
      await new Promise((r) => setTimeout(r, 800));

      // If the user came from an invite link before starting OAuth, route there
      const invite = sessionStorage.getItem(INVITE_KEY);
      if (invite) {
        sessionStorage.removeItem(INVITE_KEY);
        router.replace(`/accept-invitation?token=${encodeURIComponent(invite)}`);
        return;
      }

      // Fresh accounts with no org → onboarding; everyone else → dashboard
      if (data.organizations.length === 0) {
        router.replace("/onboarding/create-organization");
        return;
      }

      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 400 || err.status === 410) {
          setError({
            title: "Link expired",
            description:
              "This sign-in link has expired or already been used. Start over to try again.",
          });
        } else if (err.status === 409) {
          setError(ERROR_MAP.email_conflict);
        } else {
          setError({ title: "Sign-in failed", description: err.message });
        }
      } else {
        setError(FALLBACK_ERROR);
      }
      setStatus("error");
    }
  }

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    attempt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (status === "exchanging") {
    return (
      <div className="text-center">
        <span className="inline-grid h-12 w-12 place-items-center rounded-full bg-muted">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </span>
        <h1 className="mt-4 font-serif text-3xl font-normal tracking-tight">
          Signing you in…
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This only takes a moment.
        </p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="text-center">
        <span className="inline-grid h-12 w-12 place-items-center rounded-full bg-emerald-500/10">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        </span>
        <h1 className="mt-4 font-serif text-3xl font-normal tracking-tight">
          You&apos;re in
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Redirecting to your dashboard…
        </p>
      </div>
    );
  }

  // Error state — preserve invite token on the way back to /login so it isn't lost
  const invite = typeof window !== "undefined" ? sessionStorage.getItem(INVITE_KEY) : null;
  const loginHref = invite
    ? `/login?invite=${encodeURIComponent(invite)}`
    : "/login";

  return (
    <div>
      <div className="mb-6 text-center">
        <span className="inline-grid h-12 w-12 place-items-center rounded-full bg-destructive/10">
          <ShieldAlert className="h-5 w-5 text-destructive" />
        </span>
        <h1 className="mt-4 font-serif text-3xl font-normal tracking-tight">
          {error?.title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error?.description}
        </p>
      </div>

      <div className="space-y-3">
        <Button
          className="w-full"
          onClick={() => {
            ran.current = false;
            attempt();
          }}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Try again
        </Button>
        <Button variant="outline" className="w-full" asChild>
          <Link href={loginHref}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to sign in
          </Link>
        </Button>
      </div>
    </div>
  );
}