"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { createOrganization } from "@/lib/api/organizations";
import { me, switchOrganization } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const slugSchema = z
  .string()
  .min(3, "At least 3 characters")
  .max(50, "At most 50 characters")
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    "Lowercase letters, numbers, and hyphens only",
  );

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(255),
  slug: slugSchema,
});

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
}

export function CreateOrganizationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; slug?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Auto-generate slug from name until the user edits the slug
  useEffect(() => {
    if (!slugTouched) {
      setSlug(slugify(name));
    }
  }, [name, slugTouched]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setErrors({});

    const parsed = schema.safeParse({ name, slug });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({ name: flat.name?.[0], slug: flat.slug?.[0] });
      return;
    }

    setLoading(true);
    try {
      const org = await createOrganization(parsed.data);
      // Best-effort: switch the session to the newly created org
      try {
        await switchOrganization(org.id);
        await me();
      } catch {
        // Non-fatal — user can switch later
      }
      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setErrors({ slug: "This URL is already taken" });
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError("Unable to create organization. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <p className="text-xs font-medium uppercase tracking-widest text-orange-600 dark:text-orange-400">
          Getting started
        </p>
        <h1 className="mt-2 font-mono text-3xl font-normal tracking-tight">
          Set up your workspace
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create an organization to represent your properties and team.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <Label htmlFor="name">Organization name</Label>
          <Input
            id="name"
            type="text"
            autoComplete="organization"
            placeholder="Acme Properties"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            aria-invalid={!!errors.name}
            disabled={loading}
            autoFocus
          />
          {errors.name && (
            <p className="text-xs text-destructive">{errors.name}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="slug">Workspace URL</Label>
          <div
            className={cn(
              "flex h-9 w-full items-center rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-within:ring-1 focus-within:ring-ring",
              errors.slug ? "border-destructive" : "border-input",
              loading && "opacity-50",
            )}
          >
            <span className="select-none text-muted-foreground">
              tenancy.app/
            </span>
            <input
              id="slug"
              type="text"
              value={slug}
              onChange={(e) => {
                setSlug(
                  e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                );
                setSlugTouched(true);
                setErrors((prev) => ({ ...prev, slug: undefined }));
              }}
              onBlur={() => setSlug(slugify(slug))}
              placeholder="your-slug"
              disabled={loading}
              aria-invalid={!!errors.slug}
              className="flex-1 border-0 bg-transparent focus:outline-none disabled:cursor-not-allowed"
            />
          </div>
          {errors.slug ? (
            <p className="text-xs text-destructive">{errors.slug}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              This is how your team will access the workspace. You can change it
              later.
            </p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {loading ? "Creating…" : "Create organization"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link
          href="/onboarding/join-organization"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Or join an existing organization
        </Link>
      </p>
    </div>
  );
}
