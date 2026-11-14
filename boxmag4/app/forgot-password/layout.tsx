import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client page, so its metadata lives here. Kept out of the index (noindex),
// but crawlable so Google can read the tag — see robots.ts.
export const metadata: Metadata = buildMetadata({
  title: "Forgot password",
  description: "Request a link to reset your Boxmag account password.",
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
