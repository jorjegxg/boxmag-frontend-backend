import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import BoxesFefcoClient from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("boxesfefco");
}

export default function BoxesFefcoPage() {
  return <BoxesFefcoClient />;
}
