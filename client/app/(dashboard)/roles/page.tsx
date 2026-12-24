"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Shield, Pencil, Trash2 } from "lucide-react";
import {
  createRole,
  deleteRole,
  listPermissions,
  listRoles,
  updateRole,
  type Permission,
  type Role,
} from "@/lib/api/roles";
import { ApiError } from "@/lib/api/client";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";

type DialogMode = "create" | "edit" | null;

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[] | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(
    new Set(),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    try {
      const [r, p] = await Promise.all([listRoles(), listPermissions()]);
      setRoles(r);
      setPermissions(p);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load roles");
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setDialogMode("create");
    setEditingRole(null);
    setRoleName("");
    setRoleDescription("");
    setSelectedPermissions(new Set());
    setFormError(null);
  }

  function openEdit(role: Role) {
    setDialogMode("edit");
    setEditingRole(role);
    setRoleName(role.name);
    setRoleDescription(role.description ?? "");
    setSelectedPermissions(new Set(role.permissions));
    setFormError(null);
  }

  function togglePermission(key: string) {
    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function handleSave() {
    if (!roleName.trim()) {
      setFormError("Role name is required");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (dialogMode === "create") {
        await createRole({
          name: roleName.trim(),
          description: roleDescription.trim() || undefined,
          permissionKeys: Array.from(selectedPermissions),
        });
      } else if (dialogMode === "edit" && editingRole) {
        await updateRole(editingRole.id, {
          name: roleName.trim(),
          description: roleDescription.trim() || undefined,
          permissionKeys: Array.from(selectedPermissions),
        });
      }
      setDialogMode(null);
      await load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save role");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(role: Role) {
    setDeletingId(role.id);
    try {
      await deleteRole(role.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete role");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Roles"
        description="Define what each role can do in this organization."
      >
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          New role
        </Button>
      </PageHeader>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {roles === null ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {roles.map((role) => (
            <div
              key={role.id}
              className="rounded-xl border border-border/60 bg-card p-5"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-orange-500/10">
                    <Shield className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-medium">{role.name}</h3>
                      {role.isSystem && (
                        <Badge variant="outline" className="text-[10px]">
                          System
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {role.memberCount} member
                      {role.memberCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                {!role.isSystem && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => openEdit(role)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(role)}
                      disabled={deletingId === role.id}
                    >
                      {deletingId === role.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                )}
              </div>

              {role.description && (
                <p className="mt-3 text-sm text-muted-foreground">
                  {role.description}
                </p>
              )}

              {role.permissions.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {role.permissions.map((key) => (
                    <Badge
                      key={key}
                      variant="secondary"
                      className="font-mono text-[10px]"
                    >
                      {key}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={dialogMode !== null}
        onOpenChange={(open) => !open && setDialogMode(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === "create" ? "Create role" : "Edit role"}
            </DialogTitle>
            <DialogDescription>
              Choose a name and pick the permissions this role grants.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="role-name">Name</Label>
              <Input
                id="role-name"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                disabled={saving}
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role-description">Description (optional)</Label>
              <Textarea
                id="role-description"
                value={roleDescription}
                onChange={(e) => setRoleDescription(e.target.value)}
                disabled={saving}
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label>Permissions</Label>
              <div className="max-h-60 space-y-1.5 overflow-y-auto rounded-md border border-border/60 p-3">
                {permissions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No permissions configured yet.
                  </p>
                ) : (
                  permissions.map((perm) => (
                    <label
                      key={perm.key}
                      className="flex cursor-pointer items-start gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPermissions.has(perm.key)}
                        onChange={() => togglePermission(perm.key)}
                        disabled={saving}
                        className="mt-0.5"
                      />
                      <span className="min-w-0">
                        <span className="block font-mono text-xs">{perm.key}</span>
                        {perm.description && (
                          <span className="block text-xs text-muted-foreground">
                            {perm.description}
                          </span>
                        )}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogMode(null)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {dialogMode === "create" ? "Create role" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}