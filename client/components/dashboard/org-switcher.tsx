"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { me, switchOrganization } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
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
  const [switching, setSwitching] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const active = organizations.find((o) => o.organizationId === activeOrgId);

  async function handleSwitch(organizationId: string) {
    if (organizationId === activeOrgId || switching) return;
    setSwitching(organizationId);
    setError(null);
    try {
      await switchOrganization(organizationId);
      router.refresh();
    } catch (err) {
      console.error("[OrgSwitcher] failed to switch:", err);
      setError(
        err instanceof ApiError
          ? err.message
          : "Couldn't switch organization. Try again.",
      );
      setTimeout(() => setError(null), 4000);
    } finally {
      setSwitching(null);
    }
  }

  return (
    <div className="relative">
      <DropdownMenu>
        <DropdownMenuTrigger
          className="flex w-full items-center gap-2 rounded-lg border border-border/60 bg-background px-3 py-2 text-left text-sm transition-colors hover:bg-accent disabled:opacity-70"
          disabled={switching !== null}
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-orange-500/15 text-xs font-semibold text-orange-600 dark:text-orange-400">
            {(active?.name ?? "?").charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1 truncate font-medium">
            {switching ? "Switching…" : (active?.name ?? "No organization")}
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </DropdownMenuTrigger>

        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
              Organizations
            </DropdownMenuLabel>
            {organizations.map((org) => (
              <DropdownMenuItem
                key={org.organizationId}
                onClick={() => {
                  void handleSwitch(org.organizationId);
                }}
                disabled={switching !== null}
              >
                <Check
                  className={cn(
                    "mr-2 h-3.5 w-3.5",
                    org.organizationId === activeOrgId
                      ? "opacity-100"
                      : "opacity-0",
                  )}
                />
                <span className="truncate">{org.name}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>

          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => {
              router.push("/organizations/new");
            }}
          >
            <Plus className="mr-2 h-3.5 w-3.5" />
            New organization
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {error && (
        <p
          role="alert"
          className="absolute left-0 right-0 top-full mt-1 rounded-md border border-destructive/40 bg-destructive/5 px-2 py-1 text-[11px] text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}
