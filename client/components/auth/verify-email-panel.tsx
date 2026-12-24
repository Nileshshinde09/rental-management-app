"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert, Mail } from "lucide-react";
import { verifyEmail, resendVerification } from "@/lib/api/email";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

type Status = "idle" | "verifying" | "success" | "invalid" | "error";

export function VerifyEmailPanel() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [resendEmail, setResendEmail] = useState("");
  const [resendSent, setResendSent] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    if (!token) {
      setStatus("invalid");
      return;
    }

    setStatus("verifying");
    verifyEmail(token)
      .then(() => setStatus("success"))
      .catch((err) => {
        if (err instanceof ApiError) {
          if (err.status === 400 || err.status === 404 || err.status === 410) {
            setStatus("invalid");
          } else {
            setStatus("error");
            setError(err.message);
          }
        } else {
          setStatus("error");
          setError("Unable to verify your email. Please try again.");
        }
      });
  }, [token]);

  async function onResend(e: React.FormEvent) {
    e.preventDefault();
    if (!resendEmail) return;
    setResendLoading(true);
    try {
      await resendVerification(resendEmail);
    } finally {
      setResendSent(true);
      setResendLoading(false);
    }
  }

  if (status === "verifying" || status === "idle") {
    return (
      <div className="text-center">
        <span className="inline-grid h-10 w-10 place-items-center rounded-full bg-muted">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </span>
        <h1 className="mt-4 font-mono text-3xl font-normal tracking-tight">
          Verifying your email…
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
        <span className="inline-grid h-10 w-10 place-items-center rounded-full bg-emerald-500/10">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        </span>
        <h1 className="mt-4 font-mono text-3xl font-normal tracking-tight">
          Email verified
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your email is confirmed. You can now sign in to your account.
        </p>
        <Button asChild className="mt-6 w-full">
          <Link href="/login">Continue to sign in</Link>
        </Button>
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <div>
        <div className="mb-6 text-center">
          <span className="inline-grid h-10 w-10 place-items-center rounded-full bg-destructive/10">
            <ShieldAlert className="h-5 w-5 text-destructive" />
          </span>
          <h1 className="mt-4 font-mono text-3xl font-normal tracking-tight">
            Link expired
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This verification link is invalid or has expired. Enter your email
            and we&apos;ll send a fresh one.
          </p>
        </div>

        {resendSent ? (
          <Alert className="border-emerald-500/40 bg-emerald-500/5">
            <AlertDescription className="text-emerald-700 dark:text-emerald-400">
              If that email is registered, we&apos;ve sent a new verification
              link.
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={onResend} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="resend-email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="resend-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  disabled={resendLoading}
                  className="pl-9"
                />
              </div>
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={resendLoading || !resendEmail}
            >
              {resendLoading && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Resend verification email
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link
            href="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <span className="inline-grid h-10 w-10 place-items-center rounded-full bg-destructive/10">
          <ShieldAlert className="h-5 w-5 text-destructive" />
        </span>
        <h1 className="mt-4 font-mono text-3xl font-normal tracking-tight">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error ?? "Unable to verify your email."}
        </p>
      </div>
      <Button asChild className="w-full">
        <Link href="/login">Back to sign in</Link>
      </Button>
    </div>
  );
}
