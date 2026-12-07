import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import HowToBuyClient from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("howToBuy");
}

export default function HowToBuyPage() {
  return <HowToBuyClient />;
}
