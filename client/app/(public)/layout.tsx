import { AuthShell } from "@/components/auth/auth-shell";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthShell>{children}</AuthShell>;
}