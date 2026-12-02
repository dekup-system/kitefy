import Link from "next/link";
import { ArrowRight, Check, Sparkles, X } from "lucide-react";

const COMPETITOR_COMPARISON = [
  {
    title: "Chats de IA genéricos + edição manual",
    tag: "Caminho lento e fragmentado",
    featured: false,
    items: [
      { ok: false, text: "Esquecem seu tom de voz, ofertas e diferenciais a cada nova janela." },
      { ok: false, text: "Entregam só texto solto: você perde mais 1 hora diagramando slide por slide." },
      { ok: false, text: "Inventam números ou criam promessas perigosas para profissões regulamentadas." },
      { ok: false, text: "Sem calendário integrado, sem radar de concorrentes e sem análise de busca." },
    ],
  },
  {
    title: "Geradores comuns de posts prontos",
    tag: "Rápido, mas com cara de cópia",
    featured: false,
    items: [
      { ok: false, text: "Repetem os mesmos templates batidos usados pelos seus concorrentes." },
      { ok: false, text: "Achatam frases tortas dentro da imagem gerada, impedindo corrigir uma palavra." },
      { ok: false, text: "Publicam no achismo: ignoram dados demográficos reais e buscas do Google." },
      { ok: false, text: "Costumam exigir login e senha da sua conta do Instagram ou Facebook." },
    ],
  },
  {
    title: "Kitefy — Estúdio com Padrão de Agência",
    tag: "Estratégia + Design + Escala",
    featured: true,
    items: [
      { ok: true, text: "Ficha Viva da Marca em 90s: extrai cores da sua logo, voz, ofertas e dúvidas reais de clientes." },
      { ok: true, text: "5 direções de arte editoriais rotativas em camadas reais (edite textos, grifos e logo à vontade)." },
      { ok: true, text: "Cruza dados oficiais do Censo IBGE, perguntas do Google Brasil e lacunas dos concorrentes." },
      { ok: true, text: "Planejador de 30 dias, Campanha 360°, Capas A/B, Brand Book PDF e filtro CONAR inclusos." },
    ],
  },
] as const;

const PRACTICAL_STEPS = [
  {
    step: "Passo 1 · 90 segundos",
    title: "Ensine sua marca uma única vez",
    detail:
      "Informe seu site ou Instagram e envie sua logomarca. A Kitefy extrai automaticamente sua paleta harmônica, tom de voz, público-alvo e ofertas principais.",
  },
  {
    step: "Passo 2 · 1 clique",
    title: "Escolha uma oferta ou planeje 30 dias",
    detail:
      "Toque na oferta ou persona que deseja trabalhar — ou gere de uma vez o calendário editorial do mês inteiro e desdobre em Campanha 360°.",
  },
  {
    step: "Passo 3 · Pronto para postar",
    title: "Ajuste em camadas e baixe em alta definição",
    detail:
      "Teste 3 capas diferentes, alterne entre 5 estilos editoriais sem gastar créditos, edite qualquer palavra e baixe os PNGs prontos com legenda.",
  },
] as const;

const INTELLIGENCE_PILLARS = [
  { title: "Sua Marca", detail: "Paleta da logo, tom de voz, ofertas e fatos reais." },
  { title: "Seu Público", detail: "Personas detalhadas + população real do Censo IBGE." },
  { title: "Busca Real", detail: "Perguntas que os brasileiros digitam hoje no Google." },
  { title: "Concorrência", detail: "Memória ativa das lacunas que o mercado ignora." },
  { title: "Aprendizado", detail: "Prioriza os estilos de abertura que mais performam." },
] as const;

export function ExperienceAndIntelligence() {
  return (
    <>
      {/* 03 — COMPARATIVO DIRETO CONTRA CONCORRENTES */}
      <section
        id="diferenciais"
        aria-labelledby="diferenciais-title"
        className="scroll-mt-20 border-b border-brand-border bg-brand-canvas"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-5 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-signal-text">
              Comparativo honesto
            </p>
            <h2
              id="diferenciais-title"
              className="mt-2.5 text-balance text-2xl font-semibold tracking-[-0.025em] text-brand-navy sm:text-4xl"
            >
              Por que marcas exigentes trocam 4 ferramentas soltas pela Kitefy.
            </h2>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-brand-navy-soft sm:text-base">
              A maioria das plataformas entrega apenas texto genérico ou artes engessadas que você não
              consegue editar. A Kitefy une estrategista, redator e diretor de arte no mesmo fluxo.
            </p>
          </div>

          <div className="mt-10 grid items-stretch gap-5 lg:grid-cols-3">
            {COMPETITOR_COMPARISON.map((col) => (
              <div
                key={col.title}
                className={`flex flex-col rounded-2xl p-6 ${
                  col.featured
                    ? "border-2 border-brand-signal bg-brand-navy text-white shadow-[0_20px_48px_-24px_rgba(24,19,49,0.5)]"
                    : "border border-brand-border bg-white text-brand-navy"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${
                      col.featured
                        ? "bg-brand-signal text-white"
                        : "bg-brand-subtle text-[var(--brand-text-muted-strong)]"
                    }`}
                  >
                    {col.featured ? <Sparkles className="size-3" aria-hidden="true" /> : null}
                    {col.tag}
                  </span>
                </div>

                <h3
                  className={`mt-4 text-lg font-semibold leading-snug ${
                    col.featured ? "text-white" : "text-brand-navy"
                  }`}
                >
                  {col.title}
                </h3>

                <ul className="mt-5 space-y-3.5 text-sm">
                  {col.items.map((item) => (
                    <li key={item.text} className="flex items-start gap-2.5">
                      {item.ok ? (
                        <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-signal/20 text-brand-signal">
                          <Check className="size-3.5" aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand-navy/50">
                          <X className="size-3.5" aria-hidden="true" />
                        </span>
                      )}
                      <span
                        className={`text-pretty leading-relaxed ${
                          col.featured ? "text-white/90" : "text-brand-navy-soft"
                        }`}
                      >
                        {item.text}
                      </span>
                    </li>
                  ))}
                </ul>

                {col.featured ? (
                  <div className="mt-auto pt-6">
                    <Link href="/login?mode=signup" className="kitefy-cta w-full">
                      Experimentar na minha marca
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 04 — COMO FUNCIONA NA PRÁTICA (3 PASSOS SIMPLES) */}
      <section
        id="como-funciona"
        aria-labelledby="experiencia-title"
        className="scroll-mt-20 border-b border-brand-border bg-white"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-5 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-signal-text">
              Praticidade no dia a dia
            </p>
            <h2
              id="experiencia-title"
              className="mt-2.5 text-balance text-2xl font-semibold tracking-[-0.025em] text-brand-navy sm:text-4xl"
            >
              Do zero ao post pronto em menos de 3 minutos.
            </h2>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-brand-navy-soft sm:text-base">
              Sem cursos longos, sem precisar saber engenharia de prompt e sem depender de designer para
              ajustar uma vírgula.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {PRACTICAL_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col rounded-2xl border border-brand-border bg-brand-canvas/60 p-6"
              >
                <span className="inline-flex w-fit rounded-full border border-brand-signal/25 bg-white px-3 py-1 font-mono text-xs font-semibold text-brand-signal-text">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-brand-navy">{item.title}</h3>
                <p className="mt-2 text-pretty text-sm leading-relaxed text-brand-navy-soft">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 05 — MOTOR DE INTELIGÊNCIA CRUZADA */}
      <section aria-labelledby="inteligencia-title" className="border-b border-white/10 bg-brand-navy">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-5 sm:py-20">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-signal">
                Inteligência cruzada nos bastidores
              </p>
              <h2
                id="inteligencia-title"
                className="mt-2.5 text-balance text-2xl font-semibold tracking-[-0.025em] text-white sm:text-4xl"
              >
                5 camadas de dados conectadas antes da primeira palavra nascer.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-white/75">
              Você preenche uma linha de objetivo; os agentes internos cruzam todo o repertório da sua
              marca em segundo plano.
            </p>
          </div>

          <div className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 lg:grid-cols-5">
            {INTELLIGENCE_PILLARS.map((pillar, idx) => (
              <div
                key={pillar.title}
                className={`rounded-xl border border-white/12 bg-white/[0.04] px-4 py-5 ${
                  idx === INTELLIGENCE_PILLARS.length - 1 ? "sm:col-span-2 lg:col-span-1" : ""
                }`}
              >
                <span className="font-mono text-xs text-brand-signal">0{idx + 1}</span>
                <p className="mt-2 text-base font-semibold text-white">{pillar.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-white/70">{pillar.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
