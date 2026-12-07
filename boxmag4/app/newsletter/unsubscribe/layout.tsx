import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client page, so its metadata lives here. Kept out of the index (noindex),
// but crawlable so Google can read the tag — see robots.ts.
export const metadata: Metadata = buildMetadata({
  title: "Unsubscribe from newsletter",
  description: "Manage your Boxmag newsletter subscription: confirm that you want to stop receiving news and offers about corrugated packaging by email.",
  path: "/newsletter/unsubscribe",
  noIndex: true,
});

export default function NewsletterUnsubscribeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
