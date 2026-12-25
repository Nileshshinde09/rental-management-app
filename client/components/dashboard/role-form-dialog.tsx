"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  createRole,
  updateRole,
  type Permission,
  type Role,
} from "@/lib/api/roles";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  role?: Role | null;
  permissions: Permission[];
  onSuccess: (role: Role) => void;
};

/**
 * Groups permissions by their prefix (the part before `:`).
 * e.g. `members:invite` → "members", `roles:create` → "roles"
 */
function groupPermissions(permissions: Permission[]) {
  const groups = new Map<string, Permission[]>();
  for (const perm of permissions) {
    const prefix = perm.key.split(":")[0] || "other";
    if (!groups.has(prefix)) groups.set(prefix, []);
    groups.get(prefix)!.push(perm);
  }
  return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
}

function humanizeGroup(prefix: string): string {
  return prefix.charAt(0).toUpperCase() + prefix.slice(1);
}

export function RoleFormDialog({
  open,
  onOpenChange,
  mode,
  role,
  permissions,
  onSuccess,
}: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Reset form state when the dialog opens
  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && role) {
      setName(role.name);
      setDescription(role.description ?? "");
      setSelected(new Set(role.permissions));
    } else {
      setName("");
      setDescription("");
      setSelected(new Set());
    }
    setError(null);
    setSaving(false);
  }, [open, mode, role]);

  const groups = useMemo(() => groupPermissions(permissions), [permissions]);

  function toggle(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleGroup(prefix: string, items: Permission[]) {
    const allOn = items.every((p) => selected.has(p.key));
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOn) {
        items.forEach((p) => next.delete(p.key));
      } else {
        items.forEach((p) => next.add(p.key));
      }
      return next;
    });
  }

  async function handleSave() {
    if (!name.trim()) {
      setError("Role name is required");
      return;
    }
    if (name.trim().length < 2) {
      setError("Role name must be at least 2 characters");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        permissionKeys: Array.from(selected),
      };

      const result =
        mode === "create" && role
          ? await updateRole(role.id, payload)
          : mode === "edit" && role
            ? await updateRole(role.id, payload)
            : await createRole(payload);

      onSuccess(result);
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setError("You need admin permissions to save changes to roles.");
        } else if (err.status === 409) {
          setError("A role with this name already exists.");
        } else if (err.status === 404) {
          setError("This role no longer exists. It may have been deleted.");
        } else if (err.status === 400) {
          setError(err.message || "Invalid input. Check the form fields.");
        } else {
          setError(err.message);
        }
      } else {
        setError("Unable to save role. Please try again.");
      }
    }
  }

  const isSystemLocked = mode === "edit" && role?.isSystem;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Create role" : `Edit ${role?.name ?? "role"}`}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Define a new role and pick the permissions it grants."
              : isSystemLocked
                ? "System roles are locked. Duplicate this role to create a customized version."
                : "Update the role's name, description, or permissions."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="role-name">Name</Label>
            <Input
              id="role-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={saving || isSystemLocked}
              placeholder="e.g. Property Manager"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="role-description">Description (optional)</Label>
            <Textarea
              id="role-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={saving || isSystemLocked}
              rows={2}
              placeholder="What is this role responsible for?"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Permissions</Label>
              {selected.size > 0 && (
                <span className="text-xs text-muted-foreground">
                  {selected.size} selected
                </span>
              )}
            </div>

            {permissions.length === 0 ? (
              <p className="rounded-md border border-border/60 p-3 text-xs text-muted-foreground">
                No permissions configured yet.
              </p>
            ) : (
              <div className="max-h-72 space-y-4 overflow-y-auto rounded-md border border-border/60 p-3">
                {groups.map(([prefix, items]) => {
                  const allOn = items.every((p) => selected.has(p.key));
                  const someOn =
                    !allOn && items.some((p) => selected.has(p.key));

                  return (
                    <div key={prefix}>
                      <button
                        type="button"
                        onClick={() => toggleGroup(prefix, items)}
                        disabled={saving || isSystemLocked}
                        className={cn(
                          "mb-1.5 flex w-full items-center justify-between rounded px-1 py-1 text-left text-xs font-semibold uppercase tracking-widest transition-colors",
                          isSystemLocked
                            ? "text-muted-foreground cursor-not-allowed"
                            : "text-muted-foreground hover:bg-accent hover:text-foreground",
                        )}
                      >
                        <span>{humanizeGroup(prefix)}</span>
                        {!isSystemLocked && (
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[10px]",
                              allOn &&
                                "border-orange-500/40 bg-orange-500/10 text-orange-600 dark:text-orange-400",
                              someOn &&
                                "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
                            )}
                          >
                            {allOn ? "All" : someOn ? "Some" : "None"}
                          </Badge>
                        )}
                      </button>
                      <div className="space-y-1">
                        {items.map((perm) => (
                          <label
                            key={perm.key}
                            className={cn(
                              "flex cursor-pointer items-start gap-2 rounded px-2 py-1.5 text-sm",
                              isSystemLocked
                                ? "cursor-not-allowed opacity-60"
                                : "hover:bg-accent",
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={selected.has(perm.key)}
                              onChange={() => toggle(perm.key)}
                              disabled={saving || isSystemLocked}
                              className="mt-0.5"
                            />
                            <span className="min-w-0">
                              <span className="block font-mono text-xs">
                                {perm.key}
                              </span>
                              {perm.description && (
                                <span className="block text-xs text-muted-foreground">
                                  {perm.description}
                                </span>
                              )}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving || isSystemLocked}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "create" ? "Create role" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
