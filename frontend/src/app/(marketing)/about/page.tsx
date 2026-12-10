import type { Metadata } from "next";
import { Hero, Impact, HowItWorks, Roadmap, Faq, Cta } from "@/components/marketing/sections";
import { Features, Safety } from "@/components/marketing/interactive";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "About",
  description: site.description,
  alternates: { canonical: "/about" },
};

/** Product landing page. The app itself (blueprint routes) starts at "/". */
export default function AboutPage() {
  return (
    <>
      <Hero />
      <Impact />
      <HowItWorks />
      <Features />
      <Safety />
      <Roadmap />
      <Faq />
      <Cta />
    </>
  );
}
