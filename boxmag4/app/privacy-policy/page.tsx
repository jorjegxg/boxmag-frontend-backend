import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import PrivacyPolicyClient from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("privacyPolicy");
}

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyClient />;
}
