"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { switchOrganization } from "@/lib/api/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function OrgSwitcher() {
  const router = useRouter();
  const organizations = useAuthStore((s) => s.organizations);
  const activeOrgId = useAuthStore((s) => s.activeOrganizationId);
  const [switching, setSwitching] = useState(false);

  const active = organizations.find((o) => o.organizationId === activeOrgId);

  async function handleSwitch(organizationId: string) {
    if (organizationId === activeOrgId || switching) return;
    setSwitching(true);
    try {
      await switchOrganization(organizationId);
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex w-full items-center gap-2 rounded-lg border border-border/60 bg-background px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
        disabled={switching}
      >
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-orange-500/15 text-xs font-semibold text-orange-600 dark:text-orange-400">
          {(active?.name ?? "?").charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 truncate font-medium">
          {active?.name ?? "No organization"}
        </span>
        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          Organizations
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {organizations.map((org) => (
          <DropdownMenuItem
            key={org.organizationId}
            onClick={() => handleSwitch(org.organizationId)}
          >
            <Check
              className={cn(
                "mr-2 h-3.5 w-3.5",
                org.organizationId === activeOrgId ? "opacity-100" : "opacity-0",
              )}
            />
            <span className="truncate">{org.name}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/onboarding/create-organization")}>
          <Plus className="mr-2 h-3.5 w-3.5" />
          New organization
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}