import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client page, so its metadata lives here. Kept out of the index (noindex),
// but crawlable so Google can read the tag — see robots.ts.
export const metadata: Metadata = buildMetadata({
  title: "Order request sent",
  description: "Your custom box order request was received by Boxmag. Our B2B team will review it and contact you with a price offer shortly.",
  path: "/business/order-success",
  noIndex: true,
});

export default function BusinessOrderSuccessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
