import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import ContactClient from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("contact");
}

export default function ContactPage() {
  return <ContactClient />;
}
