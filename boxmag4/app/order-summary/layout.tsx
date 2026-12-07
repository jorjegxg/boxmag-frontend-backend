import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client page, so its metadata lives here. Kept out of the index (noindex),
// but crawlable so Google can read the tag — see robots.ts.
export const metadata: Metadata = buildMetadata({
  title: "Order summary",
  description: "Review your custom corrugated box configuration, add your company and contact details, and send the B2B order request to the Boxmag team.",
  path: "/order-summary",
  noIndex: true,
});

export default function OrderSummaryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
