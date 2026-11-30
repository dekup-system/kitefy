"use client";

import { useState, useTransition } from "react";
import { Check, Download, Loader2, Plus, Save, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SlideThumbnails } from "./SlideThumbnails";
import { SlideCanvas, type SelectionTarget } from "./SlideCanvas";
import { PropertyPanel } from "./PropertyPanel";
import { exportEditableSlideToPng } from "./export-canvas";
import {
  buildInitialEditableSlides,
  createDefaultTextBlock,
  type EditableImageLayer,
  type EditableSlide,
  type EditableTextBlock,
} from "./types";
import type { ContentPayload } from "@/types/domain";
import { saveEditedSlidesAction } from "@/lib/studio/actions";

export function CarouselEditor({
  assetId,
  threadId,
  draft,
  signedUrls,
  brandPrimary,
  brandAccent,
}: {
  assetId: string | null;
  threadId: string;
  draft: ContentPayload;
  signedUrls: string[];
  brandPrimary?: string;
  brandAccent?: string;
}) {
  const [slides, setSlides] = useState<EditableSlide[]>(() =>
    buildInitialEditableSlides(draft, signedUrls, brandPrimary, brandAccent),
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [aspect, setAspect] = useState<"4:5" | "9:16">("4:5");
  const [selection, setSelection] = useState<SelectionTarget>({ type: "none" });
  const [open, setOpen] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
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
    startSave(async () => {
      const fd = new FormData();
      fd.set("assetId", assetId);
      fd.set("threadId", threadId);
      fd.set("slidesJson", JSON.stringify(slides));
      const res = await saveEditedSlidesAction(fd);
      if (res.ok) {
        setSavedToast(true);
        setTimeout(() => setSavedToast(false), 3000);
      }
    });
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Editor Visual</p>
          <p className="text-xs text-muted-foreground">
            Ajuste textos, fontes, cores, sombras e posição diretamente nos slides.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => setOpen(true)}>
          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
          Abrir editor visual
        </Button>
      </div>
    );
  }

  return (
    <section
      id="editor-visual"
      aria-label="Editor visual de slides"
      className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-xs"
    >
      {/* Barra superior compacta do editor */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            Editor Visual · Slide {activeIndex + 1}/{slides.length}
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
          <Button type="button" size="sm" variant="outline" onClick={handleAddText} className="h-7 text-xs">
            <Plus className="size-3" aria-hidden="true" />
            Adicionar texto
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              void exportEditableSlideToPng(activeSlide, `kitefy-slide-${activeIndex + 1}.png`, aspect)
            }
          >
            <Download className="size-3.5" aria-hidden="true" />
            Baixar PNG
          </Button>
          {assetId ? (
            <Button type="button" size="sm" onClick={handleSave} disabled={saving}>
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : savedToast ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                <Save className="size-3.5" aria-hidden="true" />
              )}
              {savedToast ? "Salvo" : "Salvar"}
            </Button>
          ) : null}
          <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
            Fechar
          </Button>
        </div>
      </div>

      {/* Layout 3 colunas no desktop; empilhado e enxuto no mobile */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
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
        />

        <PropertyPanel
          slide={activeSlide}
          selection={selection}
          onUpdateSlide={(patch) => updateActiveSlide((s) => ({ ...s, ...patch }))}
          onUpdateBlock={handleUpdateBlock}
          onUpdateImage={handleUpdateImage}
          onAddText={handleAddText}
          onDuplicateBlock={handleDuplicateBlock}
          onRemoveBlock={handleRemoveBlock}
          onDistributeBlocks={handleDistributeBlocks}
        />
      </div>
    </section>
  );
}
