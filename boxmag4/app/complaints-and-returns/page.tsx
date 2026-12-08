import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import ComplaintsAndReturnsClient from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("complaintsAndReturns");
}

export default function ComplaintsAndReturnsPage() {
  return <ComplaintsAndReturnsClient />;
}
