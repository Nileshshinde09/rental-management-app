"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import {
  Loader2,
  Mail,
  MoreHorizontal,
  RefreshCw,
  Send,
  X,
} from "lucide-react";
import {
  listInvitations,
  revokeInvitation,
  resendInvitation,
  sendInvitation,
  type Invitation,
} from "@/lib/api/invitations";
import { listRoles, type Role } from "@/lib/api/roles";
import { ApiError } from "@/lib/api/client";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

const inviteSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  roleId: z.string().uuid("Choose a role"),
});

const statusStyles: Record<string, string> = {
  pending:
    "bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 dark:text-amber-400",
  accepted:
    "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-400",
  revoked: "bg-muted text-muted-foreground hover:bg-muted",
  expired: "bg-muted text-muted-foreground hover:bg-muted",
};

export default function InvitationsPage() {
  const [invitations, setInvitations] = useState<Invitation[] | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  // Invite dialog state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRoleId, setInviteRoleId] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteLoading, setInviteLoading] = useState(false);

  async function load() {
    try {
      const [inv, r] = await Promise.all([listInvitations(), listRoles()]);
      setInvitations(inv);
      setRoles(r);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load invitations",
      );
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setInviteError(null);

    const parsed = inviteSchema.safeParse({
      email: inviteEmail,
      roleId: inviteRoleId,
    });
    if (!parsed.success) {
      setInviteError(
        parsed.error.flatten().fieldErrors.email?.[0] ??
          parsed.error.flatten().fieldErrors.roleId?.[0] ??
          "Invalid input",
      );
      return;
    }

    setInviteLoading(true);
    try {
      await sendInvitation(parsed.data);
      setInviteOpen(false);
      setInviteEmail("");
      setInviteRoleId("");
      await load();
    } catch (err) {
      setInviteError(
        err instanceof ApiError ? err.message : "Failed to send invitation",
      );
    } finally {
      setInviteLoading(false);
    }
  }

  async function handleRevoke(id: string) {
    setBusyId(id);
    try {
      await revokeInvitation(id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to revoke");
    } finally {
      setBusyId(null);
    }
  }

  async function handleResend(id: string) {
    setBusyId(id);
    try {
      await resendInvitation(id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to resend");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Invitations"
        description="Send and manage invitations to your team."
      >
        <Button size="sm" onClick={() => setInviteOpen(true)}>
          <Send className="mr-2 h-4 w-4" />
          Invite member
        </Button>
      </PageHeader>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {invitations === null ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : invitations.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No invitations yet"
          description="Invite someone to join your organization."
          action={{
            label: "Send an invitation",
            onClick: () => setInviteOpen(true),
          }}
        />
      ) : (
        <div className="rounded-xl border border-border/60 bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {invitations.map((inv) => {
                const isBusy = busyId === inv.id;
                const canAct = inv.status === "pending";
                return (
                  <TableRow key={inv.id}>
                    <TableCell>
                      <p className="text-sm font-medium">{inv.email}</p>
                      {inv.invitedByName && (
                        <p className="text-xs text-muted-foreground">
                          Invited by {inv.invitedByName}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{inv.roleName}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={statusStyles[inv.status]}
                      >
                        {inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(inv.expiresAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {canAct && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={isBusy}
                              className="h-8 w-8"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <MoreHorizontal className="h-4 w-4" />
                              )}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => handleResend(inv.id)}
                            >
                              <RefreshCw className="mr-2 h-3.5 w-3.5" />
                              Resend email
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => handleRevoke(inv.id)}
                            >
                              <X className="mr-2 h-3.5 w-3.5" />
                              Revoke
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Invite dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite a member</DialogTitle>
            <DialogDescription>
              They&apos;ll receive an email with a link to join.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSend} className="space-y-4">
            {inviteError && (
              <Alert variant="destructive">
                <AlertDescription>{inviteError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="invite-email">Email</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="colleague@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                disabled={inviteLoading}
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="invite-role">Role</Label>
              <Select value={inviteRoleId} onValueChange={setInviteRoleId}>
                <SelectTrigger id="invite-role">
                  <SelectValue placeholder="Choose a role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setInviteOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={inviteLoading}>
                {inviteLoading && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Send invitation
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
