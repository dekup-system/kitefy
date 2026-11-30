import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroIntroVideo } from "@/components/marketing/hero-intro-video";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden border-b border-brand-border bg-brand-canvas"
    >
      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
        <div>
          <h1
            id="hero-title"
            className="text-balance text-[2.5rem] font-semibold leading-[1.06] tracking-[-0.035em] text-brand-navy sm:text-[3.5rem] lg:text-[4rem]"
          >
            Marketing que entende sua marca.
          </h1>

          <p className="mt-5 max-w-lg text-pretty text-lg leading-relaxed text-brand-navy-soft sm:text-[1.1875rem]">
            Crie conteúdos com contexto, estratégia e inteligência — sem começar do zero.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="#pacotes" className="kitefy-cta">
              Começar agora
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="#como-funciona"
              className="inline-flex h-[3.25rem] items-center justify-center rounded-[8px] px-5 text-base font-medium text-brand-navy transition-colors hover:text-brand-signal-text"
            >
              Ver como funciona
            </Link>
          </div>
        </div>

        <div className="relative">
          <HeroIntroVideo />
        </div>
      </div>
    </section>
  );
}
