import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import DeliveryClient from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("delivery");
}

export default function DeliveryPage() {
  return <DeliveryClient />;
}
