import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";

// Client page, so its metadata lives here. Kept out of the index (noindex),
// but crawlable so Google can read the tag — see robots.ts.
export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("forgotPassword");
}

export default function ForgotPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
