import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client-only page: this server layout exists only to give it its own
// title and keep it out of search results.
export const metadata: Metadata = buildMetadata({
  title: "Order Received",
  description: "Your custom box order was sent to Boxmag. We will contact you with an offer.",
  path: "/business/order-success",
  noIndex: true,
});

export default function OrderSuccessLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
