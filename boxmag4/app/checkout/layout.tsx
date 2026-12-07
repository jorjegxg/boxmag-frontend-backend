import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// The checkout pages are client components, so their metadata lives here.
export const metadata: Metadata = buildMetadata({
  title: "Checkout",
  description: "Review the boxes in your cart, enter delivery and billing details, choose a shipping method and pay securely by card for your Boxmag order.",
  path: "/checkout",
  noIndex: true,
});

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
