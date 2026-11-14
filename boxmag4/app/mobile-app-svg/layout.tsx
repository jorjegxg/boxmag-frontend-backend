import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Client page, so its metadata lives here. Kept out of the index (noindex),
// but crawlable so Google can read the tag — see robots.ts.
export const metadata: Metadata = buildMetadata({
  title: "Mobile app preview",
  description: "Boxmag mobile app interface preview.",
  path: "/mobile-app-svg",
  noIndex: true,
});

export default function MobileAppSvgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
