import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client-only page: this server layout exists only to give it its own
// title and keep it out of search results.
export const metadata: Metadata = buildMetadata({
  title: "Checkout",
  description: "Review your cart, choose shipping and pay securely for your Boxmag order.",
  path: "/checkout",
  noIndex: true,
});

export default function CheckoutLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
