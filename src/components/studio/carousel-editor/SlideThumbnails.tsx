"use client";

import { Copy, Plus, Trash2 } from "lucide-react";
import type { EditableSlide } from "./types";

export function SlideThumbnails({
  slides,
  activeIndex,
  onSelect,
  onAdd,
  onDuplicate,
  onRemove,
}: {
  slides: EditableSlide[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onAdd: () => void;
  onDuplicate: (index: number) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <aside
      aria-label="Miniaturas dos slides"
      className="flex gap-2 overflow-x-auto pb-1 md:max-h-[560px] md:w-full md:flex-col md:overflow-x-hidden md:overflow-y-auto md:pb-0 md:pr-1 scrollbar-thin"
    >
      {slides.map((slide, idx) => {
        const active = idx === activeIndex;
        const previewTitle =
          slide.blocks.find((b) => b.fontSize >= 20)?.text.replace(/==/g, "") ||
          slide.blocks[0]?.text.replace(/==/g, "") ||
          `Slide ${idx + 1}`;
        return (
          <div
            key={slide.id}
            className={`group relative shrink-0 rounded-lg border p-1 transition-all md:w-full ${
              active
                ? "border-brand-signal bg-brand-signal/10 ring-1 ring-brand-signal/40"
                : "border-border bg-card hover:border-foreground/30"
            }`}
          >
            <button
              type="button"
              onClick={() => onSelect(idx)}
              className="flex w-20 flex-col gap-1 text-left md:w-full"
            >
              <div
                className="relative flex aspect-[4/5] w-full items-end overflow-hidden rounded-md p-2"
                style={{ backgroundColor: slide.backgroundColor }}
              >
                {slide.image?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={slide.image.url}
                    alt=""
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-75"
                  />
                ) : null}
                <span className="relative z-10 line-clamp-2 text-[9px] font-semibold leading-tight text-white drop-shadow">
                  {previewTitle}
                </span>
              </div>
              <span className="font-mono text-[10px] text-muted-foreground">
                Slide {idx + 1}
              </span>
            </button>

            <div
              className={`absolute right-1.5 top-1.5 flex gap-1 transition-opacity ${
                active ? "opacity-100" : "opacity-0"
              } md:gap-0.5 md:opacity-0 md:group-hover:opacity-100`}
            >
              <button
                type="button"
                onClick={() => onDuplicate(idx)}
                title="Duplicar slide"
                aria-label={`Duplicar slide ${idx + 1}`}
                className="rounded bg-black/75 p-1.5 text-white hover:bg-black md:p-1"
              >
                <Copy className="size-3 md:size-2.5" aria-hidden="true" />
              </button>
              {slides.length > 1 ? (
                <button
                  type="button"
                  onClick={() => onRemove(idx)}
                  title="Remover slide"
                  aria-label={`Remover slide ${idx + 1}`}
                  className="rounded bg-black/75 p-1.5 text-white hover:bg-destructive md:p-1"
                >
                  <Trash2 className="size-3 md:size-2.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={onAdd}
        className="flex h-24 w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground md:h-11 md:w-full md:flex-row"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        <span>Novo slide</span>
      </button>
    </aside>
  );
}
