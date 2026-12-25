export type OAuthProvider = 'google' | 'credentials' | 'meta';

/** What a provider told us about the person, normalized so the rest of the code is provider-agnostic. */
export interface OAuthProfile {
  provider: OAuthProvider;
  providerUserId: string;
  email: string | null;
  /** true only when the provider vouches that the person controls this address */
  emailVerified: boolean;
  name: string | null;
}

/** Codes the frontend receives as /login?error=<code>. */
export type OAuthErrorCode =
  | 'access_denied' // the person cancelled, or the provider refused
  | 'invalid_state' // cookie and state parameter don't match: possible login CSRF
  | 'email_required' // the provider gave no email, and we can't create an account without one
  | 'account_exists' // an account with this email exists and the provider can't vouch for the address
  | 'account_disabled'
  | 'not_enabled' // this provider isn't configured on the server
  | 'oauth_failed';

export class OAuthError extends Error {
  constructor(readonly code: OAuthErrorCode) {
    super(code);
  }
}
