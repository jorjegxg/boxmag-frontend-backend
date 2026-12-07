import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// The account pages are client components, so their metadata lives here.
export const metadata: Metadata = buildMetadata({
  title: "My Account",
  description: "Your Boxmag customer account: update your profile and company details, manage saved delivery addresses and follow the status of your orders.",
  path: "/account",
  noIndex: true,
});

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
