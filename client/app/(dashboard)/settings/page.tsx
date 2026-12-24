"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, AlertTriangle } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import {
  deleteOrganization,
  updateOrganization,
} from "@/lib/api/organizations";
import { ApiError } from "@/lib/api/client";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function SettingsPage() {
  const router = useRouter();
  const organizations = useAuthStore((s) => s.organizations);
  const activeOrgId = useAuthStore((s) => s.activeOrganizationId);
  const setOrganizations = useAuthStore((s) => s.setOrganizations);
  const clear = useAuthStore((s) => s.clear);

  const activeOrg = organizations.find((o) => o.organizationId === activeOrgId);

  const [name, setName] = useState(activeOrg?.name ?? "");
  const [slug, setSlug] = useState(activeOrg?.slug ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  if (!activeOrg) {
    return (
      <>
        <PageHeader title="Settings" />
        <Alert>
          <AlertDescription>No active organization selected.</AlertDescription>
        </Alert>
      </>
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setSaving(true);

    try {
      await updateOrganization(activeOrg!.organizationId, {
        name: name.trim(),
        slug: slug.trim(),
      });
      // Update the store so the sidebar reflects the new name immediately
      setOrganizations(
        organizations.map((o) =>
          o.organizationId === activeOrg!.organizationId
            ? { ...o, name: name.trim(), slug: slug.trim() }
            : o,
        ),
      );
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("That slug is already taken.");
      } else {
        setError(err instanceof ApiError ? err.message : "Failed to save");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (deleteConfirm !== activeOrg!.name) return;
    setDeleting(true);
    try {
      await deleteOrganization(activeOrg!.organizationId);
      clear();
      router.replace("/login");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete");
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Settings"
        description="Configure this organization's details."
      />

      <div className="max-w-2xl space-y-6">
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-border/60 bg-card p-6"
        >
          <h3 className="text-sm font-medium">Organization details</h3>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {success && (
            <Alert className="border-emerald-500/40 bg-emerald-500/5">
              <AlertDescription className="text-emerald-700 dark:text-emerald-400">
                Settings saved.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="org-name">Name</Label>
            <Input
              id="org-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="org-slug">Workspace URL</Label>
            <div className="flex h-9 w-full items-center rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm">
              <span className="select-none text-muted-foreground">
                tenancy.app/
              </span>
              <input
                id="org-slug"
                value={slug}
                onChange={(e) =>
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                }
                disabled={saving}
                className="flex-1 border-0 bg-transparent focus:outline-none disabled:cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </div>
        </form>

        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <div className="flex-1">
              <h3 className="text-sm font-medium">Delete organization</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Permanently delete this organization, its members, invitations,
                and custom roles. This cannot be undone.
              </p>
              <Button
                variant="destructive"
                size="sm"
                className="mt-3"
                onClick={() => setDeleteOpen(true)}
              >
                Delete organization
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {activeOrg.name}?</DialogTitle>
            <DialogDescription>
              This is permanent. All members will lose access immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="delete-confirm">
              Type <span className="font-mono font-medium">{activeOrg.name}</span>{" "}
              to confirm
            </Label>
            <Input
              id="delete-confirm"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              disabled={deleting}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteOpen(false);
                setDeleteConfirm("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteConfirm !== activeOrg.name || deleting}
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}