import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import RegulationsClient from "./page-client";

export const metadata: Metadata = buildMetadata({
  title: "Terms & Regulations",
  description: "The terms and conditions for orders placed in the Boxmag online shop: ordering, prices, payment, delivery, withdrawal, warranty and complaints.",
  path: "/regulations",
});

export default function RegulationsPage() {
  return <RegulationsClient />;
}
