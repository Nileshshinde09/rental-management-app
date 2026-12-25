"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const INVITE_KEY = "tenancy.oauth.invite";

/* ─── Brand icons (inline SVG, no react-icons) ─────────────────────────── */

function GoogleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...props}>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function FacebookIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="#1877F2" aria-hidden {...props}>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function AppleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

/* ─── Providers config ─────────────────────────────────────────────────── */

const providers = [
  { id: "google", name: "Google", Icon: GoogleIcon, enabled: true },
  { id: "facebook", name: "Facebook", Icon: FacebookIcon, enabled: true },
  { id: "apple", name: "Apple", Icon: AppleIcon, enabled: false },
] as const;

type ProviderId = (typeof providers)[number]["id"];

/* ─── Component ────────────────────────────────────────────────────────── */

export function SocialLoginButtons() {
  const searchParams = useSearchParams();
  const [busy, setBusy] = useState<ProviderId | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const inviteToken = searchParams.get("invite");

  function handleClick(id: ProviderId, name: string, enabled: boolean) {
    // Disabled provider — show a quiet hint instead of a redirect
    if (!enabled) {
      setFeedback(`${name} sign-in coming soon`);
      setTimeout(() => setFeedback(null), 2500);
      return;
    }

    setBusy(id);

    // Preserve the invite token across the OAuth round-trip (browser navigates away)
    if (inviteToken) {
      sessionStorage.setItem(INVITE_KEY, inviteToken);
    }

    // Browser navigation to NestJS OAuth initiation — no fetch, so CORS doesn't apply
    window.location.href = `${API_URL}/auth/${id}`;
  }

  return (
    <div className="mt-6">
      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border/60" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            Or continue with
          </span>
        </div>
      </div>

      {/* Buttons */}
      <div className="mt-6 grid grid-cols-3 gap-3">
        {providers.map(({ id, name, Icon, enabled }) => (
          <Button
            key={id}
            type="button"
            variant="outline"
            onClick={() => handleClick(id, name, enabled)}
            disabled={busy !== null}
            aria-label={`Continue with ${name}`}
            className="gap-2"
          >
            {busy === id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Icon className="h-4 w-4" />
            )}
            <span className="text-sm">{name}</span>
          </Button>
        ))}
      </div>

      {/* Inline feedback (for disabled providers) */}
      {feedback && (
        <p
          className="mt-3 text-center text-xs text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          {feedback}
        </p>
      )}
    </div>
  );
}