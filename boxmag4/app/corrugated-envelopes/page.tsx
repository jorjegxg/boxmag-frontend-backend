import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import CorrugatedEnvelopesClient from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("corrugatedEnvelopes");
}

export default function CorrugatedEnvelopesPage() {
  return <CorrugatedEnvelopesClient />;
}
