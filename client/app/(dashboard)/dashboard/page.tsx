"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, Mail, Shield, Activity } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { listMembers } from "@/lib/api/members";
import { listInvitations } from "@/lib/api/invitations";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const organizations = useAuthStore((s) => s.organizations);
  const activeOrgId = useAuthStore((s) => s.activeOrganizationId);
  const activeOrg = organizations.find((o) => o.organizationId === activeOrgId);

  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [pendingInvites, setPendingInvites] = useState<number | null>(null);

  useEffect(() => {
    listMembers()
      .then((m) => setMemberCount(m.length))
      .catch(() => setMemberCount(0));

    listInvitations()
      .then((inv) =>
        setPendingInvites(inv.filter((i) => i.status === "pending").length),
      )
      .catch(() => setPendingInvites(0));
  }, []);

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(" ")[0] ?? "there"}`}
        description={
          activeOrg
            ? `You're working in ${activeOrg.name} as ${activeOrg.role}.`
            : undefined
        }
      >
        <Button asChild size="sm">
          <Link href="/invitations">Invite a member</Link>
        </Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Members"
          value={memberCount ?? "…"}
          icon={Users}
          hint="Active team members"
        />
        <StatCard
          label="Pending invites"
          value={pendingInvites ?? "…"}
          icon={Mail}
          hint="Awaiting acceptance"
        />
        <StatCard
          label="Your role"
          value={activeOrg?.role ?? "—"}
          icon={Shield}
          hint="In this organization"
        />
        <StatCard
          label="Organizations"
          value={organizations.length}
          icon={Activity}
          hint="You belong to"
        />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border/60 bg-card p-5">
          <h3 className="text-sm font-medium">Quick actions</h3>
          <div className="mt-3 space-y-2">
            <Link
              href="/invitations"
              className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2 text-sm transition-colors hover:bg-accent"
            >
              Invite someone to {activeOrg?.name ?? "your team"}
              <span className="text-muted-foreground">→</span>
            </Link>
            <Link
              href="/members"
              className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2 text-sm transition-colors hover:bg-accent"
            >
              Manage team members
              <span className="text-muted-foreground">→</span>
            </Link>
            <Link
              href="/roles"
              className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2 text-sm transition-colors hover:bg-accent"
            >
              Configure roles and permissions
              <span className="text-muted-foreground">→</span>
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-card p-5">
          <h3 className="text-sm font-medium">Your organizations</h3>
          <ul className="mt-3 space-y-2">
            {organizations.map((org) => (
              <li
                key={org.organizationId}
                className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2 text-sm"
              >
                <span className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-orange-500/15 text-xs font-semibold text-orange-600 dark:text-orange-400">
                    {org.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="truncate">{org.name}</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {org.role}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
