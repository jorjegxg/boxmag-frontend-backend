import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client-only page: this server layout exists only to give it its own
// title and keep it out of search results.
export const metadata: Metadata = buildMetadata({
  title: "Forgot Password",
  description: "Request a link to reset the password of your Boxmag account.",
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
