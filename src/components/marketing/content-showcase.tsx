"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarRange, Layers, Radar } from "lucide-react";

type ShowcaseTab = "carrossel" | "post" | "roteiro" | "artigo" | "pagina";

const SHOWCASE_ITEMS: Record<
  ShowcaseTab,
  {
    label: string;
    eyebrow: string;
    headline: string;
    subtext: string;
    contextNote: string;
    previewSlides?: { tag: string; title: string; body: string; accent?: boolean }[];
    previewLines?: { label: string; text: string }[];
  }
> = {
  carrossel: {
    label: "Carrossel",
    eyebrow: "6 slides · Storytelling visual",
    headline: "Histórias que prendem do primeiro ao último slide.",
    subtext: "Texto contínuo, direção visual na paleta da marca e edição livre direto no estúdio.",
    contextNote: "Gerado com o tom da marca, dores do público e diretrizes publicitárias.",
    previewSlides: [
      {
        tag: "01 · Abertura",
        title: "Por que bons serviços ainda parecem comuns no feed?",
        body: "Quando a mensagem não traduz seu diferencial, o cliente compara apenas preço.",
        accent: true,
      },
      {
        tag: "02 · Virada",
        title: "O que muda quando a história coloca o cliente no centro",
        body: "Em vez de listar recursos, mostre o problema real que deixa de existir.",
      },
      {
        tag: "03 · Fechamento",
        title: "Claro para quem lê. Memorável para quem escolhe.",
        body: "Salve este roteiro visual e aplique na sua próxima publicação.",
      },
    ],
  },
  post: {
    label: "Post",
    eyebrow: "Arte única · Feed ou Story",
    headline: "Uma mensagem direta, diagramada para parar a rolagem.",
    subtext: "Headline limpa, apoio objetivo, legenda pronta e ajuste rápido de tipografia.",
    contextNote: "Cores, fontes e posicionamento preservados automaticamente.",
    previewSlides: [
      {
        tag: "Post único · 4:5",
        title: "Menos ruído. Mais clareza na oferta.",
        body: "Quando o cliente entende em 3 segundos o que você resolve, a conversa começa quente.",
        accent: true,
      },
    ],
  },
  roteiro: {
    label: "Roteiro",
    eyebrow: "Reels, Stories + Zap ou Vídeos IA (3×10s)",
    headline: "Pronto para gravar ou gerar em vídeo com ritmo natural.",
    subtext: "Três aberturas para testar, cenas em sequência e legenda pronta para publicar.",
    contextNote: "Linguagem falada natural adaptada ao perfil de quem compra de você.",
    previewLines: [
      { label: "0–10s · Cena 1", text: "Abertura direta no problema real do cliente — sem introdução longa." },
      { label: "10–20s · Cena 2", text: "Demonstração clara do método que resolve a dor no dia a dia." },
      { label: "20–30s · Cena 3", text: "Transformação concreta + convite simples para o próximo passo." },
    ],
  },
  artigo: {
    label: "Artigo",
    eyebrow: "SEO & GEO para Google e IAs",
    headline: "Textos profundos feitos para ranquear e serem citados.",
    subtext: "Estrutura escaneável, respostas diretas para dúvidas reais do Google e FAQ completo.",
    contextNote: "Baseado em perguntas reais de busca e diferenciais verificáveis da marca.",
    previewLines: [
      { label: "Resposta direta", text: "Primeiro parágrafo objetivo que responde à dúvida central logo no topo." },
      { label: "Critérios práticos", text: "Comparativo claro para ajudar o leitor a decidir com segurança." },
      { label: "FAQ + Schema", text: "Perguntas frequentes prontas para publicação no blog." },
    ],
  },
  pagina: {
    label: "Página",
    eyebrow: "Copy de Página de Vendas",
    headline: "Estrutura completa de conversão sem clichês.",
    subtext: "Hero, problema, solução, provas, objeções e chamada para ação coerentes com sua marca.",
    contextNote: "Alinhada ao momento de decisão e às objeções reais do seu público.",
    previewLines: [
      { label: "Hero", text: "Proposta única clara + benefício imediato acima da dobra." },
      { label: "Prova & Método", text: "Como funciona na prática em passos simples e verificáveis." },
      { label: "CTA Final", text: "Convite direto e sem atrito para iniciar o atendimento." },
    ],
  },
};

const TABS: ShowcaseTab[] = ["carrossel", "post", "roteiro", "artigo", "pagina"];

const FLAGSHIP_TOOLS = [
  {
    icon: CalendarRange,
    title: "Planejador 30 Dias + Agenda",
    detail: "12 pautas estratégicas enviadas em 1 clique para sua grade semanal com lembrete por e-mail.",
  },
  {
    icon: BookOpen,
    title: "Brand Book em PDF",
    detail: "Manual visual da sua marca pronto para baixar, com reescritor de textos no seu tom de voz.",
  },
  {
    icon: Radar,
    title: "Radar de Visibilidade · GEO Score",
    detail: "Veja se sua marca aparece nas fontes do Google e das IAs e acompanhe sua evolução.",
  },
  {
    icon: Layers,
    title: "Capas A/B & Editor em Camadas",
    detail: "Teste 3 capas comportamentais, ajuste textos, vetores e sua logo e salve em PNG.",
  },
] as const;

export function ContentShowcase() {
  const [active, setActive] = useState<ShowcaseTab>("carrossel");
  const item = SHOWCASE_ITEMS[active];

  return (
    <section
      id="conteudos"
      aria-labelledby="conteudos-title"
      className="scroll-mt-20 border-b border-brand-border bg-white"
    >
      <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-signal-text">
              Conteúdo pronto
            </p>
            <h2
              id="conteudos-title"
              className="mt-3 text-balance text-3xl font-semibold tracking-[-0.025em] text-brand-navy sm:text-4xl"
            >
              Olha o que você pode criar.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Formatos de conteúdo"
            className="flex flex-wrap gap-1.5 rounded-xl bg-brand-subtle p-1"
          >
            {TABS.map((tab) => {
              const selected = active === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActive(tab)}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-all ${
                    selected
                      ? "bg-white text-brand-navy shadow-xs"
                      : "text-brand-navy-soft hover:text-brand-navy"
                  }`}
                >
                  {SHOWCASE_ITEMS[tab].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid gap-8 rounded-2xl border border-brand-border bg-brand-canvas/60 p-6 sm:p-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div className="space-y-4">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand-signal-text">
              {item.eyebrow}
            </span>
            <h3 className="text-balance text-2xl font-semibold tracking-[-0.02em] text-brand-navy">
              {item.headline}
            </h3>
            <p className="text-pretty text-base leading-relaxed text-brand-navy-soft">
              {item.subtext}
            </p>
            <p className="border-l-2 border-brand-signal pl-3 text-sm text-[var(--brand-text-muted-strong)]">
              {item.contextNote}
            </p>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-navy transition-colors hover:text-brand-signal-text"
              >
                Criar {item.label.toLowerCase()} agora
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div>
            {item.previewSlides ? (
              <div
                className={`grid gap-3 ${
                  item.previewSlides.length === 1 ? "mx-auto max-w-sm" : "sm:grid-cols-3"
                }`}
              >
                {item.previewSlides.map((slide) => (
                  <div
                    key={slide.tag}
                    className={`flex aspect-[4/5] flex-col justify-between rounded-xl border p-5 shadow-xs ${
                      slide.accent
                        ? "border-brand-navy bg-brand-navy text-white"
                        : "border-brand-border bg-white text-brand-navy"
                    }`}
                  >
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider ${
                        slide.accent ? "text-brand-signal" : "text-brand-signal-text"
                      }`}
                    >
                      {slide.tag}
                    </span>
                    <div className="space-y-2">
                      <p className="text-base font-semibold leading-snug">{slide.title}</p>
                      <p
                        className={`text-xs leading-relaxed ${
                          slide.accent ? "text-white/75" : "text-brand-navy-soft"
                        }`}
                      >
                        {slide.body}
                      </p>
                    </div>
                    <div
                      className={`h-1 w-8 rounded-full ${
                        slide.accent ? "bg-brand-signal" : "bg-brand-navy/20"
                      }`}
                    />
                  </div>
                ))}
              </div>
            ) : null}

            {item.previewLines ? (
              <div className="space-y-3 rounded-xl border border-brand-border bg-white p-5 shadow-xs">
                {item.previewLines.map((line) => (
                  <div
                    key={line.label}
                    className="rounded-lg border border-brand-border/70 bg-brand-canvas/50 p-4"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-signal-text">
                      {line.label}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-brand-navy">{line.text}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* Vitrine de ferramentas exclusivas da plataforma */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FLAGSHIP_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.title}
                className="rounded-2xl border border-brand-border bg-white p-5 transition-colors hover:border-brand-signal/40"
              >
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-signal/10 text-brand-signal">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <h3 className="mt-3.5 text-sm font-semibold text-brand-navy">{tool.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-brand-navy-soft">{tool.detail}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
