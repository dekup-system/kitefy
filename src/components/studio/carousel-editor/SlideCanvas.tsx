"use client";

import { useRef } from "react";
import { fontCss, type EditableSlide, type EditableTextBlock } from "./types";

export type SelectionTarget =
  | { type: "none" }
  | { type: "text"; id: string }
  | { type: "image" };

function renderHighlightedText(text: string, highlightColor: string) {
  const parts = text.split(/(==.+?==)/g);
  return parts.map((part, i) => {
    if (part.startsWith("==") && part.endsWith("==")) {
      return (
        <mark
          key={i}
          style={{ backgroundColor: highlightColor, color: "#FFFFFF" }}
          className="rounded px-1 py-0.5"
        >
          {part.slice(2, -2)}
        </mark>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function SlideCanvas({
  slide,
  aspect,
  selection,
  onSelect,
  onUpdateBlock,
  onUpdateImage,
}: {
  slide: EditableSlide;
  aspect: "4:5" | "9:16";
  selection: SelectionTarget;
  onSelect: (target: SelectionTarget) => void;
  onUpdateBlock: (id: string, patch: Partial<EditableTextBlock>) => void;
  onUpdateImage: (patch: Partial<NonNullable<EditableSlide["image"]>>) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  function startDragBlock(e: React.PointerEvent, block: EditableTextBlock) {
    e.stopPropagation();
    onSelect({ type: "text", id: block.id });
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = block.x;
    const origY = block.y;

    const onMove = (ev: PointerEvent) => {
      const dx = ((ev.clientX - startX) / rect.width) * 100;
      const dy = ((ev.clientY - startY) / rect.height) * 100;
      onUpdateBlock(block.id, {
        x: Math.round(Math.max(0, Math.min(92, origX + dx))),
        y: Math.round(Math.max(0, Math.min(92, origY + dy))),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startDragImage(e: React.PointerEvent) {
    if (!slide.image) return;
    e.stopPropagation();
    onSelect({ type: "image" });
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = slide.image.x;
    const origY = slide.image.y;

    const onMove = (ev: PointerEvent) => {
      const dx = ((ev.clientX - startX) / rect.width) * 100;
      const dy = ((ev.clientY - startY) / rect.height) * 100;
      onUpdateImage({
        x: Math.round(Math.max(-50, Math.min(50, origX + dx))),
        y: Math.round(Math.max(-50, Math.min(50, origY + dy))),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <div className="flex flex-1 items-center justify-center rounded-xl border border-border bg-muted/30 p-3 sm:p-6">
      <div
        ref={containerRef}
        onClick={() => onSelect({ type: "none" })}
        className={`relative w-full overflow-hidden rounded-xl shadow-xl select-none ${
          aspect === "9:16" ? "max-w-[320px] aspect-[9/16]" : "max-w-[440px] aspect-[4/5]"
        }`}
        style={{ backgroundColor: slide.backgroundColor }}
      >
        {/* Camada de imagem */}
        {slide.image?.url ? (
          <div
            onPointerDown={startDragImage}
            className={`absolute inset-0 cursor-move ${
              selection.type === "image" ? "ring-2 ring-inset ring-brand-signal" : ""
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.image.url}
              alt=""
              draggable={false}
              className="h-full w-full object-cover"
              style={{
                transform: `translate(${slide.image.x}%, ${slide.image.y}%) scale(${slide.image.scale / 100})`,
                opacity: slide.image.opacity / 100,
                borderRadius: `${slide.image.borderRadius}px`,
                border:
                  slide.image.borderWidth > 0
                    ? `${slide.image.borderWidth}px solid ${slide.image.borderColor}`
                    : undefined,
                boxShadow:
                  slide.image.shadowIntensity > 0
                    ? `0 8px ${slide.image.shadowBlur}px rgba(0,0,0,${slide.image.shadowIntensity / 100})`
                    : undefined,
              }}
            />
          </div>
        ) : null}

        {/* Overlay */}
        {slide.overlayOpacity > 0 ? (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: `rgba(15, 11, 34, ${slide.overlayOpacity / 100})` }}
          />
        ) : null}

        {/* Blocos de texto arrastáveis */}
        {slide.blocks.map((block) => {
          const selected = selection.type === "text" && selection.id === block.id;
          return (
            <div
              key={block.id}
              onPointerDown={(e) => startDragBlock(e, block)}
              onClick={(e) => {
                e.stopPropagation();
                onSelect({ type: "text", id: block.id });
              }}
              className={`absolute cursor-move whitespace-pre-wrap break-words transition-shadow ${
                selected ? "ring-2 ring-brand-signal ring-offset-1 ring-offset-transparent" : "hover:ring-1 hover:ring-white/60"
              }`}
              style={{
                left: `${block.x}%`,
                top: `${block.y}%`,
                width: `${block.width}%`,
                minHeight: block.height > 0 ? `${block.height}%` : undefined,
                fontFamily: fontCss(block.fontFamily),
                fontSize: `${Math.round(block.fontSize * 0.8)}px`,
                fontWeight: block.fontWeight,
                textAlign: block.align,
                color: block.color,
                opacity: block.opacity / 100,
                lineHeight: block.lineHeight,
                letterSpacing: `${block.letterSpacing}px`,
                backgroundColor: block.backgroundColor || "transparent",
                padding: block.backgroundColor || block.borderWidth > 0 ? "8px 12px" : "2px 4px",
                borderRadius: `${block.borderRadius}px`,
                border:
                  block.borderWidth > 0
                    ? `${block.borderWidth}px solid ${block.borderColor}`
                    : undefined,
                textShadow:
                  block.shadowIntensity > 0
                    ? `${block.shadowX}px ${block.shadowY}px ${block.shadowBlur}px rgba(0,0,0,${block.shadowIntensity / 100})`
                    : undefined,
              }}
            >
              {renderHighlightedText(block.text, block.highlightColor)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
