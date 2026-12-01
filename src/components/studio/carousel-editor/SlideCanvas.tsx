"use client";

import { useEffect, useRef, useState } from "react";
import {
  CANVAS_REF_WIDTH,
  fontCss,
  type EditableLogoLayer,
  type EditableSlide,
  type EditableTextBlock,
  type EditableVectorShape,
} from "./types";

export type SelectionTarget =
  | { type: "none" }
  | { type: "text"; id: string }
  | { type: "image" }
  | { type: "logo" }
  | { type: "vector"; id: string };

function renderVectorSvg(shape: EditableVectorShape) {
  switch (shape.kind) {
    case "accent_bar":
      return <div className="h-full w-full rounded-full" style={{ backgroundColor: shape.color }} />;
    case "editorial_frame":
      return (
        <div
          className="h-full w-full rounded-lg border-2"
          style={{ borderColor: shape.color }}
        />
      );
    case "glow_orb":
      return (
        <div
          className="h-full w-full rounded-full blur-2xl"
          style={{ backgroundColor: shape.color }}
        />
      );
    case "corner_arc":
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
          <circle cx="80" cy="80" r="68" fill="none" stroke={shape.color} strokeWidth="6" />
          <circle cx="80" cy="80" r="46" fill="none" stroke={shape.color} strokeWidth="2.5" />
        </svg>
      );
    case "dot_grid":
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full">
          {[10, 26, 42, 58, 74].map((cx) =>
            [10, 26, 42, 58, 74].map((cy) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.6" fill={shape.color} />
            )),
          )}
        </svg>
      );
    case "diagonal_band":
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
          <polygon points="0,35 100,0 100,100 0,100" fill={shape.color} />
        </svg>
      );
    case "quote_mark":
      return (
        <svg viewBox="0 0 64 48" className="h-full w-full">
          <text
            x="0"
            y="44"
            fontSize="58"
            fontWeight="800"
            fontFamily="Georgia, serif"
            fill={shape.color}
          >
            “
          </text>
        </svg>
      );
  }
}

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
  onUpdateLogo,
  onUpdateVector,
}: {
  slide: EditableSlide;
  aspect: "4:5" | "9:16";
  selection: SelectionTarget;
  onSelect: (target: SelectionTarget) => void;
  onUpdateBlock: (id: string, patch: Partial<EditableTextBlock>) => void;
  onUpdateImage: (patch: Partial<NonNullable<EditableSlide["image"]>>) => void;
  onUpdateLogo: (patch: Partial<EditableLogoLayer>) => void;
  onUpdateVector: (id: string, patch: Partial<EditableVectorShape>) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canvasWidth, setCanvasWidth] = useState<number>(CANVAS_REF_WIDTH);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 40) setCanvasWidth(w);
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = canvasWidth / CANVAS_REF_WIDTH;

  function startDragLogo(e: React.PointerEvent) {
    if (!slide.logo) return;
    e.stopPropagation();
    onSelect({ type: "logo" });
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = slide.logo.x;
    const origY = slide.logo.y;
    const maxX = Math.max(0, 98 - slide.logo.width);

    const onMove = (ev: PointerEvent) => {
      const dx = ((ev.clientX - startX) / rect.width) * 100;
      const dy = ((ev.clientY - startY) / rect.height) * 100;
      onUpdateLogo({
        x: Math.round(Math.max(2, Math.min(maxX, origX + dx))),
        y: Math.round(Math.max(2, Math.min(87, origY + dy))),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startDragVector(e: React.PointerEvent, shape: EditableVectorShape) {
    e.stopPropagation();
    onSelect({ type: "vector", id: shape.id });
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = shape.x;
    const origY = shape.y;

    const onMove = (ev: PointerEvent) => {
      const dx = ((ev.clientX - startX) / rect.width) * 100;
      const dy = ((ev.clientY - startY) / rect.height) * 100;
      onUpdateVector(shape.id, {
        x: Math.round(Math.max(-30, Math.min(95, origX + dx))),
        y: Math.round(Math.max(-30, Math.min(95, origY + dy))),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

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
    <div className="flex items-center justify-center rounded-xl border border-border bg-muted/30 p-2.5 sm:p-4">
      <div
        ref={containerRef}
        onClick={() => onSelect({ type: "none" })}
        className={`relative w-full overflow-hidden rounded-xl shadow-lg select-none ${
          aspect === "9:16"
            ? "max-w-[270px] aspect-[9/16]"
            : "max-w-[320px] sm:max-w-[390px] aspect-[4/5]"
        }`}
        style={{ backgroundColor: slide.backgroundColor }}
      >
        {/* Camada de imagem (z-0 — sempre atrás de vetores e textos) */}
        {slide.image?.url ? (
          <div
            onPointerDown={startDragImage}
            className={`absolute inset-0 z-0 cursor-move ${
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

        {/* Overlay (z-10) */}
        {slide.overlayOpacity > 0 ? (
          <div
            className="pointer-events-none absolute inset-0 z-10"
            style={{ backgroundColor: `rgba(15, 11, 34, ${slide.overlayOpacity / 100})` }}
          />
        ) : null}

        {/* Camadas vetoriais SVG (z-20 — sempre atrás do texto) */}
        {(slide.vectors ?? []).map((shape) => {
          const isSelected = selection.type === "vector" && selection.id === shape.id;
          return (
            <div
              key={shape.id}
              onPointerDown={(e) => startDragVector(e, shape)}
              onClick={(e) => {
                e.stopPropagation();
                onSelect({ type: "vector", id: shape.id });
              }}
              className={`absolute z-20 cursor-move ${
                isSelected ? "ring-2 ring-brand-signal" : "hover:ring-1 hover:ring-brand-signal/50"
              }`}
              style={{
                left: `${shape.x}%`,
                top: `${shape.y}%`,
                width: `${shape.width}%`,
                height: `${shape.height}%`,
                opacity: shape.opacity / 100,
              }}
            >
              {renderVectorSvg(shape)}
            </div>
          );
        })}

        {/* Logomarca real da marca (z-30 — enquadrada com segurança, sempre atrás do texto) */}
        {slide.logo?.url ? (
          <div
            onPointerDown={startDragLogo}
            onClick={(e) => {
              e.stopPropagation();
              onSelect({ type: "logo" });
            }}
            className={`absolute z-30 flex cursor-move items-center ${
              selection.type === "logo" ? "ring-2 ring-brand-signal" : "hover:ring-1 hover:ring-white/60"
            }`}
            style={{
              left: `${Math.max(2, Math.min(96 - slide.logo.width, slide.logo.x))}%`,
              top: `${Math.max(2, Math.min(87, slide.logo.y))}%`,
              width: `${slide.logo.width}%`,
              height: "10.5%",
              opacity: slide.logo.opacity / 100,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.logo.url}
              alt="Logomarca da marca"
              draggable={false}
              className="max-h-full max-w-full object-contain object-left drop-shadow"
            />
          </div>
        ) : null}

        {/* Blocos de texto arrastáveis (z-40 — sempre acima de imagens, vetores e logo) */}
        {slide.blocks.map((block) => {
          const selected = selection.type === "text" && selection.id === block.id;
          const hasBox = Boolean(block.backgroundColor) || block.borderWidth > 0;
          return (
            <div
              key={block.id}
              onPointerDown={(e) => startDragBlock(e, block)}
              onClick={(e) => {
                e.stopPropagation();
                onSelect({ type: "text", id: block.id });
              }}
              className={`absolute z-40 cursor-move whitespace-pre-wrap break-words transition-shadow ${
                selected ? "ring-2 ring-brand-signal ring-offset-1 ring-offset-transparent" : "hover:ring-1 hover:ring-white/60"
              }`}
              style={{
                left: `${block.x}%`,
                top: `${block.y}%`,
                width: `${block.width}%`,
                minHeight: block.height > 0 ? `${block.height}%` : undefined,
                fontFamily: fontCss(block.fontFamily),
                fontSize: `${(block.fontSize * scale).toFixed(2)}px`,
                fontWeight: block.fontWeight,
                textAlign: block.align,
                color: block.color,
                opacity: block.opacity / 100,
                lineHeight: block.lineHeight,
                letterSpacing: `${(block.letterSpacing * scale).toFixed(2)}px`,
                backgroundColor: block.backgroundColor || "transparent",
                padding: hasBox
                  ? `${(8 * scale).toFixed(1)}px ${(12 * scale).toFixed(1)}px`
                  : `${(2 * scale).toFixed(1)}px ${(4 * scale).toFixed(1)}px`,
                borderRadius: `${(block.borderRadius * scale).toFixed(1)}px`,
                border:
                  block.borderWidth > 0
                    ? `${Math.max(1, block.borderWidth * scale).toFixed(1)}px solid ${block.borderColor}`
                    : undefined,
                textShadow:
                  block.shadowIntensity > 0
                    ? `${(block.shadowX * scale).toFixed(1)}px ${(block.shadowY * scale).toFixed(1)}px ${(block.shadowBlur * scale).toFixed(1)}px rgba(0,0,0,${block.shadowIntensity / 100})`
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
