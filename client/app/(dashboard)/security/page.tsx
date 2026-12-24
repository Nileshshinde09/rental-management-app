"use client";
import { useEffect, useState } from "react";
import { Loader2, Monitor, Smartphone, LogOut } from "lucide-react";
import { z } from "zod";
import { listSessions, revokeSession, type Session } from "@/lib/api/sessions";
import { changePassword } from "@/lib/api/profile";
import { logoutAll } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRouter } from "next/navigation";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(8, "At least 8 characters").max(128),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export default function SecurityPage() {
  const router = useRouter();

  return (
    <>
      <PageHeader
        title="Security"
        description="Manage your password and active sessions."
      />

      <div className="space-y-6">
        <PasswordSection />
        <SessionsSection onSignOutAll={() => router.replace("/login")} />
      </div>
    </>
  );
}

function PasswordSection() {
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const parsed = passwordSchema.safeParse(form);
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      setError(
        fields.currentPassword?.[0] ??
          fields.newPassword?.[0] ??
          fields.confirmPassword?.[0] ??
          "Invalid input",
      );
      return;
    }

    setSaving(true);
    try {
      await changePassword({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      });
      setSuccess(true);
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to change password",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-border/60 bg-card p-6"
    >
      <h3 className="text-sm font-medium">Change password</h3>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert className="border-emerald-500/40 bg-emerald-500/5">
          <AlertDescription className="text-emerald-700 dark:text-emerald-400">
            Password changed successfully.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="current">Current password</Label>
          <Input
            id="current"
            type="password"
            value={form.currentPassword}
            onChange={(e) =>
              setForm((f) => ({ ...f, currentPassword: e.target.value }))
            }
            disabled={saving}
            autoComplete="current-password"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new">New password</Label>
          <Input
            id="new"
            type="password"
            value={form.newPassword}
            onChange={(e) =>
              setForm((f) => ({ ...f, newPassword: e.target.value }))
            }
            disabled={saving}
            autoComplete="new-password"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm new password</Label>
          <Input
            id="confirm"
            type="password"
            value={form.confirmPassword}
            onChange={(e) =>
              setForm((f) => ({ ...f, confirmPassword: e.target.value }))
            }
            disabled={saving}
            autoComplete="new-password"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Update password
        </Button>
      </div>
    </form>
  );
}

function SessionsSection({ onSignOutAll }: { onSignOutAll: () => void }) {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [signingOutAll, setSigningOutAll] = useState(false);

  async function load() {
    try {
      setSessions(await listSessions());
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load sessions",
      );
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRevoke(id: string) {
    setBusyId(id);
    try {
      await revokeSession(id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to revoke");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSignOutAll() {
    setSigningOutAll(true);
    try {
      await logoutAll();
      onSignOutAll();
    } catch {
      setSigningOutAll(false);
    }
  }

  return (
    <div className="rounded-xl border border-border/60 bg-card p-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium">Active sessions</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Devices where you&apos;re currently signed in.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleSignOutAll}
          disabled={signingOutAll}
        >
          {signingOutAll ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="mr-2 h-4 w-4" />
          )}
          Sign out everywhere
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="mt-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="mt-4">
        {sessions === null ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active sessions.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {sessions.map((session) => {
              const isMobile = /mobile|android|iphone/i.test(
                session.userAgent ?? "",
              );
              const Icon = isMobile ? Smartphone : Monitor;
              return (
                <li
                  key={session.id}
                  className="flex items-center justify-between py-3"
                >
                  <div className="flex items-start gap-3">
                    <Icon className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">
                        {session.ipAddress ?? "Unknown IP"}
                        {session.isCurrent && (
                          <Badge
                            variant="secondary"
                            className="ml-2 text-[10px]"
                          >
                            This device
                          </Badge>
                        )}
                      </p>
                      <p className="mt-0.5 max-w-md truncate text-xs text-muted-foreground">
                        {session.userAgent ?? "Unknown device"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Last active{" "}
                        {new Date(session.lastUsedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  {!session.isCurrent && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRevoke(session.id)}
                      disabled={busyId === session.id}
                    >
                      {busyId === session.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        "Revoke"
                      )}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
