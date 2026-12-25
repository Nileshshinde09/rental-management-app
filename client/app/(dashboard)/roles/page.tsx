"use client";
import { useEffect, useState } from "react";
import { Loader2, Plus, Shield, Pencil, Trash2, Lock } from "lucide-react";
import {
  deleteRole,
  listPermissions,
  listRoles,
  type Permission,
  type Role,
} from "@/lib/api/roles";
import { ApiError } from "@/lib/api/client";
import { useAuthStore } from "@/stores/auth-store";
import { PageHeader } from "@/components/dashboard/page-header";
import { RoleFormDialog } from "@/components/dashboard/role-form-dialog";
import { Button } from "@/components/ui/button";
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

/** Owners and admins can manage roles; members cannot. */
const MANAGE_ROLE_NAMES = new Set(["owner", "admin"]);

export default function RolesPage() {
  const organizations = useAuthStore((s) => s.organizations);
  const activeOrgId = useAuthStore((s) => s.activeOrganizationId);
  const activeOrg = organizations.find((o) => o.organizationId === activeOrgId);
  const canManage = activeOrg ? MANAGE_ROLE_NAMES.has(activeOrg.role) : false;

  const [roles, setRoles] = useState<Role[] | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [noAccess, setNoAccess] = useState(false);

  const [dialogMode, setDialogMode] = useState<"create" | "edit" | null>(null);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setError(null);
    try {
      const [r, p] = await Promise.all([listRoles(), listPermissions()]);
      setRoles(r);
      setPermissions(p);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setNoAccess(true);
          setRoles([]);
          return;
        }
        if (err.status === 401) {
          setError("Your session has expired. Please sign in again.");
          return;
        }
        setError(err.message);
      } else {
        setError("Failed to load roles");
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditingRole(null);
    setDialogMode("create");
  }

  function openEdit(role: Role) {
    setEditingRole(role);
    setDialogMode("edit");
  }

  async function handleDialogSuccess() {
    await load();
    setEditingRole(null);
    setDialogMode(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteRole(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setDeleteTarget(null);
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setError("You need admin permissions to delete roles.");
        } else if (err.status === 409) {
          setError(
            "This role still has members assigned to it. Reassign them before deleting.",
          );
        } else if (err.status === 404) {
          setError(
            "Role not found — it may have been deleted by someone else.",
          );
          await load();
        } else {
          setError(err.message);
        }
      } else {
        setError("Failed to delete role");
      }
    } finally {
      setDeleting(false);
    }
  }

  // ─── No-access state (user lacks `roles:read` permission) ──────
  if (noAccess) {
    return (
      <>
        <PageHeader
          title="Roles"
          description="Define what each role can do in this organization."
        />
        <div className="rounded-xl border border-dashed border-border/60 bg-muted/20 p-12 text-center">
          <span className="mx-auto inline-grid h-12 w-12 place-items-center rounded-full bg-muted">
            <Lock className="h-5 w-5 text-muted-foreground" />
          </span>
          <h3 className="mt-4 text-sm font-medium">
            You don&apos;t have access to roles
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Ask an organization owner or admin to grant you the{" "}
            <span className="font-mono">roles:read</span> permission.
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Roles"
        description={
          canManage
            ? "Define what each role can do in this organization."
            : "View-only — you don't have permission to modify roles."
        }
      >
        {canManage && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            New role
          </Button>
        )}
      </PageHeader>

      {!canManage && !noAccess && (
        <Alert className="mb-4">
          <AlertDescription className="text-xs">
            You can view roles but need{" "}
            <span className="font-mono">roles:manage</span> to create, edit, or
            delete them.
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {roles === null ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : roles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/60 bg-muted/20 p-12 text-center">
          <span className="mx-auto inline-grid h-12 w-12 place-items-center rounded-full bg-muted">
            <Shield className="h-5 w-5 text-muted-foreground" />
          </span>
          <h3 className="mt-4 text-sm font-medium">No roles yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            {canManage
              ? "Create a role to assign permissions to your team members."
              : "Ask an admin to create roles for this organization."}
          </p>
          {canManage && (
            <Button size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Create role
            </Button>
          )}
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
                {!role.isSystem && canManage && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => openEdit(role)}
                      aria-label={`Edit ${role.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(role)}
                      aria-label={`Delete ${role.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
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

      {/* Create / Edit dialog — only rendered when user can manage */}
      {canManage && (
        <RoleFormDialog
          open={dialogMode !== null}
          onOpenChange={(open) => {
            if (!open) {
              setDialogMode(null);
              setEditingRole(null);
            }
          }}
          mode={dialogMode === "edit" ? "edit" : "create"}
          role={editingRole}
          permissions={permissions}
          onSuccess={handleDialogSuccess}
        />
      )}

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleteTarget?.name}?</DialogTitle>
            <DialogDescription>
              {(deleteTarget?.memberCount ?? 0) > 0 ? (
                <>
                  This role is assigned to{" "}
                  <span className="font-medium text-foreground">
                    {deleteTarget?.memberCount} member
                    {deleteTarget?.memberCount === 1 ? "" : "s"}
                  </span>
                  . Reassign them before deleting.
                </>
              ) : (
                "This action cannot be undone. Any users assigned to this role will need to be reassigned."
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting || (deleteTarget?.memberCount ?? 0) > 0}
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
