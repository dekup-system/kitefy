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
    eyebrow: "5 a 10 slides · 5 direções de arte editoriais",
    headline: "Carrosséis com cara de revista editorial, nunca de template repetido.",
    subtext:
      "Cada geração alterna automaticamente entre 5 arquiteturas visuais na paleta da sua logomarca, com grifos estratégicos, fotos IA dedicadas e edição livre de cada camada.",
    contextNote: "Inclui teste de 3 Capas Comportamentais A/B e download imediato em PNG nítido.",
    previewSlides: [
      {
        tag: "01 · Diagnóstico",
        title: "Por que ótimos serviços parecem todos iguais no feed?",
        body: "Quando o post fala só de características, seu cliente compara apenas preço.",
        accent: true,
      },
      {
        tag: "02 · Contraste",
        title: "O que muda quando o conteúdo antecipa a dúvida real",
        body: "Em vez de frases vagas, mostre o erro silencioso que você resolve todos os dias.",
      },
      {
        tag: "03 · Próximo passo",
        title: "Claro para quem lê. Memorável para quem contrata.",
        body: "Toque para conversar e descobrir o plano ideal para o seu momento.",
      },
    ],
  },
  post: {
    label: "Post Único",
    eyebrow: "Arte de alto impacto · Feed (4:5) ou Story (9:16)",
    headline: "Uma mensagem direta, diagramada para frear a rolagem em 2 segundos.",
    subtext:
      "Título forte, subtítulo claro, imagem com área de respiro planejada para leitura perfeita e legenda com hashtags pronta para copiar.",
    contextNote: "Cores da sua logomarca, fontes editoriais e posicionamento preservados sem esforço.",
    previewSlides: [
      {
        tag: "Post único · 4:5",
        title: "Menos ruído. Mais clareza na sua oferta.",
        body: "Quando o cliente entende rápido o que você resolve, a conversa no WhatsApp já começa qualificada.",
        accent: true,
      },
    ],
  },
  roteiro: {
    label: "Roteiro & Reels",
    eyebrow: "Reels, TikTok, Stories + WhatsApp ou Vídeos IA (3×10s)",
    headline: "Roteiros naturais prontos para gravar no celular sem travar.",
    subtext:
      "Receba 3 aberturas diferentes para testar retenção, divisão cena a cena com tempo exato e sequência pronta para converter nos Stories e no WhatsApp.",
    contextNote: "Escrito com as expressões reais que o seu cliente usa quando procura ajuda.",
    previewLines: [
      { label: "0–5s · Gancho A/B", text: "Abertura direta na dúvida que trava a compra — sem 'oi pessoal, tudo bem?'." },
      { label: "5–25s · Virada prática", text: "Demonstração clara do seu diferencial derrubando a principal objeção." },
      { label: "25–40s · Convite", text: "Chamada natural para chamar no link ou responder nos Stories." },
    ],
  },
  artigo: {
    label: "Artigo Google & IAs",
    eyebrow: "Visibilidade no Google, ChatGPT e Perplexity",
    headline: "Artigos profundos para sua marca ser encontrada e recomendada.",
    subtext:
      "De 1.500 a 2.500 palavras baseadas nas dúvidas reais que os brasileiros pesquisam no Google, já com perguntas frequentes e dados técnicos embutidos no HTML.",
    contextNote: "Pronto para colar no WordPress, Webflow ou blog próprio em 1 clique — sem mexer em código.",
    previewLines: [
      { label: "Resposta imediata", text: "Primeiro bloco responde de forma direta à pergunta que o cliente digitou no Google." },
      { label: "Comparativo e fatos", text: "Critérios práticos usando apenas fatos reais e verificados do seu negócio." },
      { label: "Pronto para IAs", text: "Código invisível de indexação já incluso automaticamente no arquivo exportado." },
    ],
  },
  pagina: {
    label: "Página de Vendas",
    eyebrow: "Estrutura completa de conversão",
    headline: "Textos persuasivos para sua página de serviços ou campanha, sem clichês.",
    subtext:
      "Promessa principal, diagnóstico do problema, explicação do seu método, quebra de objeções e chamada para ação — tudo coerente com a voz da sua marca.",
    contextNote: "Sem urgência falsa nem promessas proibidas pelo CONAR.",
    previewLines: [
      { label: "Dobra principal", text: "Proposta única de valor clara logo nos primeiros 5 segundos de leitura." },
      { label: "Método & Confiança", text: "Explicação simples em etapas de como funciona seu atendimento." },
      { label: "Quebra de objeções", text: "Respostas francas para as dúvidas que costumam adiar o fechamento." },
    ],
  },
};

const TABS: ShowcaseTab[] = ["carrossel", "post", "roteiro", "artigo", "pagina"];

const FLAGSHIP_TOOLS = [
  {
    icon: CalendarRange,
    title: "Planejador de 30 Dias + Campanha 360°",
    detail: "Monte o mês inteiro ou transforme 1 única ideia em Carrossel, Reels, Stories/WhatsApp e Artigo em segundos.",
  },
  {
    icon: Layers,
    title: "5 Direções de Arte & Capas A/B",
    detail: "Troque todo o layout do carrossel com 1 clique (0 créditos), teste 3 capas diferentes e edite tudo em camadas.",
  },
  {
    icon: BookOpen,
    title: "Manual da Marca (Brand Book PDF)",
    detail: "Gere o documento profissional da sua identidade visual e reescreva qualquer texto no seu tom de voz.",
  },
  {
    icon: Radar,
    title: "Radar de Concorrentes, Google e IAs",
    detail: "Descubra assuntos que seus concorrentes dominam, monitore se as IAs citam você e transforme lacunas em posts.",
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
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-5 sm:py-24">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-signal-text">
              Tudo em um único estúdio
            </p>
            <h2
              id="conteudos-title"
              className="mt-2.5 text-balance text-2xl font-semibold tracking-[-0.025em] text-brand-navy sm:text-4xl"
            >
              Da postagem rápida do dia ao artigo que ranqueia no Google.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Formatos de conteúdo"
            className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:rounded-xl sm:bg-brand-subtle sm:p-1 sm:pb-1"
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
                  className={`shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-all ${
                    selected
                      ? "bg-brand-navy text-white shadow-xs sm:bg-white sm:text-brand-navy"
                      : "border border-brand-border bg-brand-canvas text-brand-navy-soft hover:text-brand-navy sm:border-transparent sm:bg-transparent"
                  }`}
                >
                  {SHOWCASE_ITEMS[tab].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid gap-7 rounded-2xl border border-brand-border bg-brand-canvas/60 p-5 sm:mt-10 sm:gap-8 sm:p-8 lg:grid-cols-[0.88fr_1.12fr] lg:items-center">
          <div className="space-y-4">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand-signal-text">
              {item.eyebrow}
            </span>
            <h3 className="text-balance text-xl font-semibold tracking-[-0.02em] text-brand-navy sm:text-2xl">
              {item.headline}
            </h3>
            <p className="text-pretty text-sm leading-relaxed text-brand-navy-soft sm:text-base">
              {item.subtext}
            </p>
            <p className="border-l-2 border-brand-signal pl-3 text-xs leading-relaxed text-[var(--brand-text-muted-strong)] sm:text-sm">
              {item.contextNote}
            </p>
            <div className="pt-1">
              <Link
                href="/login?mode=signup"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-navy transition-colors hover:text-brand-signal-text"
              >
                Criar {item.label.toLowerCase()} para minha marca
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
                    className={`flex min-h-[210px] flex-col justify-between rounded-xl border p-5 shadow-xs sm:aspect-[4/5] ${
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
                    <div className="my-3 space-y-2 sm:my-0">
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
              <div className="space-y-3 rounded-xl border border-brand-border bg-white p-4 shadow-xs sm:p-5">
                {item.previewLines.map((line) => (
                  <div
                    key={line.label}
                    className="rounded-lg border border-brand-border/70 bg-brand-canvas/50 p-3.5 sm:p-4"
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
