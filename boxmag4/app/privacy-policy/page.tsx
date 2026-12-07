import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import PrivacyPolicyClient from "./page-client";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy",
  description: "How Boxmag (REKO PACKAGING) collects, uses, stores and protects your personal data when you shop or contact us, and your rights under the GDPR.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyClient />;
}
