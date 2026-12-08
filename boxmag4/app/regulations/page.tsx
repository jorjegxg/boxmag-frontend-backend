import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import RegulationsClient from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("regulations");
}

export default function RegulationsPage() {
  return <RegulationsClient />;
}
