"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, FlaskConical, Layers, Loader2, Plus, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BehavioralCoverVariant } from "@/app/api/studio/hook-covers/route";
import { SlideThumbnails } from "./SlideThumbnails";
import { SlideCanvas, type SelectionTarget } from "./SlideCanvas";
import { PropertyPanel } from "./PropertyPanel";
import { exportAllEditableSlidesToPng, exportEditableSlideToPng } from "./export-canvas";
import {
  createDefaultTextBlock,
  type EditableImageLayer,
  type EditableLogoLayer,
  type EditableSlide,
  type EditableTextBlock,
  type EditableVectorShape,
  type VectorShapeKind,
} from "./types";
import {
  composeEditorialSlidesWithDesignAgent,
  EDITORIAL_BLUEPRINTS,
  pickBlueprintFromSeed,
  type EditorialBlueprintId,
} from "@/lib/visual/design-agent";
import type { CarouselPayload, ContentPayload, VisualThemeId } from "@/types/domain";
import { saveEditedSlidesAction } from "@/lib/studio/actions";

export function CarouselEditor({
  assetId,
  threadId,
  draft,
  rawBgUrls,
  brandName,
  brandLogoUrl,
  brandPrimary,
  brandAccent,
  visualTheme,
  brandNicheContext,
}: {
  assetId: string | null;
  threadId: string;
  draft: ContentPayload;
  rawBgUrls: (string | null)[];
  brandName?: string;
  brandLogoUrl?: string | null;
  brandPrimary?: string;
  brandAccent?: string;
  visualTheme?: VisualThemeId;
  brandNicheContext?: string;
}) {
  const router = useRouter();
  const [activeBlueprint, setActiveBlueprint] = useState<EditorialBlueprintId>(() =>
    pickBlueprintFromSeed(threadId),
  );
  const [slides, setSlides] = useState<EditableSlide[]>(() =>
    composeEditorialSlidesWithDesignAgent({
      draft,
      rawBgUrls,
      brandName,
      brandLogoUrl,
      brandPrimary,
      brandAccent,
      visualTheme,
      brandNicheContext,
      seed: threadId,
    }),
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [aspect, setAspect] = useState<"4:5" | "9:16">("4:5");
  const [selection, setSelection] = useState<SelectionTarget>({ type: "none" });
  const [savedToast, setSavedToast] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [exportingAll, setExportingAll] = useState(false);
  const [coverLabLoading, setCoverLabLoading] = useState(false);
  const [coverVariants, setCoverVariants] = useState<BehavioralCoverVariant[]>([]);
  const [saving, startSave] = useTransition();

  if (slides.length === 0) return null;
  const activeSlide = slides[Math.min(activeIndex, slides.length - 1)]!;

  function updateActiveSlide(updater: (slide: EditableSlide) => EditableSlide) {
    setSlides((prev) => prev.map((s, i) => (i === activeIndex ? updater(s) : s)));
  }

  function handleUpdateBlock(id: string, patch: Partial<EditableTextBlock>) {
    updateActiveSlide((s) => ({
      ...s,
      blocks: s.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  }

  function handleUpdateImage(patch: Partial<EditableImageLayer>) {
    updateActiveSlide((s) => (s.image ? { ...s, image: { ...s.image, ...patch } } : s));
  }

  function handleAddText() {
    const created = createDefaultTextBlock({ y: 38 });
    updateActiveSlide((s) => ({ ...s, blocks: [...s.blocks, created] }));
    setSelection({ type: "text", id: created.id });
  }

  function handleDuplicateBlock(id: string) {
    const orig = activeSlide.blocks.find((b) => b.id === id);
    if (!orig) return;
    const copy: EditableTextBlock = {
      ...orig,
      id: `txt_${Math.random().toString(36).slice(2, 9)}`,
      y: Math.min(88, orig.y + 8),
    };
    updateActiveSlide((s) => ({ ...s, blocks: [...s.blocks, copy] }));
    setSelection({ type: "text", id: copy.id });
  }

  function handleRemoveBlock(id: string) {
    updateActiveSlide((s) => ({ ...s, blocks: s.blocks.filter((b) => b.id !== id) }));
    setSelection({ type: "none" });
  }

  function handleDistributeBlocks() {
    const count = activeSlide.blocks.length;
    if (count < 2) return;
    const step = Math.floor(64 / count);
    updateActiveSlide((s) => ({
      ...s,
      blocks: s.blocks.map((b, i) => ({ ...b, y: 16 + i * step })),
    }));
  }

  function handleAddSlide() {
    const created: EditableSlide = {
      id: `slide_${Date.now()}`,
      backgroundColor: brandPrimary || "#181331",
      overlayOpacity: 0,
      image: null,
      blocks: [createDefaultTextBlock({ text: "Novo título", y: 35, fontSize: 28, fontWeight: 700 })],
    };
    setSlides((prev) => [...prev, created]);
    setActiveIndex(slides.length);
    setSelection({ type: "none" });
  }

  function handleDuplicateSlide(idx: number) {
    const orig = slides[idx];
    if (!orig) return;
    const copy: EditableSlide = {
      ...orig,
      id: `slide_${Date.now()}`,
      blocks: orig.blocks.map((b) => ({
        ...b,
        id: `txt_${Math.random().toString(36).slice(2, 9)}`,
      })),
    };
    setSlides((prev) => [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]);
    setActiveIndex(idx + 1);
  }

  function handleRemoveSlide(idx: number) {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== idx));
    setActiveIndex(Math.max(0, idx - 1));
    setSelection({ type: "none" });
  }

  function handleSave() {
    if (!assetId) return;
    setSavedToast(false);
    setSaveError(null);
    startSave(async () => {
      const fd = new FormData();
      fd.set("assetId", assetId);
      fd.set("threadId", threadId);
      fd.set("slidesJson", JSON.stringify(slides));
      const res = await saveEditedSlidesAction(fd);
      if (res.ok) {
        setSavedToast(true);
        router.refresh();
        setTimeout(() => setSavedToast(false), 3000);
      } else {
        setSaveError(res.error ?? "Não foi possível salvar as alterações.");
      }
    });
  }

  function handleRemoveImage() {
    updateActiveSlide((s) => ({ ...s, image: null, overlayOpacity: 0 }));
    setSelection({ type: "none" });
  }

  function handleUpdateLogo(patch: Partial<EditableLogoLayer>) {
    updateActiveSlide((s) => (s.logo ? { ...s, logo: { ...s.logo, ...patch } } : s));
  }

  function handleRemoveLogo() {
    updateActiveSlide((s) => ({ ...s, logo: null }));
    setSelection({ type: "none" });
  }

  function handleUpdateVector(id: string, patch: Partial<EditableVectorShape>) {
    updateActiveSlide((s) => ({
      ...s,
      vectors: (s.vectors ?? []).map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  }

  function handleRemoveVector(id: string) {
    updateActiveSlide((s) => ({
      ...s,
      vectors: (s.vectors ?? []).filter((v) => v.id !== id),
    }));
    setSelection({ type: "none" });
  }

  function handleAddVector(kind: VectorShapeKind) {
    const created: EditableVectorShape = {
      id: `vec_${Math.random().toString(36).slice(2, 9)}`,
      kind,
      x: kind === "editorial_frame" ? 5 : 10,
      y: kind === "editorial_frame" ? 5 : 18,
      width: kind === "editorial_frame" ? 90 : kind === "accent_bar" ? 18 : 24,
      height: kind === "editorial_frame" ? 90 : kind === "accent_bar" ? 1.5 : 22,
      color: brandAccent || "#FD3E01",
      opacity: kind === "editorial_frame" ? 20 : 85,
    };
    updateActiveSlide((s) => ({ ...s, vectors: [...(s.vectors ?? []), created] }));
    setSelection({ type: "vector", id: created.id });
  }

  async function handleExportAll() {
    setExportingAll(true);
    try {
      await exportAllEditableSlidesToPng(slides, aspect);
    } finally {
      setExportingAll(false);
    }
  }

  async function handleGenerateCoverVariants() {
    if (!assetId) return;
    const ok = window.confirm(
      "Gerar 3 variações comportamentais de Capa A/B (Aversão à Perda, Curiosidade e Prova) usando 1 crédito?",
    );
    if (!ok) return;

    const cover = slides[0];
    const titleBlock = cover?.blocks.find((b) => b.fontSize >= 24) ?? cover?.blocks[0];
    const bodyBlock = cover?.blocks.find((b) => b.id !== titleBlock?.id && b.fontSize >= 15);
    setCoverLabLoading(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/studio/hook-covers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetId,
          currentTitle: titleBlock?.text ?? "Capa do conteúdo",
          currentBody: bodyBlock?.text ?? "",
        }),
      });
      const data = (await res.json()) as { variants?: BehavioralCoverVariant[]; error?: string };
      if (!res.ok || !data.variants) {
        setSaveError(data.error ?? "Não foi possível gerar as 3 capas A/B.");
        return;
      }
      setCoverVariants(data.variants);
      setActiveIndex(0);
    } catch {
      setSaveError("Falha de conexão ao gerar capas A/B.");
    } finally {
      setCoverLabLoading(false);
    }
  }

  function handleSwitchBlueprint(nextBp: EditorialBlueprintId) {
    setActiveBlueprint(nextBp);
    setSelection({ type: "none" });
    // Preserva os textos atuais que o usuário já tenha editado nos slides ao trocar a direção de arte!
    let mergedDraft = draft;
    if (draft.kind === "typo_carousel" || draft.kind === "hybrid_carousel") {
      const car = draft as CarouselPayload;
      mergedDraft = {
        ...car,
        slides: car.slides.map((origSlide, idx) => {
          const edited = slides[idx];
          const curTitle = edited?.blocks.find((b) => b.id.endsWith("_title"))?.text;
          const curBody = edited?.blocks.find((b) => b.id.endsWith("_body"))?.text;
          return {
            ...origSlide,
            title: curTitle ?? origSlide.title,
            body: curBody ?? origSlide.body,
          };
        }),
      };
    }
    setSlides(
      composeEditorialSlidesWithDesignAgent({
        draft: mergedDraft,
        rawBgUrls,
        brandName,
        brandLogoUrl,
        brandPrimary,
        brandAccent,
        visualTheme,
        brandNicheContext,
        seed: threadId,
        blueprintOverride: nextBp,
        ignoreSaved: true,
      }),
    );
  }

  function applyCoverVariant(variant: BehavioralCoverVariant) {
    setSlides((prev) =>
      prev.map((slide, idx) => {
        if (idx !== 0) return slide;
        const titleBlock = slide.blocks.find((b) => b.fontSize >= 24) ?? slide.blocks[0];
        const bodyBlock = slide.blocks.find((b) => b.id !== titleBlock?.id && b.fontSize >= 15);
        return {
          ...slide,
          blocks: slide.blocks.map((b) => {
            if (titleBlock && b.id === titleBlock.id) return { ...b, text: variant.title };
            if (bodyBlock && b.id === bodyBlock.id) return { ...b, text: variant.body };
            return b;
          }),
        };
      }),
    );
    setActiveIndex(0);
  }

  return (
    <section
      id="editor-visual"
      aria-label="Editor visual de slides em camadas"
      className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-xs"
    >
      {/* Barra superior limpa com salvamento e download direto em PNG */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Layers className="size-4 text-brand-signal" aria-hidden="true" />
            Slide {activeIndex + 1} de {slides.length}
          </span>
          <div className="inline-flex rounded-md border border-border p-0.5 text-xs">
            {(["4:5", "9:16"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setAspect(fmt)}
                className={`rounded px-2 py-0.5 font-medium ${
                  aspect === fmt ? "bg-accent text-foreground" : "text-muted-foreground"
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
          <Button type="button" size="sm" variant="outline" onClick={handleAddText} className="h-8 text-xs">
            <Plus className="size-3.5" aria-hidden="true" />
            Adicionar texto
          </Button>
          {assetId ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={coverLabLoading}
              onClick={() => void handleGenerateCoverVariants()}
              className="h-8 text-xs"
              title="Testar 3 opções comportamentais de capa (1 crédito)"
            >
              {coverLabLoading ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <FlaskConical className="size-3.5 text-brand-signal" aria-hidden="true" />
              )}
              Capas A/B (1 cr)
            </Button>
          ) : null}
        </div>

        <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          {assetId ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleSave}
              disabled={saving}
              className="w-full sm:w-auto"
            >
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : savedToast ? (
                <Check className="size-3.5 text-success" aria-hidden="true" />
              ) : (
                <Save className="size-3.5" aria-hidden="true" />
              )}
              {savedToast ? "Alterações salvas" : "Salvar alterações"}
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            className="w-full sm:w-auto"
            onClick={() =>
              void exportEditableSlideToPng(
                activeSlide,
                `kitefy-slide-${String(activeIndex + 1).padStart(2, "0")}.png`,
                aspect,
              )
            }
          >
            <Download className="size-3.5" aria-hidden="true" />
            Baixar PNG (este slide)
          </Button>
          {slides.length > 1 ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={exportingAll}
              className="w-full sm:w-auto"
              onClick={() => void handleExportAll()}
            >
              {exportingAll ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="size-3.5" aria-hidden="true" />
              )}
              {exportingAll ? "Exportando..." : `Baixar todos (${slides.length} PNGs)`}
            </Button>
          ) : null}
        </div>
      </div>

      {saveError ? (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {saveError}
        </p>
      ) : null}

      {/* Seletor gratuito de Direção de Arte Editorial (5 Blueprints de Agência) */}
      <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-border/70 bg-muted/25 px-3 py-2 sm:flex-wrap">
        <span className="mr-1 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Direção de Arte <span className="font-normal text-brand-signal">(grátis)</span>:
        </span>
        {EDITORIAL_BLUEPRINTS.map((bp) => {
          const isCurrent = activeBlueprint === bp.id;
          return (
            <button
              key={bp.id}
              type="button"
              onClick={() => handleSwitchBlueprint(bp.id)}
              title={bp.shortDesc}
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                isCurrent
                  ? "border-brand-signal bg-brand-signal/12 text-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {bp.label}
            </button>
          );
        })}
      </div>

      {coverVariants.length > 0 ? (
        <div className="grid gap-2.5 rounded-xl border border-orange-200 bg-orange-50/60 p-3 md:grid-cols-3 dark:border-orange-900/50 dark:bg-orange-950/25">
          {coverVariants.map((variant, i) => (
            <div
              key={i}
              className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-3 text-xs"
            >
              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-signal">
                  {variant.bias} · {variant.author}
                </p>
                <p className="font-semibold text-foreground">{variant.title}</p>
                <p className="text-muted-foreground">{variant.body}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => applyCoverVariant(variant)}
                className="h-7 w-full text-[11px]"
              >
                Aplicar na Capa (Slide 1)
              </Button>
            </div>
          ))}
        </div>
      ) : null}

      {/* Layout lado a lado no PC (miniaturas | canvas | propriedades); enxuto e vertical no mobile */}
      <div className="grid gap-3 md:grid-cols-[116px_minmax(0,1fr)_272px] md:items-start">
        <SlideThumbnails
          slides={slides}
          activeIndex={activeIndex}
          onSelect={(i) => {
            setActiveIndex(i);
            setSelection({ type: "none" });
          }}
          onAdd={handleAddSlide}
          onDuplicate={handleDuplicateSlide}
          onRemove={handleRemoveSlide}
        />

        <SlideCanvas
          slide={activeSlide}
          aspect={aspect}
          selection={selection}
          onSelect={setSelection}
          onUpdateBlock={handleUpdateBlock}
          onUpdateImage={handleUpdateImage}
          onUpdateLogo={handleUpdateLogo}
          onUpdateVector={handleUpdateVector}
        />

        <PropertyPanel
          slide={activeSlide}
          selection={selection}
          onUpdateSlide={(patch) => updateActiveSlide((s) => ({ ...s, ...patch }))}
          onUpdateBlock={handleUpdateBlock}
          onUpdateImage={handleUpdateImage}
          onRemoveImage={handleRemoveImage}
          onUpdateLogo={handleUpdateLogo}
          onRemoveLogo={handleRemoveLogo}
          onUpdateVector={handleUpdateVector}
          onRemoveVector={handleRemoveVector}
          onAddVector={handleAddVector}
          onAddText={handleAddText}
          onDuplicateBlock={handleDuplicateBlock}
          onRemoveBlock={handleRemoveBlock}
          onDistributeBlocks={handleDistributeBlocks}
        />
      </div>
    </section>
  );
}
