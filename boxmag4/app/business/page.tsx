import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import BusinessClient from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("business");
}

export default function BusinessPage() {
  return <BusinessClient />;
}
