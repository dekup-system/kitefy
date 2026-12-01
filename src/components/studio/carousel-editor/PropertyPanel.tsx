"use client";

import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  Copy,
  Image as ImageIcon,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  FONT_OPTIONS,
  type EditableImageLayer,
  type EditableLogoLayer,
  type EditableSlide,
  type EditableTextBlock,
  type EditableVectorShape,
  type EditorFontFamily,
  type VectorShapeKind,
} from "./types";
import type { SelectionTarget } from "./SlideCanvas";

export function PropertyPanel({
  slide,
  selection,
  onUpdateSlide,
  onUpdateBlock,
  onUpdateImage,
  onRemoveImage,
  onUpdateLogo,
  onRemoveLogo,
  onUpdateVector,
  onRemoveVector,
  onAddVector,
  onAddText,
  onDuplicateBlock,
  onRemoveBlock,
  onDistributeBlocks,
}: {
  slide: EditableSlide;
  selection: SelectionTarget;
  onUpdateSlide: (patch: Partial<EditableSlide>) => void;
  onUpdateBlock: (id: string, patch: Partial<EditableTextBlock>) => void;
  onUpdateImage: (patch: Partial<EditableImageLayer>) => void;
  onRemoveImage: () => void;
  onUpdateLogo: (patch: Partial<EditableLogoLayer>) => void;
  onRemoveLogo: () => void;
  onUpdateVector: (id: string, patch: Partial<EditableVectorShape>) => void;
  onRemoveVector: (id: string) => void;
  onAddVector: (kind: VectorShapeKind) => void;
  onAddText: () => void;
  onDuplicateBlock: (id: string) => void;
  onRemoveBlock: (id: string) => void;
  onDistributeBlocks: () => void;
}) {
  const selectedBlock =
    selection.type === "text" ? slide.blocks.find((b) => b.id === selection.id) ?? null : null;
  const selectedVector =
    selection.type === "vector"
      ? (slide.vectors ?? []).find((v) => v.id === selection.id) ?? null
      : null;

  return (
    <aside
      aria-label="Painel de propriedades"
      className="w-full space-y-4 rounded-xl border border-border bg-card p-3.5 md:max-h-[560px] md:overflow-y-auto scrollbar-thin"
    >
      {/* NENHUM ELEMENTO SELECIONADO -> CONFIGURAÇÕES DO SLIDE */}
      {selection.type === "none" ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Configurações do slide
            </h3>
            <Button type="button" size="sm" variant="outline" onClick={onAddText} className="h-7 text-xs">
              <Plus className="size-3" aria-hidden="true" />
              Texto
            </Button>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-foreground">Cor de fundo</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={slide.backgroundColor}
                onChange={(e) => onUpdateSlide({ backgroundColor: e.target.value })}
                className="h-8 w-10 cursor-pointer rounded border border-border bg-transparent"
              />
              <span className="font-mono text-xs text-muted-foreground">{slide.backgroundColor}</span>
            </div>
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="flex justify-between font-medium text-foreground">
              <span>Escurecer fundo (contraste)</span>
              <span className="font-mono text-muted-foreground">{slide.overlayOpacity}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={85}
              value={slide.overlayOpacity}
              onChange={(e) => onUpdateSlide({ overlayOpacity: Number(e.target.value) })}
              className="w-full accent-brand-signal"
            />
          </label>

          {slide.blocks.length > 1 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onDistributeBlocks}
              className="w-full text-xs"
            >
              Distribuir blocos verticalmente
            </Button>
          ) : null}

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-foreground">Adicionar elemento vetorial</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { kind: "accent_bar", label: "+ Barra" },
                  { kind: "dot_grid", label: "+ Grade" },
                  { kind: "corner_arc", label: "+ Arco" },
                  { kind: "editorial_frame", label: "+ Moldura" },
                ] as const
              ).map((v) => (
                <Button
                  key={v.kind}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onAddVector(v.kind)}
                  className="h-7 text-[11px]"
                >
                  {v.label}
                </Button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            Clique em qualquer texto, vetor ou imagem no slide para editar ou remover.
          </p>
        </div>
      ) : null}

      {/* LOGOMARCA SELECIONADA */}
      {selection.type === "logo" && slide.logo ? (
        <div className="space-y-3.5 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold uppercase tracking-wider text-muted-foreground">
              Logomarca
            </h3>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7 text-destructive"
              title="Remover logomarca deste slide"
              onClick={onRemoveLogo}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </Button>
          </div>

          <label className="block space-y-1">
            <span className="flex justify-between font-medium text-foreground">
              <span>Tamanho</span>
              <span className="font-mono text-muted-foreground">{slide.logo.width}%</span>
            </span>
            <input
              type="range"
              min={10}
              max={48}
              value={slide.logo.width}
              onChange={(e) => onUpdateLogo({ width: Number(e.target.value) })}
              className="w-full accent-brand-signal"
            />
          </label>

          <label className="block space-y-1">
            <span className="flex justify-between font-medium text-foreground">
              <span>Opacidade</span>
              <span className="font-mono text-muted-foreground">{slide.logo.opacity}%</span>
            </span>
            <input
              type="range"
              min={15}
              max={100}
              value={slide.logo.opacity}
              onChange={(e) => onUpdateLogo({ opacity: Number(e.target.value) })}
              className="w-full accent-brand-signal"
            />
          </label>
        </div>
      ) : null}

      {/* VETOR SELECIONADO */}
      {selectedVector ? (
        <div className="space-y-3.5 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold uppercase tracking-wider text-muted-foreground">
              Elemento vetorial
            </h3>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7 text-destructive"
              title="Remover vetor"
              onClick={() => onRemoveVector(selectedVector.id)}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </Button>
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-foreground">Cor</span>
            <input
              type="color"
              value={selectedVector.color}
              onChange={(e) => onUpdateVector(selectedVector.id, { color: e.target.value })}
              className="h-8 w-full cursor-pointer rounded border border-border bg-transparent"
            />
          </label>

          <label className="block space-y-1">
            <span className="flex justify-between font-medium text-foreground">
              <span>Opacidade</span>
              <span className="font-mono text-muted-foreground">{selectedVector.opacity}%</span>
            </span>
            <input
              type="range"
              min={5}
              max={100}
              value={selectedVector.opacity}
              onChange={(e) => onUpdateVector(selectedVector.id, { opacity: Number(e.target.value) })}
              className="w-full accent-brand-signal"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Largura</span>
                <span className="font-mono text-muted-foreground">{selectedVector.width}%</span>
              </span>
              <input
                type="range"
                min={3}
                max={100}
                value={selectedVector.width}
                onChange={(e) => onUpdateVector(selectedVector.id, { width: Number(e.target.value) })}
                className="w-full accent-brand-signal"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Altura</span>
                <span className="font-mono text-muted-foreground">{selectedVector.height}%</span>
              </span>
              <input
                type="range"
                min={1}
                max={100}
                value={Math.round(selectedVector.height)}
                onChange={(e) => onUpdateVector(selectedVector.id, { height: Number(e.target.value) })}
                className="w-full accent-brand-signal"
              />
            </label>
          </div>
        </div>
      ) : null}

      {/* TEXTO SELECIONADO */}
      {selectedBlock ? (
        <div className="space-y-3.5 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold uppercase tracking-wider text-muted-foreground">Texto</h3>
            <div className="flex gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                title="Duplicar bloco"
                onClick={() => onDuplicateBlock(selectedBlock.id)}
              >
                <Copy className="size-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 text-destructive"
                title="Remover bloco"
                onClick={() => onRemoveBlock(selectedBlock.id)}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-foreground">Conteúdo</span>
            <textarea
              rows={3}
              value={selectedBlock.text}
              onChange={(e) => onUpdateBlock(selectedBlock.id, { text: e.target.value })}
              className="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground"
            />
            <span className="text-[10px] text-muted-foreground">
              Dica: use ==palavra== para destacar com cor.
            </span>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="font-medium text-foreground">Fonte</span>
              <select
                value={selectedBlock.fontFamily}
                onChange={(e) =>
                  onUpdateBlock(selectedBlock.id, { fontFamily: e.target.value as EditorFontFamily })
                }
                className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-foreground">Peso</span>
              <select
                value={selectedBlock.fontWeight}
                onChange={(e) =>
                  onUpdateBlock(selectedBlock.id, {
                    fontWeight: Number(e.target.value) as EditableTextBlock["fontWeight"],
                  })
                }
                className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value={400}>Normal (400)</option>
                <option value={500}>Médio (500)</option>
                <option value={600}>Semibold (600)</option>
                <option value={700}>Negrito (700)</option>
                <option value={800}>Extra (800)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Tamanho</span>
                <span className="font-mono text-muted-foreground">{selectedBlock.fontSize}</span>
              </span>
              <input
                type="range"
                min={12}
                max={64}
                value={selectedBlock.fontSize}
                onChange={(e) => onUpdateBlock(selectedBlock.id, { fontSize: Number(e.target.value) })}
                className="w-full accent-brand-signal"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Opacidade</span>
                <span className="font-mono text-muted-foreground">{selectedBlock.opacity}%</span>
              </span>
              <input
                type="range"
                min={10}
                max={100}
                value={selectedBlock.opacity}
                onChange={(e) => onUpdateBlock(selectedBlock.id, { opacity: Number(e.target.value) })}
                className="w-full accent-brand-signal"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="font-medium text-foreground">Cor</span>
              <input
                type="color"
                value={selectedBlock.color}
                onChange={(e) => onUpdateBlock(selectedBlock.id, { color: e.target.value })}
                className="h-8 w-full cursor-pointer rounded border border-border bg-transparent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-foreground">Destaque</span>
              <input
                type="color"
                value={selectedBlock.highlightColor}
                onChange={(e) => onUpdateBlock(selectedBlock.id, { highlightColor: e.target.value })}
                className="h-8 w-full cursor-pointer rounded border border-border bg-transparent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-foreground">Fundo</span>
              <div className="flex gap-1">
                <input
                  type="color"
                  value={selectedBlock.backgroundColor || "#181331"}
                  onChange={(e) => onUpdateBlock(selectedBlock.id, { backgroundColor: e.target.value })}
                  className="h-8 w-full cursor-pointer rounded border border-border bg-transparent"
                />
                {selectedBlock.backgroundColor ? (
                  <button
                    type="button"
                    onClick={() => onUpdateBlock(selectedBlock.id, { backgroundColor: "" })}
                    title="Sem fundo"
                    className="rounded border border-border px-1.5 text-[10px]"
                  >
                    ×
                  </button>
                ) : null}
              </div>
            </label>
          </div>

          {/* Alinhamento de texto e posicionamento automático */}
          <div className="space-y-1.5">
            <span className="font-medium text-foreground">Alinhamento & Posição</span>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: "left", icon: AlignLeft, label: "Alinhar à esquerda" },
                  { id: "center", icon: AlignCenter, label: "Centralizar texto" },
                  { id: "right", icon: AlignRight, label: "Alinhar à direita" },
                ] as const
              ).map((a) => (
                <Button
                  key={a.id}
                  type="button"
                  size="icon"
                  variant={selectedBlock.align === a.id ? "secondary" : "outline"}
                  className="size-7"
                  title={a.label}
                  onClick={() => onUpdateBlock(selectedBlock.id, { align: a.id })}
                >
                  <a.icon className="size-3.5" aria-hidden="true" />
                </Button>
              ))}
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="size-7"
                title="Centralizar horizontalmente no slide"
                onClick={() =>
                  onUpdateBlock(selectedBlock.id, { x: Math.round((100 - selectedBlock.width) / 2) })
                }
              >
                <AlignHorizontalJustifyCenter className="size-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="size-7"
                title="Centralizar verticalmente no slide"
                onClick={() => onUpdateBlock(selectedBlock.id, { y: 42 })}
              >
                <AlignVerticalJustifyCenter className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* Largura, espaçamento, sombra e borda */}
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Largura</span>
                <span className="font-mono text-muted-foreground">{selectedBlock.width}%</span>
              </span>
              <input
                type="range"
                min={20}
                max={96}
                value={selectedBlock.width}
                onChange={(e) => onUpdateBlock(selectedBlock.id, { width: Number(e.target.value) })}
                className="w-full accent-brand-signal"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Entrelinha</span>
                <span className="font-mono text-muted-foreground">{selectedBlock.lineHeight.toFixed(1)}</span>
              </span>
              <input
                type="range"
                min={10}
                max={20}
                value={Math.round(selectedBlock.lineHeight * 10)}
                onChange={(e) =>
                  onUpdateBlock(selectedBlock.id, { lineHeight: Number(e.target.value) / 10 })
                }
                className="w-full accent-brand-signal"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Sombra</span>
                <span className="font-mono text-muted-foreground">{selectedBlock.shadowIntensity}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={selectedBlock.shadowIntensity}
                onChange={(e) =>
                  onUpdateBlock(selectedBlock.id, { shadowIntensity: Number(e.target.value) })
                }
                className="w-full accent-brand-signal"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Blur</span>
                <span className="font-mono text-muted-foreground">{selectedBlock.shadowBlur}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={32}
                value={selectedBlock.shadowBlur}
                onChange={(e) =>
                  onUpdateBlock(selectedBlock.id, { shadowBlur: Number(e.target.value) })
                }
                className="w-full accent-brand-signal"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Borda</span>
                <span className="font-mono text-muted-foreground">{selectedBlock.borderWidth}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={6}
                value={selectedBlock.borderWidth}
                onChange={(e) =>
                  onUpdateBlock(selectedBlock.id, { borderWidth: Number(e.target.value) })
                }
                className="w-full accent-brand-signal"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Raio</span>
                <span className="font-mono text-muted-foreground">{selectedBlock.borderRadius}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={28}
                value={selectedBlock.borderRadius}
                onChange={(e) =>
                  onUpdateBlock(selectedBlock.id, { borderRadius: Number(e.target.value) })
                }
                className="w-full accent-brand-signal"
              />
            </label>
          </div>
        </div>
      ) : null}

      {/* IMAGEM SELECIONADA */}
      {selection.type === "image" && slide.image ? (
        <div className="space-y-3.5 text-xs">
          <h3 className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-muted-foreground">
            <ImageIcon className="size-3.5" aria-hidden="true" />
            Imagem
          </h3>

          <label className="block space-y-1">
            <span className="flex justify-between font-medium text-foreground">
              <span>Escala</span>
              <span className="font-mono text-muted-foreground">{slide.image.scale}%</span>
            </span>
            <input
              type="range"
              min={60}
              max={180}
              value={slide.image.scale}
              onChange={(e) => onUpdateImage({ scale: Number(e.target.value) })}
              className="w-full accent-brand-signal"
            />
          </label>

          <label className="block space-y-1">
            <span className="flex justify-between font-medium text-foreground">
              <span>Opacidade</span>
              <span className="font-mono text-muted-foreground">{slide.image.opacity}%</span>
            </span>
            <input
              type="range"
              min={10}
              max={100}
              value={slide.image.opacity}
              onChange={(e) => onUpdateImage({ opacity: Number(e.target.value) })}
              className="w-full accent-brand-signal"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Borda</span>
                <span className="font-mono text-muted-foreground">{slide.image.borderWidth}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={10}
                value={slide.image.borderWidth}
                onChange={(e) => onUpdateImage({ borderWidth: Number(e.target.value) })}
                className="w-full accent-brand-signal"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-medium text-foreground">
                <span>Raio</span>
                <span className="font-mono text-muted-foreground">{slide.image.borderRadius}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={40}
                value={slide.image.borderRadius}
                onChange={(e) => onUpdateImage({ borderRadius: Number(e.target.value) })}
                className="w-full accent-brand-signal"
              />
            </label>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onUpdateImage({ x: 0, y: 0, scale: 100 })}
              className="flex-1 text-xs"
            >
              Centralizar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={onRemoveImage}
              className="text-xs"
            >
              <Trash2 className="size-3" aria-hidden="true" />
              Remover
            </Button>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
