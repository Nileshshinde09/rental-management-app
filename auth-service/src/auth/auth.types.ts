import type { Request } from 'express';

export interface AuthContext {
  sessionId: string;
  userId: string;
  activeOrganizationId: string | null;
}

export interface AuthenticatedRequest extends Request {
  auth: AuthContext;
}