import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client-only page: this server layout exists only to give it its own
// title and keep it out of search results.
export const metadata: Metadata = buildMetadata({
  title: "Create an Account",
  description: "Create a Boxmag customer account to track orders and save addresses.",
  path: "/registration",
  noIndex: true,
});

export default function RegistrationLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
