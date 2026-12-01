import { ArrowRight } from "lucide-react";

const INTELLIGENCE_PILLARS = [
  { title: "Marca", detail: "Paleta, voz e diferenciais preservados." },
  { title: "Público", detail: "Personas reais e dados do IBGE." },
  { title: "Mercado", detail: "Dúvidas reais de busca no Google." },
  { title: "Concorrência", detail: "Radar ativo para nunca soar igual." },
  { title: "Dados", detail: "Performance real guiando o próximo post." },
] as const;
const LEARNING_STEPS = ["Criar", "Editar", "Publicar", "Medir", "Melhorar"] as const;

export function ExperienceAndIntelligence() {
  return (
    <>
      {/* 03 — EXPERIÊNCIA */}
      <section
        id="como-funciona"
        aria-labelledby="experiencia-title"
        className="scroll-mt-20 border-b border-brand-border bg-brand-canvas"
      >
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="experiencia-title"
              className="text-balance text-3xl font-semibold tracking-[-0.025em] text-brand-navy sm:text-4xl"
            >
              Você traz a ideia. A Kitefy cuida do contexto.
            </h2>
            <p className="mt-3 text-pretty text-base leading-relaxed text-brand-navy-soft">
              Sua marca já tem uma história. A Kitefy encontra o melhor jeito de transformá-la em conteúdo.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-4xl items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
            <div className="rounded-2xl border border-brand-border bg-white p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-text-muted-strong)]">
                Você informa
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Sua marca", "Seu público", "Uma ideia"].map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-brand-border bg-brand-canvas px-3.5 py-1.5 text-sm font-medium text-brand-navy"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex justify-center">
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-brand-signal text-white shadow-xs">
                <ArrowRight className="size-4 rotate-90 md:rotate-0" aria-hidden="true" />
              </span>
            </div>

            <div className="rounded-2xl border border-brand-navy bg-brand-navy p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-signal">
                Você recebe
              </p>
              <p className="mt-3 text-lg font-semibold leading-snug">
                Conteúdo pronto em camadas para editar, baixar em PNG e publicar.
              </p>
              <p className="mt-1.5 text-sm text-white/70">
                Com Brand Storytelling, originalidade diária e diretrizes publicitárias (CONAR) desde a criação.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 04 — INTELIGÊNCIA */}
      <section aria-labelledby="inteligencia-title" className="border-b border-white/10 bg-brand-navy">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-signal">
                Estratégia antes da criação
              </p>
              <h2
                id="inteligencia-title"
                className="mt-3 text-balance text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl"
              >
                Tudo conectado antes de a primeira palavra nascer.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-white/70">
              Sem dezenas de formulários. O contexto trabalha em silêncio a cada nova criação.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {INTELLIGENCE_PILLARS.map((pillar, idx) => (
              <div
                key={pillar.title}
                className="rounded-xl border border-white/12 bg-white/[0.04] px-4 py-5"
              >
                <span className="font-mono text-xs text-brand-signal">0{idx + 1}</span>
                <p className="mt-2 text-base font-semibold text-white">{pillar.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-white/65">{pillar.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 05 — APRENDIZADO */}
      <section aria-labelledby="aprendizado-title" className="border-b border-brand-border bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="aprendizado-title"
              className="text-balance text-3xl font-semibold tracking-[-0.025em] text-brand-navy sm:text-4xl"
            >
              Cada resultado ajuda a próxima criação.
            </h2>
            <p className="mt-3 text-base text-brand-navy-soft">
              O que funciona melhor ganha prioridade. O que não performa é ajustado no próximo ciclo.
            </p>
          </div>

          <div className="mx-auto mt-10 flex max-w-3xl flex-wrap items-center justify-center gap-3 sm:gap-4">
            {LEARNING_STEPS.map((step, index) => (
              <div key={step} className="flex items-center gap-3 sm:gap-4">
                <div className="rounded-xl border border-brand-border bg-brand-canvas px-5 py-3 text-sm font-semibold text-brand-navy">
                  {step}
                </div>
                {index < LEARNING_STEPS.length - 1 ? (
                  <ArrowRight className="size-4 text-brand-signal" aria-hidden="true" />
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
