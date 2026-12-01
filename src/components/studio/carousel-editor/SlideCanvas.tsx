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
    case "split_panel":
      return <div className="h-full w-full" style={{ backgroundColor: shape.color }} />;
    case "wave_divider":
      return (
        <svg viewBox="0 0 100 40" className="h-full w-full" preserveAspectRatio="none">
          <path
            d="M0,22 C28,4 72,38 100,16 L100,40 L0,40 Z"
            fill={shape.color}
          />
        </svg>
      );
    case "swiss_lines":
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
          <line x1="0" y1="0" x2="100" y2="0" stroke={shape.color} strokeWidth="0.9" />
          <line x1="0" y1="100" x2="100" y2="100" stroke={shape.color} strokeWidth="0.9" />
          <line x1="25" y1="0" x2="25" y2="100" stroke={shape.color} strokeWidth="0.6" />
          <line x1="75" y1="0" x2="75" y2="100" stroke={shape.color} strokeWidth="0.6" />
        </svg>
      );
    case "brush_highlight":
      return (
        <svg viewBox="0 0 200 32" className="h-full w-full" preserveAspectRatio="none">
          <path
            d="M4,18 Q48,6 104,15 T196,12 L192,26 Q130,30 82,24 T6,27 Z"
            fill={shape.color}
          />
        </svg>
      );
    case "geometric_badge":
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <circle cx="50" cy="50" r="44" fill="none" stroke={shape.color} strokeWidth="3" strokeDasharray="6 5" />
          <circle cx="50" cy="50" r="30" fill={shape.color} fillOpacity="0.22" />
        </svg>
      );
    case "swipe_arrow":
      return (
        <div
          className="flex h-full w-full items-center justify-end gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em]"
          style={{ color: shape.color }}
        >
          <span>{shape.label || "Arraste"}</span>
          <span aria-hidden="true">→</span>
        </div>
      );
    case "big_numeral":
      return (
        <svg viewBox="0 0 120 96" className="h-full w-full">
          <text
            x="0"
            y="84"
            fontSize="94"
            fontWeight="800"
            fontFamily="var(--font-editorial-serif), Georgia, serif"
            fill={shape.color}
          >
            {shape.label || "01"}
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
        {/* Camada de imagem (z-0 — suporta full, top_split 52% ou framed_card de revista) */}
        {slide.image?.url ? (() => {
          const frameMode = slide.image.frameMode ?? "full";
          const frameStyle: React.CSSProperties =
            frameMode === "top_split"
              ? { left: 0, top: 0, width: "100%", height: "50%", overflow: "hidden" }
              : frameMode === "framed_card"
                ? {
                    left: "7%",
                    top: "14%",
                    width: "86%",
                    height: "42%",
                    overflow: "hidden",
                    borderRadius: `${Math.round(14 * scale)}px`,
                    boxShadow: "0 12px 28px rgba(0,0,0,0.18)",
                  }
                : { inset: 0, overflow: "hidden" };
          return (
            <div
              onPointerDown={startDragImage}
              className={`absolute z-0 cursor-move ${
                selection.type === "image" ? "ring-2 ring-inset ring-brand-signal" : ""
              }`}
              style={frameStyle}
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
                  borderRadius: frameMode === "full" ? `${slide.image.borderRadius * scale}px` : undefined,
                  border:
                    slide.image.borderWidth > 0
                      ? `${slide.image.borderWidth * scale}px solid ${slide.image.borderColor}`
                      : undefined,
                }}
              />
            </div>
          );
        })() : null}

        {/* Overlay / Gradiente cinematográfico (z-10) */}
        {slide.overlayOpacity > 0 ? (() => {
          const alpha = Math.min(0.92, slide.overlayOpacity / 100);
          const styleMode = slide.overlayStyle ?? "flat";
          const bg =
            styleMode === "bottom_gradient"
              ? `linear-gradient(to bottom, rgba(12,10,24,${(alpha * 0.22).toFixed(2)}) 0%, rgba(12,10,24,${(alpha * 0.35).toFixed(2)}) 36%, rgba(12,10,24,${Math.min(0.92, alpha * 1.45).toFixed(2)}) 72%, rgba(12,10,24,${Math.min(0.96, alpha * 1.65).toFixed(2)}) 100%)`
              : styleMode === "top_gradient"
                ? `linear-gradient(to top, rgba(12,10,24,${(alpha * 0.18).toFixed(2)}) 0%, rgba(12,10,24,${Math.min(0.9, alpha * 1.45).toFixed(2)}) 100%)`
                : `rgba(15, 11, 34, ${alpha})`;
          return (
            <div
              className="pointer-events-none absolute inset-0 z-10"
              style={{ background: bg }}
            />
          );
        })() : null}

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

        {/* Logomarca real da marca (z-30 — cresce/diminui livremente pela largura, sempre atrás do texto) */}
        {slide.logo?.url ? (
          <div
            onPointerDown={startDragLogo}
            onClick={(e) => {
              e.stopPropagation();
              onSelect({ type: "logo" });
            }}
            className={`absolute z-30 cursor-move ${
              selection.type === "logo" ? "ring-2 ring-brand-signal" : "hover:ring-1 hover:ring-white/60"
            }`}
            style={{
              left: `${Math.max(2, Math.min(98 - slide.logo.width, slide.logo.x))}%`,
              top: `${Math.max(2, Math.min(90, slide.logo.y))}%`,
              width: `${slide.logo.width}%`,
              opacity: slide.logo.opacity / 100,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.logo.url}
              alt="Logomarca da marca"
              draggable={false}
              className="block h-auto w-full object-contain object-left drop-shadow"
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
