import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client-only page: this server layout exists only to give it its own
// title and keep it out of search results.
export const metadata: Metadata = buildMetadata({
  title: "Order Summary",
  description: "Review your custom box configuration and send your B2B order to Boxmag.",
  path: "/order-summary",
  noIndex: true,
});

export default function OrderSummaryLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
