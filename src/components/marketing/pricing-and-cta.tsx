import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { KitefyIcon } from "@/components/brand/kitefy-logo";
import { PackageCard } from "@/components/marketing/package-card";
import { KITEFY_PACKAGES } from "@/lib/marketing/packages";

export function PricingAndCta() {
  return (
    <>
      {/* 06 — PREÇOS */}
      <section
        id="pacotes"
        aria-labelledby="pacotes-title"
        className="scroll-mt-20 border-b border-brand-border bg-brand-canvas"
      >
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <div className="mx-auto max-w-xl text-center">
            <h2
              id="pacotes-title"
              className="text-balance text-3xl font-semibold tracking-[-0.025em] text-brand-navy sm:text-4xl"
            >
              Planos simples para acompanhar seu ritmo.
            </h2>
            <p className="mt-3 text-base text-brand-navy-soft">
              Sem fidelidade. Troque de plano ou adicione créditos extras quando precisar.
            </p>
          </div>

          <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-3">
            {KITEFY_PACKAGES.map((pkg) => (
              <div key={pkg.id} className={pkg.highlighted ? "lg:-mt-3 lg:mb-3" : undefined}>
                <PackageCard pkg={pkg} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 07 — CTA FINAL */}
      <section aria-labelledby="cta-final-title" className="bg-brand-navy">
        <div className="mx-auto max-w-4xl px-5 py-16 text-center sm:py-24">
          <h2
            id="cta-final-title"
            className="text-balance text-3xl font-semibold tracking-[-0.025em] text-white sm:text-5xl"
          >
            Comece a criar com inteligência.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base text-white/75">
            Estruture sua marca uma vez e produza conteúdos prontos todos os dias.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/login" className="kitefy-cta">
              Começar agora
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Rodapé enxuto com assinatura M3D Multidev */}
      <footer className="border-t border-brand-border bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 py-8 text-xs text-[var(--brand-text-muted-strong)] sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <div className="flex items-center gap-2">
              <KitefyIcon size={20} />
              <span className="font-medium text-brand-navy">Kitefy</span>
              <span>· Marketing com contexto.</span>
            </div>
            <span className="hidden text-brand-border sm:inline">|</span>
            <a
              href="https://www.m3dmultidev.com.br"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-brand-border/80 bg-brand-canvas/60 px-2.5 py-1 transition-colors hover:border-brand-navy/30 hover:bg-brand-canvas"
              aria-label="Desenvolvido por M3D Multidev"
            >
              <span className="text-[11px] text-[var(--brand-text-muted-strong)]">Desenvolvido por</span>
              <Image
                src="/m3d-multidev-logo.png"
                alt="M3D Multidev"
                width={84}
                height={22}
                className="h-5 w-auto object-contain"
              />
            </a>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/pricing" className="hover:text-brand-navy">
              Preços
            </Link>
            <Link href="/privacidade" className="hover:text-brand-navy">
              Privacidade
            </Link>
            <Link href="/termos" className="hover:text-brand-navy">
              Termos
            </Link>
            <Link href="/login" className="font-medium text-brand-navy hover:text-brand-signal-text">
              Entrar
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
