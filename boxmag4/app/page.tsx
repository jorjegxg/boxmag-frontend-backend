import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import { getRequestLanguage } from "@/lib/i18n-server";
import { HomeHeroSection } from "./home/hero-section";
import HomeBelowFold from "./page-client";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("home");
}

export default async function HomePage() {
  const language = await getRequestLanguage();

  return (
    <>
      <HomeHeroSection language={language} />
      <HomeBelowFold />
    </>
  );
}
