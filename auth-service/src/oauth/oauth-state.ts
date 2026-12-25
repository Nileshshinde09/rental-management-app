import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { OAuthError } from './oauth.types';

/**
 * CSRF protection for the redirect flow without server-side sessions:
 * a random nonce is sent to the provider as `state` AND set as an httpOnly cookie.
 * On the way back both must match, which proves the callback belongs to the browser that started it.
 */
const COOKIE = 'oauth_state';
const TTL_MS = 10 * 60 * 1000;

export interface OAuthRequest extends Request {
  oauthState?: string;
}

const cookieOptions = (secure: boolean) =>
  ({ httpOnly: true, sameSite: 'lax', secure, path: '/' }) as const; // Lax: sent on the top-level redirect back from the provider

function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

export function beginOAuthState(req: OAuthRequest, res: Response, secure: boolean): void {
  const nonce = randomBytes(24).toString('base64url');
  res.cookie(COOKIE, nonce, { ...cookieOptions(secure), maxAge: TTL_MS });
  req.oauthState = nonce;
}

export function verifyOAuthState(req: OAuthRequest, res: Response, secure: boolean): void {
  const fromCookie = readCookie(req.headers.cookie, COOKIE);
  const fromQuery = typeof req.query.state === 'string' ? req.query.state : undefined;
  res.clearCookie(COOKIE, cookieOptions(secure)); // single use, whatever happens next

  if (!fromCookie || !fromQuery) throw new OAuthError('invalid_state');
  const a = Buffer.from(fromCookie);
  const b = Buffer.from(fromQuery);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new OAuthError('invalid_state');
}

/** The provider redirects back with ?code=... on success or ?error=... when the person said no. */
export const isOAuthCallback = (req: Request) => 'code' in req.query || 'error' in req.query;