"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { totalRunCreditCost, type HybridCarouselPreset } from "@/lib/pricing";
import type { AssetType, ToneOfVoice, VisualThemeId } from "@/types/domain";

interface BrandOption {
  id: string;
  brand_name: string;
  icp_description?: string | null;
  tone_of_voice?: ToneOfVoice | null;
  entity_facts?: { claim: string }[];
  knowledge_highlights?: string[];
}

type PrimaryFormat = "post" | "carrossel" | "roteiro" | "stories_zap" | "artigo" | "pagina";
type CarouselStyle = "typo" | "5_slides_2_ai" | "7_slides_3_ai" | "6_slides_storytelling_6_ai";
type ScriptStyle = "standard" | "ai_video_3x10s_storytelling";

const LOADING_PHRASES = [
  "Dando linha na criatividade e esticando a estratégia...",
  "Pegando corrente de ar para o seu conteúdo ganhar altitude...",
  "Ajustando a rabiola do roteiro para ninguém soltar a sua marca...",
  "Subindo o nível do seu orgânico sem turbulência...",
  "Vento a favor: transformando dados frios em histórias que vendem...",
] as const;

const PRIMARY_FORMATS: { id: PrimaryFormat; label: string; icon: typeof FileText }[] = [
  { id: "post", label: "Post", icon: ImageIcon },
  { id: "carrossel", label: "Carrossel", icon: Layers },
  { id: "roteiro", label: "Roteiro", icon: Film },
  { id: "stories_zap", label: "Stories + Zap", icon: MessageSquareText },
  { id: "artigo", label: "Artigo", icon: FileText },
  { id: "pagina", label: "Página", icon: LayoutTemplate },
];

function mapDefaultAssetType(type?: AssetType, formatLabel?: string): {
  primary: PrimaryFormat;
  carouselStyle: CarouselStyle;
  scriptStyle: ScriptStyle;
} {
  const lowerFmt = (formatLabel ?? "").toLowerCase();
  if (lowerFmt.includes("stories") || lowerFmt.includes("zap")) {
    return { primary: "stories_zap", carouselStyle: "typo", scriptStyle: "standard" };
  }
  switch (type) {
    case "single_creative":
      return { primary: "post", carouselStyle: "typo", scriptStyle: "standard" };
    case "hybrid_carousel":
      return {
        primary: "carrossel",
        carouselStyle: lowerFmt.includes("storytelling") ? "5_slides_2_ai" : "5_slides_2_ai",
        scriptStyle: "standard",
      };
    case "short_script_kit":
      return { primary: "roteiro", carouselStyle: "typo", scriptStyle: "standard" };
    case "geo_article":
      return { primary: "artigo", carouselStyle: "typo", scriptStyle: "standard" };
    case "lp_copy":
      return { primary: "pagina", carouselStyle: "typo", scriptStyle: "standard" };
    default:
      return { primary: "carrossel", carouselStyle: "typo", scriptStyle: "standard" };
  }
}

function buildQuickIdeas(brand?: BrandOption): { label: string; text: string }[] {
  const name = brand?.brand_name ?? "nossa marca";
  const tone = brand?.tone_of_voice;
  const primaryPersona = tone?.audience_study?.personas?.[0];
  const firstObjection =
    tone?.objections?.[0]?.trim() || primaryPersona?.hiddenObjections?.[0]?.trim();

  return [
    {
      label: "Quebrar mito",
      text: tone?.contrarian_thesis?.trim()
        ? `Desmistificar uma crença comum com o ponto de vista de ${name}: "${tone.contrarian_thesis.trim()}"`
        : `Mostrar o erro mais comum do mercado e como resolver de forma simples`,
    },
    {
      label: "Responder objeção",
      text: firstObjection
        ? `Responder com clareza à dúvida real: "${firstObjection}"`
        : `Responder à principal dúvida de quem está decidindo contratar ${name}`,
    },
    {
      label: "História de cliente",
      text: `Contar uma história real de transformação mostrando como ${name} resolve um problema do dia a dia`,
    },
    {
      label: "Mostrar diferencial",
      text: tone?.uvp?.trim()
        ? `Explicar na prática o diferencial de ${name}: ${tone.uvp.trim()}`
        : `Apresentar como funciona o método de trabalho de ${name}`,
    },
  ];
}

function deriveBrandDefaultProduct(brand?: BrandOption): string {
  if (!brand) return "";
  const firstOffer = brand.tone_of_voice?.signature_offers?.[0];
  if (firstOffer?.name?.trim()) {
    const formatted = firstOffer.promise?.trim()
      ? `${firstOffer.name.trim()} — ${firstOffer.promise.trim()}`
      : firstOffer.name.trim();
    return formatted.slice(0, 180);
  }
  const uvp = brand.tone_of_voice?.uvp?.trim();
  if (uvp && uvp.length >= 6) return uvp.slice(0, 180);
  const firstFact = brand.entity_facts?.[0]?.claim?.trim();
  if (firstFact && firstFact.length >= 6) return firstFact.slice(0, 180);
  const highlight = brand.knowledge_highlights?.[0]?.trim();
  if (highlight && highlight.length >= 6) return highlight.slice(0, 180);
  return `Soluções da ${brand.brand_name}`;
}

export function NewRunForm({
  brands,
  defaultBrandId,
  defaultAssetType,
  defaultFormatLabel,
  defaultObjective,
  defaultProduct,
  pendingSlot,
  creditBalance,
  mockMode,
}: {
  brands: BrandOption[];
  defaultBrandId?: string;
  defaultAssetType?: AssetType;
  defaultFormatLabel?: string;
  defaultObjective?: string;
  defaultProduct?: string;
  pendingSlot?: {
    id: string;
    title: string;
    scheduledFor: string;
    channel: string;
  } | null;
  creditBalance: number;
  mockMode: boolean;
}) {
  const router = useRouter();
  const initialBrandId = defaultBrandId ?? brands[0]?.id ?? "";
  const initialBrand = brands.find((b) => b.id === initialBrandId) ?? brands[0];
  const mapped = mapDefaultAssetType(defaultAssetType, defaultFormatLabel);

  const [primaryFormat, setPrimaryFormat] = useState<PrimaryFormat>(mapped.primary);
  const [carouselStyle, setCarouselStyle] = useState<CarouselStyle>(mapped.carouselStyle);
  const [scriptStyle, setScriptStyle] = useState<ScriptStyle>(mapped.scriptStyle);
  const [brandId, setBrandId] = useState(initialBrandId);
  const [objective, setObjective] = useState(defaultObjective ?? "");
  const [selectedPersona, setSelectedPersona] = useState<string>("all");
  const [product, setProduct] = useState(
    defaultProduct?.trim() || deriveBrandDefaultProduct(initialBrand),
  );
  const [research, setResearch] = useState(false);
  const [visualFormat, setVisualFormat] = useState<"4:5" | "9:16">("4:5");
  const [visualStyle, setVisualStyle] = useState<"auto" | VisualThemeId>("auto");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => {
      setPhraseIndex((prev) => {
        if (LOADING_PHRASES.length <= 1) return 0;
        let next = prev;
        while (next === prev) {
          next = Math.floor(Math.random() * LOADING_PHRASES.length);
        }
        return next;
      });
    }, 3400);
    return () => window.clearInterval(timer);
  }, [pending]);

  const currentBrand = brands.find((b) => b.id === brandId) ?? brands[0];
  const personas = currentBrand?.tone_of_voice?.audience_study?.personas ?? [];
  const signatureOffers = currentBrand?.tone_of_voice?.signature_offers ?? [];
  const quickIdeas = buildQuickIdeas(currentBrand);

  const resolvedAssetType: AssetType =
    primaryFormat === "post"
      ? "single_creative"
      : primaryFormat === "carrossel"
        ? carouselStyle === "typo"
          ? "typo_carousel"
          : "hybrid_carousel"
        : primaryFormat === "roteiro" || primaryFormat === "stories_zap"
          ? "short_script_kit"
          : primaryFormat === "artigo"
            ? "geo_article"
            : "lp_copy";

  const resolvedPreset: HybridCarouselPreset | undefined =
    primaryFormat === "carrossel" && carouselStyle !== "typo"
      ? carouselStyle
      : primaryFormat === "stories_zap"
        ? "stories_whatsapp_funnel"
        : primaryFormat === "roteiro" && scriptStyle === "ai_video_3x10s_storytelling"
          ? "ai_video_3x10s_storytelling"
          : undefined;

  const needsVisualFormat = primaryFormat === "post" || primaryFormat === "carrossel";
  const isResearchActive = primaryFormat === "artigo" ? true : research;
  const cost = totalRunCreditCost(resolvedAssetType, isResearchActive, resolvedPreset);
  const insufficient = creditBalance < cost;
  const effectiveProduct = product.trim() || deriveBrandDefaultProduct(currentBrand) || "Oferta principal";
  const canSubmit = Boolean(brandId) && objective.trim().length >= 8 && !insufficient && !pending;

  async function submit() {
    setError(null);
    setPhraseIndex(Math.floor(Math.random() * LOADING_PHRASES.length));
    const personaContext =
      selectedPersona !== "all"
        ? ` (foco no público: ${selectedPersona})`
        : "";
    const finalObjective = `${objective.trim()}${personaContext}`.slice(0, 420);

    startTransition(async () => {
      try {
        const response = await fetch("/api/studio/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            brandId,
            assetType: resolvedAssetType,
            objective: finalObjective,
            productInput: effectiveProduct,
            researchEnabled: isResearchActive,
            visualFormat,
            visualStyle,
            ...(pendingSlot ? { plannerSlotId: pendingSlot.id } : {}),
            ...(resolvedPreset ? { carouselPreset: resolvedPreset } : {}),
          }),
        });

        const payload = (await response.json()) as { threadId?: string; error?: string };
        if (!response.ok) {
          setError(payload.error ?? "Não foi possível criar o conteúdo.");
          return;
        }
        if (payload.threadId) {
          router.push(`/studio/${payload.threadId}`);
        }
      } catch {
        setError("Falha de conexão. Tente novamente.");
      }
    });
  }

  return (
    <div className="relative space-y-8">
      {/* Transição elegante com vídeo Kitefy + frases deslizantes */}
      {pending ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/90 px-5 backdrop-blur-md"
        >
          <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border border-border bg-card px-6 py-6 text-center shadow-xl">
            <div className="w-24 overflow-hidden rounded-xl border border-border/80 bg-brand-navy shadow-sm sm:w-28">
              <video
                src="/media/kitefy-loading.mp4"
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className="aspect-[380/400] w-full object-cover"
              />
            </div>

            <div className="min-h-[3rem] w-full overflow-hidden">
              <p
                key={phraseIndex}
                className="animate-in fade-in slide-in-from-bottom-2 duration-500 text-sm font-medium leading-relaxed text-foreground sm:text-base"
              >
                {LOADING_PHRASES[phraseIndex]}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Banner contextual quando o usuário veio do botão laranja "+ Criar agora" na Agenda */}
      {pendingSlot ? (
        <div className="rounded-xl border border-brand-signal/40 bg-brand-signal/10 px-4 py-3 text-xs leading-relaxed text-foreground">
          <p className="font-semibold text-brand-signal">
            Pauta vinculada à Agenda Semanal ({pendingSlot.scheduledFor.split("T")[0]?.split("-").reverse().join("/")} às{" "}
            {pendingSlot.scheduledFor.split("T")[1]?.slice(0, 5) ?? "10:00"} · {pendingSlot.channel})
          </p>
          <p className="mt-0.5 text-muted-foreground">
            O tema deste dia já foi preenchido abaixo. Assim que o conteúdo for gerado, clique no botão laranja{" "}
            <strong className="text-foreground">Salvar na agenda</strong> no topo para confirmá-lo neste dia e horário.
          </p>
        </div>
      ) : null}

      {/* Marca (só exibe se houver mais de uma) */}
      {brands.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Marca:</span>
          {brands.map((brand) => (
            <button
              key={brand.id}
              type="button"
              onClick={() => {
                setBrandId(brand.id);
                setSelectedPersona("all");
                setProduct(deriveBrandDefaultProduct(brand));
              }}
              aria-pressed={brandId === brand.id}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                brandId === brand.id
                  ? "border-brand-signal bg-brand-signal/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {brand.brand_name}
            </button>
          ))}
        </div>
      ) : null}

      {/* 1. O que você quer criar? */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">O que você quer criar?</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {PRIMARY_FORMATS.map((fmt) => {
            const active = primaryFormat === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => setPrimaryFormat(fmt.id)}
                aria-pressed={active}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border px-3 py-4 text-sm font-medium transition-all ${
                  active
                    ? "border-brand-signal bg-brand-signal/10 text-foreground shadow-xs ring-1 ring-brand-signal/40"
                    : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                }`}
              >
                <fmt.icon
                  className={`size-5 ${active ? "text-brand-signal" : "text-muted-foreground"}`}
                  aria-hidden="true"
                />
                {fmt.label}
              </button>
            );
          })}
        </div>

        {/* Sub-opção limpa para Carrossel */}
        {primaryFormat === "carrossel" ? (
          <div className="grid gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { id: "typo" as const, label: "Editorial limpo", sub: "7–10 slides · 1 cr" },
              { id: "5_slides_2_ai" as const, label: "Ilustrado (5 slides)", sub: "2 imagens IA · 4 cr" },
              { id: "7_slides_3_ai" as const, label: "Ilustrado (7 slides)", sub: "3 imagens IA · 6 cr" },
              { id: "6_slides_storytelling_6_ai" as const, label: "Storytelling (6 slides)", sub: "6 imagens IA · 10 cr" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCarouselStyle(opt.id)}
                aria-pressed={carouselStyle === opt.id}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  carouselStyle === opt.id
                    ? "border-foreground/50 bg-accent text-foreground"
                    : "border-border bg-card/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                <p className="text-xs font-semibold text-foreground">{opt.label}</p>
                <p className="text-[11px] text-muted-foreground">{opt.sub}</p>
              </button>
            ))}
          </div>
        ) : null}

        {/* Sub-opção limpa para Roteiro */}
        {primaryFormat === "roteiro" ? (
          <div className="grid gap-2 pt-1 sm:grid-cols-2">
            {[
              { id: "standard" as const, label: "Reels / TikTok (30–60s)", sub: "Gravação direta · 1 cr" },
              { id: "ai_video_3x10s_storytelling" as const, label: "Vídeos IA Storytelling (3×10s)", sub: "3 cenas + prompts · 2 cr" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScriptStyle(opt.id)}
                aria-pressed={scriptStyle === opt.id}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  scriptStyle === opt.id
                    ? "border-foreground/50 bg-accent text-foreground"
                    : "border-border bg-card/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                <p className="text-xs font-semibold text-foreground">{opt.label}</p>
                <p className="text-[11px] text-muted-foreground">{opt.sub}</p>
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {/* 2. Sobre o que? */}
      <section className="space-y-3">
        <Label htmlFor="objective" className="text-sm font-semibold text-foreground">
          Sobre o que?
        </Label>
        <Input
          id="objective"
          value={objective}
          onChange={(event) => setObjective(event.target.value)}
          placeholder="Descreva sua ideia, tema ou objetivo..."
          maxLength={420}
          className="h-11 text-base"
        />
        <div className="flex flex-wrap gap-1.5">
          {quickIdeas.map((idea) => (
            <button
              key={idea.label}
              type="button"
              onClick={() => setObjective(idea.text)}
              className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
            >
              {idea.label}
            </button>
          ))}
        </div>
      </section>

      {/* 3. Para quem? */}
      <section className="space-y-3">
        <span className="text-sm font-semibold text-foreground">Para quem?</span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedPersona("all")}
            aria-pressed={selectedPersona === "all"}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selectedPersona === "all"
                ? "border-foreground/50 bg-accent text-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            Público geral de {currentBrand?.brand_name ?? "sua marca"}
          </button>
          {personas.slice(0, 3).map((persona) => (
            <button
              key={persona.name}
              type="button"
              onClick={() => setSelectedPersona(persona.name)}
              aria-pressed={selectedPersona === persona.name}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedPersona === persona.name
                  ? "border-foreground/50 bg-accent text-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {persona.name}
            </button>
          ))}
        </div>
      </section>

      {/* 4. Qual oferta destacar? (exibe automaticamente quando a marca tem catálogo na Ficha Viva) */}
      {signatureOffers.length > 0 ? (
        <section className="space-y-2.5">
          <span className="text-sm font-semibold text-foreground">Qual oferta ou serviço destacar?</span>
          <div className="flex flex-wrap gap-2">
            {signatureOffers.map((offer) => {
              const formatted = offer.promise?.trim()
                ? `${offer.name.trim()} — ${offer.promise.trim()}`
                : offer.name.trim();
              const active = product.trim() === formatted;
              return (
                <button
                  key={offer.name}
                  type="button"
                  onClick={() => setProduct(formatted)}
                  aria-pressed={active}
                  title={offer.promise ?? offer.name}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-brand-signal bg-brand-signal/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                  }`}
                >
                  {offer.name}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Ajustes opcionais recolhidos para manter a tela limpa */}
      <div className="border-t border-border pt-4">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronDown
            className={`size-3.5 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
          Ajustes opcionais (oferta, formato, estilo visual, pesquisa Google)
        </button>

        {showAdvanced ? (
          <div className="mt-4 space-y-4 rounded-xl border border-border bg-muted/20 p-4">
            <div className="space-y-1.5">
              <Label htmlFor="product" className="text-xs font-medium">
                Produto ou oferta em destaque
              </Label>
              <Input
                id="product"
                value={product}
                onChange={(event) => setProduct(event.target.value)}
                placeholder="Ex.: consultoria inicial"
                maxLength={280}
              />
            </div>

            {needsVisualFormat ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">Proporção</span>
                  <div className="flex gap-2">
                    {(["4:5", "9:16"] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setVisualFormat(fmt)}
                        aria-pressed={visualFormat === fmt}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          visualFormat === fmt
                            ? "border-foreground/40 bg-accent text-foreground"
                            : "border-border bg-card text-muted-foreground"
                        }`}
                      >
                        {fmt === "4:5" ? "Feed (4:5)" : "Story / Reels (9:16)"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="visualStyle" className="text-xs font-medium">
                    Estilo visual
                  </Label>
                  <select
                    id="visualStyle"
                    value={visualStyle}
                    onChange={(event) => setVisualStyle(event.target.value as "auto" | VisualThemeId)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-xs"
                  >
                    <option value="auto">Automático (padrão da marca)</option>
                    <option value="editorial_classic">Editorial Clássico</option>
                    <option value="magazine_split">Magazine Split</option>
                    <option value="dark_impact">Dark Impacto</option>
                    <option value="swiss_minimal">Minimalista Suíço</option>
                  </select>
                </div>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-4 pt-1">
              <div>
                <Label htmlFor="research" className="text-xs font-medium">
                  Incluir dúvidas reais do Google (+1 crédito)
                </Label>
              </div>
              <Switch
                id="research"
                checked={isResearchActive}
                onCheckedChange={setResearch}
                disabled={primaryFormat === "artigo"}
              />
            </div>
          </div>
        ) : null}
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {insufficient ? (
        <Alert variant="warning">
          <AlertDescription>
            Este formato usa {cost} créditos e seu saldo é {creditBalance}.{" "}
            <a href="/settings/billing" className="underline underline-offset-4">
              Adicionar créditos
            </a>
            .
          </AlertDescription>
        </Alert>
      ) : null}

      {mockMode ? (
        <p className="text-xs text-muted-foreground">Modo demonstração ativo.</p>
      ) : null}

      {/* Rodapé de ação limpo + indicação discreta de diretrizes publicitárias */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
            <ShieldCheck className="size-3.5 text-success" aria-hidden="true" />
            Diretrizes publicitárias (CONAR) ativas na criação
          </p>
          <p className="text-xs text-muted-foreground">
            <Badge variant="outline" className="mr-1.5 font-mono text-[11px]">
              {cost} {cost === 1 ? "crédito" : "créditos"}
            </Badge>
            Saldo atual: <span className="font-mono text-foreground">{creditBalance} cr</span>
          </p>
        </div>

        <Button onClick={submit} disabled={!canSubmit} size="lg" className="min-w-[180px]">
          <Sparkles className="size-4" aria-hidden="true" />
          Gerar conteúdo
        </Button>
      </div>
    </div>
  );
}
