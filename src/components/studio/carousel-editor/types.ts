import type { CarouselPayload, ContentPayload, SingleCreativePayload } from "@/types/domain";

export type EditorFontFamily = "sans" | "serif" | "display" | "handwriting" | "mono";

/**
 * Largura de referência canônica do editor visual (px).
 * Tanto a prévia (ResizeObserver: `canvasWidth / CANVAS_REF_WIDTH`) quanto a
 * exportação PNG (`1080 / CANVAS_REF_WIDTH`) escalam a partir desta mesma base,
 * garantindo fidelidade 1:1 no celular, no desktop e no arquivo PNG final.
 */
export const CANVAS_REF_WIDTH = 390;

export const FONT_OPTIONS: { value: EditorFontFamily; label: string; css: string }[] = [
  { value: "sans", label: "Sans Editorial", css: "var(--font-geist-sans), Inter, system-ui, sans-serif" },
  { value: "serif", label: "Serif Editorial", css: "var(--font-editorial-serif), 'Playfair Display', Georgia, serif" },
  { value: "display", label: "Display Geométrica", css: "var(--font-editorial-display), 'Space Grotesk', system-ui, sans-serif" },
  { value: "handwriting", label: "Escrita à mão", css: "var(--font-handwriting), 'Caveat', cursive" },
  { value: "mono", label: "Mono Técnico", css: "var(--font-geist-mono), ui-monospace, monospace" },
];

export function fontCss(family: EditorFontFamily): string {
  return FONT_OPTIONS.find((f) => f.value === family)?.css ?? FONT_OPTIONS[0]!.css;
}

/**
 * Resolve `var(--font-...)` para o nome real da fonte carregada no navegador,
 * pois `CanvasRenderingContext2D.font` não interpreta CSS Custom Properties.
 */
export function resolveCanvasFontCss(family: EditorFontFamily): string {
  const raw = fontCss(family);
  if (typeof window === "undefined") {
    return raw.replace(/var\([^)]+\)\s*,?\s*/g, "");
  }
  const styles = window.getComputedStyle(document.body);
  return raw.replace(/var\((--[^)]+)\)/g, (_match, varName: string) => {
    const resolved = styles.getPropertyValue(varName).trim();
    return resolved || "Inter";
  });
}

export interface EditableTextBlock {
  id: string;
  text: string;
  x: number; // % (0..100)
  y: number; // % (0..100)
  width: number; // % (15..100)
  height: number; // auto when 0, else %
  fontFamily: EditorFontFamily;
  fontSize: number; // px in 540px virtual width (scaled 2x on 1080 export)
  fontWeight: 400 | 500 | 600 | 700 | 800;
  align: "left" | "center" | "right";
  color: string;
  opacity: number; // 0..100
  lineHeight: number; // 1.0..2.0
  letterSpacing: number; // -2..6 px
  backgroundColor: string; // "" = transparent
  highlightColor: string; // color for ==highlighted== words
  borderWidth: number; // 0..8
  borderColor: string;
  borderRadius: number; // 0..32
  shadowIntensity: number; // 0..100
  shadowX: number; // -20..20
  shadowY: number; // -20..20
  shadowBlur: number; // 0..40
}

export type ImageFrameMode = "full" | "top_split" | "framed_card";

export interface EditableImageLayer {
  url: string;
  x: number; // % offset (-50..50)
  y: number; // % offset (-50..50)
  scale: number; // 50..200 (%)
  opacity: number; // 0..100
  borderWidth: number; // 0..12
  borderColor: string;
  borderRadius: number; // 0..48
  shadowIntensity: number; // 0..100
  shadowBlur: number; // 0..40
  /** Arquitetura de enquadramento da foto IA: tela cheia, split superior 50% ou janela emoldurada. */
  frameMode?: ImageFrameMode;
}

export type VectorShapeKind =
  | "accent_bar"
  | "corner_arc"
  | "dot_grid"
  | "editorial_frame"
  | "diagonal_band"
  | "glow_orb"
  | "quote_mark"
  | "split_panel"
  | "wave_divider"
  | "swiss_lines"
  | "brush_highlight"
  | "geometric_badge"
  | "swipe_arrow"
  | "big_numeral";

export interface EditableVectorShape {
  id: string;
  kind: VectorShapeKind;
  x: number; // %
  y: number; // %
  width: number; // %
  height: number; // %
  color: string;
  opacity: number; // 0..100
  /** Texto curto opcional (ex.: numeral gigante "02" ou selo "ARRASTE →"). */
  label?: string;
}

export interface EditableLogoLayer {
  url: string;
  x: number; // %
  y: number; // %
  width: number; // % (8..45)
  opacity: number; // 0..100
}

export type OverlayStyle = "flat" | "bottom_gradient" | "top_gradient";

export interface EditableSlide {
  id: string;
  backgroundColor: string;
  overlayOpacity: number; // 0..85
  /** Estilo do véu de contraste: gradiente cinematográfico na base/topo ou véu chapado. */
  overlayStyle?: OverlayStyle;
  image: EditableImageLayer | null;
  logo?: EditableLogoLayer | null;
  vectors?: EditableVectorShape[];
  blocks: EditableTextBlock[];
}

export function createDefaultTextBlock(overrides: Partial<EditableTextBlock> = {}): EditableTextBlock {
  return {
    id: `txt_${Math.random().toString(36).slice(2, 9)}`,
    text: "Novo texto",
    x: 8,
    y: 40,
    width: 84,
    height: 0,
    fontFamily: "sans",
    fontSize: 24,
    fontWeight: 600,
    align: "left",
    color: "#FFFFFF",
    opacity: 100,
    lineHeight: 1.25,
    letterSpacing: 0,
    backgroundColor: "",
    highlightColor: "#FD3E01",
    borderWidth: 0,
    borderColor: "#FFFFFF",
    borderRadius: 8,
    shadowIntensity: 35,
    shadowX: 0,
    shadowY: 2,
    shadowBlur: 10,
    ...overrides,
  };
}

export function buildInitialEditableSlides(
  draft: ContentPayload,
  rawBgUrls: (string | null)[],
  brandPrimary = "#181331",
  brandAccent = "#FD3E01",
): EditableSlide[] {
  const saved = (draft as unknown as { _editorSlides?: EditableSlide[] })._editorSlides;
  if (Array.isArray(saved) && saved.length > 0) {
    return saved;
  }

  if (draft.kind === "typo_carousel" || draft.kind === "hybrid_carousel") {
    const carousel = draft as CarouselPayload;
    return carousel.slides.map((slide, idx) => {
      const isDark = idx === 0 || slide.layout === "cta";
      const bg = isDark ? brandPrimary : "#FFFFFF";
      const fg = isDark ? "#FFFFFF" : "#181331";
      const subFg = isDark ? "#E5E2F2" : "#3B3752";
      // USA APENAS imagem de fundo LIMPA (sem texto queimado) para nunca duplicar texto!
      const cleanImgUrl =
        slide.image_url && slide.image_url.startsWith("data:image/")
          ? slide.image_url
          : rawBgUrls[idx] ?? null;

      return {
        id: `slide_${idx + 1}`,
        backgroundColor: bg,
        overlayOpacity: cleanImgUrl ? 42 : 0,
        image: cleanImgUrl
          ? {
              url: cleanImgUrl,
              x: 0,
              y: 0,
              scale: 100,
              opacity: 100,
              borderWidth: 0,
              borderColor: "#FFFFFF",
              borderRadius: 0,
              shadowIntensity: 0,
              shadowBlur: 0,
            }
          : null,
        blocks: [
          createDefaultTextBlock({
            id: `s${idx}_title`,
            text: slide.title,
            x: 8,
            y: cleanImgUrl ? 50 : 24,
            width: 84,
            fontSize: idx === 0 ? 34 : 28,
            fontWeight: 700,
            color: cleanImgUrl ? "#FFFFFF" : fg,
            highlightColor: brandAccent,
            shadowIntensity: cleanImgUrl ? 65 : 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_body`,
            text: slide.body,
            x: 8,
            y: cleanImgUrl ? 70 : 52,
            width: 84,
            fontSize: 18,
            fontWeight: 400,
            lineHeight: 1.4,
            color: cleanImgUrl ? "#F6F5FB" : subFg,
            highlightColor: brandAccent,
            shadowIntensity: cleanImgUrl ? 50 : 0,
          }),
        ],
      };
    });
  }

  if (draft.kind === "single_creative") {
    const sc = draft as SingleCreativePayload;
    const cleanImgUrl = rawBgUrls[0] ?? null;
    return [
      {
        id: "slide_1",
        backgroundColor: brandPrimary,
        overlayOpacity: cleanImgUrl ? 40 : 0,
        image: cleanImgUrl
          ? {
              url: cleanImgUrl,
              x: 0,
              y: 0,
              scale: 100,
              opacity: 100,
              borderWidth: 0,
              borderColor: "#FFFFFF",
              borderRadius: 0,
              shadowIntensity: 0,
              shadowBlur: 0,
            }
          : null,
        blocks: [
          createDefaultTextBlock({
            id: "sc_head",
            text: sc.headline,
            x: 8,
            y: 22,
            width: 84,
            fontSize: 34,
            fontWeight: 800,
            color: "#FFFFFF",
            highlightColor: brandAccent,
          }),
          createDefaultTextBlock({
            id: "sc_sub",
            text: sc.subheadline,
            x: 8,
            y: 48,
            width: 84,
            fontSize: 19,
            fontWeight: 500,
            color: "#F6F5FB",
            highlightColor: brandAccent,
          }),
          createDefaultTextBlock({
            id: "sc_cta",
            text: sc.cta,
            x: 8,
            y: 76,
            width: 56,
            fontSize: 16,
            fontWeight: 700,
            align: "center",
            color: "#FFFFFF",
            backgroundColor: brandAccent,
            borderRadius: 10,
            shadowIntensity: 25,
          }),
        ],
      },
    ];
  }

  return [];
}
