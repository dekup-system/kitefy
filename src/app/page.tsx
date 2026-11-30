import type { Metadata } from "next";
import { HomeNav } from "@/components/marketing/home-nav";
import { HeroSection } from "@/components/marketing/hero-section";
import { ContentShowcase } from "@/components/marketing/content-showcase";
import { ExperienceAndIntelligence } from "@/components/marketing/experience-and-intelligence";
import { PricingAndCta } from "@/components/marketing/pricing-and-cta";

export const metadata: Metadata = {
  title: "Kitefy — Marketing que entende sua marca",
  description:
    "Crie posts, carrosséis, roteiros, artigos e páginas com contexto, estratégia e inteligência — sem começar do zero.",
  alternates: {
    canonical: "https://www.kitefy.com.br/",
  },
  openGraph: {
    title: "Kitefy — Marketing que entende sua marca",
    description:
      "Você traz a ideia. A Kitefy cuida do contexto e entrega conteúdos prontos para editar e publicar.",
    url: "https://www.kitefy.com.br",
    locale: "pt_BR",
    type: "website",
  },
};

export default function KitefyLandingPage() {
  return (
    <div data-surface="kitefy-light" className="min-h-dvh overflow-x-hidden bg-background">
      <HomeNav />
      <main>
        <HeroSection />
        <ContentShowcase />
        <ExperienceAndIntelligence />
        <PricingAndCta />
      </main>
    </div>
  );
}
