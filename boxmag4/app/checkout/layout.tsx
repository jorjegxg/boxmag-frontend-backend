import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";

// The checkout pages are client components, so their metadata lives here.
export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("checkout");
}

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
