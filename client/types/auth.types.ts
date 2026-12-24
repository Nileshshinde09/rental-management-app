
export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  avatarUrl?: string | null;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
}

export interface AuthState {
  user: User | null;
  activeOrganization: Organization | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
}
