import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client page, so its metadata lives here. Kept out of the index (noindex),
// but crawlable so Google can read the tag — see robots.ts.
export const metadata: Metadata = buildMetadata({
  title: "Create an account",
  description: "Create a free Boxmag customer account to order corrugated boxes faster, save delivery addresses, track your orders and reorder in one click.",
  path: "/registration",
  noIndex: true,
});

export default function RegistrationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
