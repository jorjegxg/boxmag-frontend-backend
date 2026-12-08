import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client-only page: this server layout exists only to give it its own
// title and keep it out of search results.
export const metadata: Metadata = buildMetadata({
  title: "Reset Password",
  description: "Set a new password for your Boxmag account.",
  path: "/reset-password",
  noIndex: true,
});

export default function ResetPasswordLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
