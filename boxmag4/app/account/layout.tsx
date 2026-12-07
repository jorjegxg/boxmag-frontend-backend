import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";

// The account pages are client components, so their metadata lives here.
export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("account");
}

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
