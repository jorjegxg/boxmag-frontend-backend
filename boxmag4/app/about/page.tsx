import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import AboutClient from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("about");
}

export default function AboutPage() {
  return <AboutClient />;
}
