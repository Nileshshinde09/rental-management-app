export { cn } from "cn";
export enum AuthStrategy {
  CREDENTIALS = "credentials",
  GOOGLE = "google",
  META = "meta",
}

// Values array derived from the enum — single source of truth
export const AUTH_STRATEGIES = Object.values(AuthStrategy) as [
  AuthStrategy,
  ...AuthStrategy[],
];
