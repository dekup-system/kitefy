import Link from "next/link";
import { ArrowRight, CheckCircle2, Layers, Radar, ShieldCheck } from "lucide-react";
import { HeroIntroVideo } from "@/components/marketing/hero-intro-video";

const HERO_PILLS = [
  {
    icon: Layers,
    title: "Design editável em camadas",
    detail: "5 direções de arte editoriais por geração, sem texto preso na imagem.",
  },
  {
    icon: Radar,
    title: "Dados reais do seu mercado",
    detail: "Cruza sua marca com Censo IBGE, buscas do Google e lacunas de concorrentes.",
  },
  {
    icon: ShieldCheck,
    title: "Segurança publicitária nativa",
    detail: "Filtro CONAR automático para proteger saúde, estética, direito e serviços.",
  },
] as const;

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden border-b border-brand-border bg-brand-canvas"
    >
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-5 sm:py-18 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-12 lg:py-22">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-signal/25 bg-white px-3.5 py-1 text-xs font-semibold text-brand-signal-text shadow-2xs">
            <span className="size-1.5 rounded-full bg-brand-signal" aria-hidden="true" />
            Estúdio completo de marketing orgânico com padrão de agência
          </span>

          <h1
            id="hero-title"
            className="mt-5 text-balance text-[2.15rem] font-semibold leading-[1.08] tracking-[-0.035em] text-brand-navy sm:text-[3.25rem] lg:text-[3.75rem]"
          >
            Pare de publicar posts genéricos. Crie conteúdo que realmente vende sua marca.
          </h1>

          <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-brand-navy-soft sm:text-lg">
            Enquanto chats comuns esquecem quem você é e geradores prontos repetem o mesmo template
            para todo mundo, a <strong>Kitefy</strong> lê seu negócio em 90 segundos, cruza dados
            reais do seu público e entrega carrosséis em camadas, roteiros, campanhas de 30 dias e
            artigos prontos para publicar.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/login?mode=signup" className="kitefy-cta w-full sm:w-auto">
              Criar minha conta agora
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a
              href="#diferenciais"
              className="inline-flex h-[3.25rem] w-full items-center justify-center rounded-[8px] border border-brand-border bg-white px-5 text-base font-medium text-brand-navy transition-colors hover:border-brand-navy/40 hover:text-brand-signal-text sm:w-auto"
            >
              Por que somos diferentes
            </a>
          </div>

          <ul className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-brand-navy-soft">
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
              Sem fidelidade ou contrato longo
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
              Sem pedir senha do seu Instagram
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
              Estorno 100% automático se houver falha
            </li>
          </ul>
        </div>

        <div className="relative">
          <HeroIntroVideo />
        </div>
      </div>

      {/* Barra rápida de prova funcional abaixo da dobra */}
      <div className="border-t border-brand-border/70 bg-white/80">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 sm:grid-cols-3 sm:px-5">
          {HERO_PILLS.map((pill) => {
            const Icon = pill.icon;
            return (
              <div key={pill.title} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-signal/10 text-brand-signal">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-brand-navy">{pill.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-brand-navy-soft">
                    {pill.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
