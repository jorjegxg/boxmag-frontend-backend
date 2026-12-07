import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client page, so its metadata lives here. Kept out of the index (noindex),
// but crawlable so Google can read the tag — see robots.ts.
export const metadata: Metadata = buildMetadata({
  title: "Reset password",
  description: "Set a new password for your Boxmag customer account using the secure link from your email, then sign in to order and track your boxes.",
  path: "/reset-password",
  noIndex: true,
});

export default function ResetPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
