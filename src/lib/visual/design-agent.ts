import type {
  CarouselPayload,
  ContentPayload,
  SingleCreativePayload,
  VisualThemeId,
} from "@/types/domain";
import {
  createDefaultTextBlock,
  type EditableSlide,
  type EditableTextBlock,
  type EditableVectorShape,
  type ImageFrameMode,
  type OverlayStyle,
} from "@/components/studio/carousel-editor/types";
import {
  resolveEditorialPalette,
  resolveNicheArtDirection,
  type NicheArtDirection,
} from "./niche-design-intelligence";

/**
 * Diretor de Arte Editorial v4 — Agência Modelo (custo US$ 0,00).
 *
 * Combina:
 *  - 5 Blueprints Editoriais completos rotacionados automaticamente a cada geração (`seed`),
 *    permitindo que a mesma marca publique dezenas de carrosséis com diagramações inéditas
 *    sem perder seus Ativos Distintivos (paleta, logomarca e par tipográfico);
 *  - Co-Direção Criativa com o LLM (`eyebrow`, grifos `==destaque==` e selos `stat_badge`);
 *  - 14 formas vetoriais autorais, gradientes cinematográficos e recortes `top_split` / `framed_card`.
 */

export type EditorialBlueprintId =
  | "kinfolk_magazine"
  | "bold_asymmetric"
  | "contemporary_split"
  | "cinematic_story"
  | "executive_authority";

export const EDITORIAL_BLUEPRINTS: {
  id: EditorialBlueprintId;
  label: string;
  shortDesc: string;
}[] = [
  { id: "kinfolk_magazine", label: "Revista Editorial", shortDesc: "Fotos emolduradas, papel quente e grid suíço" },
  { id: "bold_asymmetric", label: "Pôster Bold", shortDesc: "Alto contraste, barras laterais e energia visual" },
  { id: "contemporary_split", label: "Split Moderno", shortDesc: "Divisões 50/50, cabeçalhos duplos e selos" },
  { id: "cinematic_story", label: "Cinematográfico", shortDesc: "Degradês profundos, atmosfera e foco narrativo" },
  { id: "executive_authority", label: "Executivo & Dados", shortDesc: "Cards estruturados, numerais grandes e clareza" },
];

export function pickBlueprintFromSeed(seed?: string, niche?: NicheArtDirection): EditorialBlueprintId {
  const clean = (seed ?? "").trim();
  if (!clean) {
    if (niche?.id === "luxury_fashion_beauty" || niche?.id === "architecture_realestate") {
      return "kinfolk_magazine";
    }
    if (niche?.id === "fitness_sports") return "bold_asymmetric";
    if (niche?.id === "b2b_consulting_legal" || niche?.id === "tech_saas_digital") {
      return "executive_authority";
    }
    return "contemporary_split";
  }

  let hash = 2166136261;
  for (let i = 0; i < clean.length; i += 1) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = Math.abs(hash) % EDITORIAL_BLUEPRINTS.length;
  return EDITORIAL_BLUEPRINTS[idx]!.id;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0]! + clean[0]!, 16) || 24,
      g: parseInt(clean[1]! + clean[1]!, 16) || 19,
      b: parseInt(clean[2]! + clean[2]!, 16) || 49,
    };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16) || 24,
    g: parseInt(clean.slice(2, 4), 16) || 19,
    b: parseInt(clean.slice(4, 6), 16) || 49,
  };
}

function isDarkHex(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.52;
}

function isOrganicNiche(niche: NicheArtDirection): boolean {
  return (
    niche.id === "health_wellness" ||
    niche.id === "luxury_fashion_beauty" ||
    niche.id === "food_gastronomy" ||
    niche.id === "pet_vet"
  );
}

function isArchitecturalNiche(niche: NicheArtDirection): boolean {
  return (
    niche.id === "architecture_realestate" ||
    niche.id === "b2b_consulting_legal" ||
    niche.id === "tech_saas_digital"
  );
}

export function composeEditorialSlidesWithDesignAgent(input: {
  draft: ContentPayload;
  rawBgUrls: (string | null)[];
  brandName?: string;
  brandLogoUrl?: string | null;
  brandPrimary?: string;
  brandAccent?: string;
  visualTheme?: VisualThemeId;
  brandNicheContext?: string;
  /** Semente por geração (ex.: threadId) para variar o Blueprint Editorial a cada criação. */
  seed?: string;
  /** Permite trocar manualmente entre os 5 Blueprints de agência no Editor Visual (0 créditos). */
  blueprintOverride?: EditorialBlueprintId;
  /** Quando true, ignora `_editorSlides` salvo para recompor do zero no novo Blueprint. */
  ignoreSaved?: boolean;
}): EditableSlide[] {
  const { draft, rawBgUrls } = input;
  const saved = (draft as unknown as { _editorSlides?: EditableSlide[] })._editorSlides;
  const freshLogoUrl = input.brandLogoUrl?.trim() || null;
  if (!input.ignoreSaved && !input.blueprintOverride && Array.isArray(saved) && saved.length > 0) {
    return saved.map((s, idx) => ({
      ...s,
      vectors: Array.isArray(s.vectors) ? s.vectors : [],
      image: s.image ? { ...s.image, url: rawBgUrls[idx] || s.image.url } : null,
      logo: s.logo
        ? {
            ...s.logo,
            url: freshLogoUrl || s.logo.url,
            x: Math.max(2, Math.min(98 - s.logo.width, s.logo.x)),
            y: Math.max(2, Math.min(90, s.logo.y)),
          }
        : null,
    }));
  }

  const brandLabel = (input.brandName || "").trim();
  const logoUrl = input.brandLogoUrl?.trim() || null;

  const draftSample =
    draft.kind === "typo_carousel" || draft.kind === "hybrid_carousel"
      ? (draft as CarouselPayload).slides.map((s) => `${s.title} ${s.body}`).join(" ")
      : draft.kind === "single_creative"
        ? `${(draft as SingleCreativePayload).headline} ${(draft as SingleCreativePayload).subheadline}`
        : "";

  const niche = resolveNicheArtDirection(
    `${brandLabel} ${input.brandNicheContext ?? ""} ${draftSample}`,
  );
  const { primary, accent, lightSurface } = resolveEditorialPalette({
    brandPrimary: input.brandPrimary,
    brandAccent: input.brandAccent,
    niche,
  });

  const blueprint = input.blueprintOverride ?? pickBlueprintFromSeed(input.seed, niche);
  const organic = isOrganicNiche(niche);
  const architectural = isArchitecturalNiche(niche);

  if (draft.kind === "typo_carousel" || draft.kind === "hybrid_carousel") {
    const carousel = draft as CarouselPayload;
    const total = carousel.slides.length;

    return carousel.slides.map((slide, idx) => {
      const cleanImgUrl =
        slide.image_url && slide.image_url.startsWith("data:image/")
          ? slide.image_url
          : rawBgUrls[idx] ?? null;

      const isCover = idx === 0 || slide.layout === "cover";
      const isCta = slide.layout === "cta" || idx === total - 1;
      const isQuote = slide.layout === "quote";
      const isData = slide.layout === "data";
      const slideNum = String(idx + 1).padStart(2, "0");
      const totalStr = String(total).padStart(2, "0");
      const eyebrowClean = slide.eyebrow?.trim().toUpperCase() || "";
      const statBadge = slide.stat_badge?.trim() || "";

      const kickerText = eyebrowClean
        ? `${eyebrowClean} · ${slideNum}/${totalStr}`
        : isCover && !logoUrl && brandLabel
          ? brandLabel.toUpperCase()
          : `${slideNum} / ${totalStr}`;

      const vectors: EditableVectorShape[] = [];
      const blocks: EditableTextBlock[] = [];
      let bg = primary;
      let overlayOpacity = 0;
      let overlayStyle: OverlayStyle = "flat";
      let frameMode: ImageFrameMode = "full";
      const logoX = isCover ? 7 : 70;
      const logoY = 4.5;

      const addSwipe = (color: string) => {
        if (!isCta) {
          vectors.push({
            id: `vec_${idx}_swipe`,
            kind: "swipe_arrow",
            x: 62,
            y: 92,
            width: 30,
            height: 4,
            color,
            opacity: 82,
            label: "Arraste",
          });
        }
      };

      const maybeAddStatBadge = (yPos: number, onDark: boolean) => {
        if (!statBadge) return;
        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_stat`,
            text: statBadge,
            x: 7,
            y: yPos,
            width: Math.min(58, Math.max(28, statBadge.length * 2.1 + 10)),
            fontFamily: niche.tagFont,
            fontSize: 11,
            fontWeight: 700,
            align: "center",
            color: "#FFFFFF",
            backgroundColor: onDark ? accent : primary,
            borderRadius: 999,
            shadowIntensity: 18,
          }),
        );
      };

      // =====================================================================
      // 1. CAPA COM FOTO IA — muda radicalmente conforme o Blueprint da geração!
      // =====================================================================
      if (isCover && cleanImgUrl) {
        if (blueprint === "kinfolk_magazine") {
          // Revista Emoldurada em Papel Quente
          bg = lightSurface;
          frameMode = "framed_card";
          overlayOpacity = 0;

          vectors.push({
            id: `vec_${idx}_swiss`,
            kind: "swiss_lines",
            x: 7,
            y: 12,
            width: 86,
            height: 78,
            color: primary,
            opacity: 10,
          });
          addSwipe(accent);

          blocks.push(
            createDefaultTextBlock({
              id: `s${idx}_tag`,
              text: kickerText,
              x: logoUrl ? 48 : 7,
              y: 5.5,
              width: 44,
              fontFamily: niche.tagFont,
              fontSize: 10,
              fontWeight: 700,
              align: logoUrl ? "right" : "left",
              color: accent,
              letterSpacing: 1.2,
              shadowIntensity: 0,
            }),
            createDefaultTextBlock({
              id: `s${idx}_title`,
              text: slide.title,
              x: 7,
              y: 60,
              width: 86,
              fontFamily: niche.titleFont,
              fontSize: 27,
              fontWeight: 700,
              align: "left",
              lineHeight: 1.15,
              color: "#181331",
              highlightColor: accent,
              shadowIntensity: 0,
            }),
            createDefaultTextBlock({
              id: `s${idx}_body`,
              text: slide.body,
              x: 7,
              y: 78,
              width: 82,
              fontFamily: niche.bodyFont,
              fontSize: 14,
              fontWeight: 400,
              align: "left",
              lineHeight: 1.4,
              color: "#433E58",
              highlightColor: accent,
              shadowIntensity: 0,
            }),
          );
        } else if (blueprint === "contemporary_split") {
          // Capa Split 50/50: foto limpa no topo + bloco escuro editorial na base
          bg = primary;
          frameMode = "top_split";
          overlayOpacity = 0;

          vectors.push({
            id: `vec_${idx}_div`,
            kind: organic ? "wave_divider" : "accent_bar",
            x: organic ? 0 : 7,
            y: organic ? 44 : 53,
            width: organic ? 100 : 18,
            height: organic ? 7 : 1.0,
            color: organic ? primary : accent,
            opacity: 100,
          });
          addSwipe(accent);

          blocks.push(
            createDefaultTextBlock({
              id: `s${idx}_tag`,
              text: kickerText,
              x: logoUrl ? 50 : 7,
              y: 5.2,
              width: 42,
              fontFamily: niche.tagFont,
              fontSize: 10,
              fontWeight: 700,
              align: logoUrl ? "right" : "left",
              color: "#FFFFFF",
              backgroundColor: "rgba(15,11,34,0.48)",
              borderRadius: 999,
              letterSpacing: 1.1,
              shadowIntensity: 0,
            }),
            createDefaultTextBlock({
              id: `s${idx}_title`,
              text: slide.title,
              x: 7,
              y: 56,
              width: 86,
              fontFamily: niche.titleFont,
              fontSize: 27,
              fontWeight: niche.titleFont === "serif" ? 700 : 800,
              align: "left",
              lineHeight: 1.15,
              color: "#FFFFFF",
              highlightColor: accent,
              shadowIntensity: 0,
            }),
            createDefaultTextBlock({
              id: `s${idx}_body`,
              text: slide.body,
              x: 7,
              y: 76,
              width: 84,
              fontFamily: niche.bodyFont,
              fontSize: 14,
              fontWeight: 400,
              align: "left",
              lineHeight: 1.38,
              color: "#E8E5F2",
              highlightColor: accent,
              shadowIntensity: 0,
            }),
          );
        } else {
          // Capa Full-Bleed Cinematográfica / Pôster Bold / Executivo
          bg = primary;
          frameMode = "full";
          overlayStyle = "bottom_gradient";
          overlayOpacity = blueprint === "bold_asymmetric" ? 64 : 58;

          if (blueprint === "bold_asymmetric") {
            vectors.push({
              id: `vec_${idx}_rail`,
              kind: "split_panel",
              x: 0,
              y: 0,
              width: 3.2,
              height: 100,
              color: accent,
              opacity: 95,
            });
          } else {
            vectors.push({
              id: `vec_${idx}_brush`,
              kind: organic ? "brush_highlight" : "accent_bar",
              x: 7,
              y: 51,
              width: organic ? 24 : 16,
              height: organic ? 2.4 : 0.9,
              color: accent,
              opacity: 92,
            });
          }
          addSwipe("#FFFFFF");

          blocks.push(
            createDefaultTextBlock({
              id: `s${idx}_tag`,
              text: kickerText,
              x: logoUrl ? 48 : 7,
              y: 5.8,
              width: 44,
              fontFamily: niche.tagFont,
              fontSize: 10,
              fontWeight: 700,
              align: logoUrl ? "right" : "left",
              color: "#FFFFFF",
              letterSpacing: 1.2,
              shadowIntensity: 55,
            }),
            createDefaultTextBlock({
              id: `s${idx}_title`,
              text: slide.title,
              x: 7,
              y: 55,
              width: 86,
              fontFamily: blueprint === "bold_asymmetric" ? "display" : niche.titleFont,
              fontSize: 29,
              fontWeight: 800,
              align: blueprint === "cinematic_story" ? "center" : "left",
              lineHeight: 1.14,
              color: "#FFFFFF",
              highlightColor: accent,
              shadowIntensity: 65,
              shadowY: 2,
              shadowBlur: 14,
            }),
            createDefaultTextBlock({
              id: `s${idx}_body`,
              text: slide.body,
              x: 7,
              y: 77,
              width: 86,
              fontFamily: niche.bodyFont,
              fontSize: 14.5,
              fontWeight: 400,
              align: blueprint === "cinematic_story" ? "center" : "left",
              lineHeight: 1.38,
              color: "#F3F1FA",
              highlightColor: accent,
              shadowIntensity: 55,
            }),
          );
        }
      }
      // =====================================================================
      // 2. SLIDE INTERNO COM FOTO IA — varia entre Framed Card, Split 50/50 e Scrim!
      // =====================================================================
      else if (cleanImgUrl && !isCover) {
        if (blueprint === "kinfolk_magazine" && !isQuote) {
          bg = lightSurface;
          frameMode = "framed_card";
          overlayOpacity = 0;

          addSwipe(accent);
          blocks.push(
            createDefaultTextBlock({
              id: `s${idx}_tag`,
              text: kickerText,
              x: 7,
              y: 5.5,
              width: 56,
              fontFamily: niche.tagFont,
              fontSize: 10,
              fontWeight: 700,
              color: accent,
              letterSpacing: 1.2,
              shadowIntensity: 0,
            }),
            createDefaultTextBlock({
              id: `s${idx}_title`,
              text: slide.title,
              x: 7,
              y: 60,
              width: 86,
              fontFamily: niche.titleFont,
              fontSize: 24,
              fontWeight: 700,
              color: "#181331",
              highlightColor: accent,
              shadowIntensity: 0,
            }),
            createDefaultTextBlock({
              id: `s${idx}_body`,
              text: slide.body,
              x: 7,
              y: 76,
              width: 84,
              fontFamily: niche.bodyFont,
              fontSize: 14,
              fontWeight: 400,
              color: "#3E3A54",
              highlightColor: accent,
              shadowIntensity: 0,
            }),
          );
        } else if (isQuote || blueprint === "cinematic_story") {
          bg = primary;
          frameMode = "full";
          overlayStyle = "bottom_gradient";
          overlayOpacity = 62;

          vectors.push({
            id: `vec_${idx}_quote`,
            kind: "quote_mark",
            x: 44,
            y: 44,
            width: 12,
            height: 9,
            color: accent,
            opacity: 85,
          });
          addSwipe("#FFFFFF");

          blocks.push(
            createDefaultTextBlock({
              id: `s${idx}_tag`,
              text: kickerText,
              x: 7,
              y: 5.8,
              width: 56,
              fontFamily: niche.tagFont,
              fontSize: 10,
              fontWeight: 700,
              color: "#FFFFFF",
              letterSpacing: 1.2,
              shadowIntensity: 55,
            }),
            createDefaultTextBlock({
              id: `s${idx}_title`,
              text: slide.title,
              x: 9,
              y: 54,
              width: 82,
              fontFamily: isQuote ? niche.quoteFont : niche.titleFont,
              fontSize: 24,
              fontWeight: 700,
              align: "center",
              lineHeight: 1.2,
              color: "#FFFFFF",
              highlightColor: accent,
              shadowIntensity: 65,
            }),
            createDefaultTextBlock({
              id: `s${idx}_body`,
              text: slide.body,
              x: 11,
              y: 77,
              width: 78,
              fontFamily: niche.bodyFont,
              fontSize: 13.5,
              fontWeight: 400,
              align: "center",
              lineHeight: 1.4,
              color: "#ECE9F7",
              highlightColor: accent,
              shadowIntensity: 55,
            }),
          );
        } else {
          // Split 50/50 Editorial
          const useDarkBottom = blueprint === "bold_asymmetric" || idx % 2 === 0;
          bg = useDarkBottom ? primary : lightSurface;
          const fg = useDarkBottom || isDarkHex(bg) ? "#FFFFFF" : "#181331";
          const subFg = useDarkBottom || isDarkHex(bg) ? "#E6E3F2" : "#3E3A54";
          frameMode = "top_split";
          overlayOpacity = 0;

          vectors.push(
            {
              id: `vec_${idx}_divider`,
              kind: organic ? "wave_divider" : "accent_bar",
              x: organic ? 0 : 7,
              y: organic ? 44 : 53,
              width: organic ? 100 : 16,
              height: organic ? 7 : 0.9,
              color: organic ? bg : accent,
              opacity: 100,
            },
            {
              id: `vec_${idx}_num`,
              kind: "big_numeral",
              x: 72,
              y: 52,
              width: 24,
              height: 16,
              color: useDarkBottom ? "#FFFFFF" : primary,
              opacity: 8,
              label: slideNum,
            },
          );
          addSwipe(accent);

          blocks.push(
            createDefaultTextBlock({
              id: `s${idx}_tag`,
              text: kickerText,
              x: 7,
              y: 5.5,
              width: 50,
              fontFamily: niche.tagFont,
              fontSize: 10,
              fontWeight: 700,
              color: "#FFFFFF",
              letterSpacing: 1.2,
              backgroundColor: "rgba(15,11,34,0.48)",
              borderRadius: 999,
              shadowIntensity: 0,
            }),
            createDefaultTextBlock({
              id: `s${idx}_title`,
              text: slide.title,
              x: 7,
              y: 56,
              width: 86,
              fontFamily: niche.titleFont,
              fontSize: 24,
              fontWeight: niche.titleFont === "serif" ? 700 : 800,
              color: fg,
              highlightColor: accent,
              shadowIntensity: 0,
            }),
            createDefaultTextBlock({
              id: `s${idx}_body`,
              text: slide.body,
              x: 7,
              y: 74,
              width: 84,
              fontFamily: niche.bodyFont,
              fontSize: 14,
              fontWeight: 400,
              color: subFg,
              highlightColor: accent,
              shadowIntensity: 0,
            }),
          );
        }
      }
      // =====================================================================
      // 3. FECHAMENTO CTA
      // =====================================================================
      else if (isCta) {
        const lightCta = blueprint === "kinfolk_magazine";
        bg = lightCta ? lightSurface : primary;
        const fg = lightCta ? "#181331" : "#FFFFFF";
        const subFg = lightCta ? "#433E58" : "#E8E5F2";

        vectors.push(
          {
            id: `vec_${idx}_bottom`,
            kind: organic ? "wave_divider" : "diagonal_band",
            x: 0,
            y: 78,
            width: 100,
            height: 22,
            color: accent,
            opacity: lightCta ? 14 : 18,
          },
          {
            id: `vec_${idx}_badge`,
            kind: "geometric_badge",
            x: 72,
            y: 16,
            width: 24,
            height: 20,
            color: accent,
            opacity: 30,
          },
        );

        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_tag`,
            text: kickerText,
            x: 7,
            y: 6,
            width: 56,
            fontFamily: niche.tagFont,
            fontSize: 10,
            fontWeight: 700,
            color: accent,
            letterSpacing: 1.2,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_title`,
            text: slide.title,
            x: 7,
            y: 25,
            width: 82,
            fontFamily: niche.titleFont,
            fontSize: 28,
            fontWeight: niche.titleFont === "serif" ? 700 : 800,
            color: fg,
            highlightColor: accent,
            shadowIntensity: lightCta ? 0 : 20,
          }),
          createDefaultTextBlock({
            id: `s${idx}_body`,
            text: slide.body,
            x: 7,
            y: 50,
            width: 82,
            fontFamily: niche.bodyFont,
            fontSize: 15.5,
            fontWeight: 400,
            color: subFg,
            highlightColor: accent,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_cta_pill`,
            text: brandLabel ? `Fale com ${brandLabel} →` : "Salve e envie uma mensagem →",
            x: 7,
            y: 74,
            width: 70,
            fontFamily: niche.bodyFont,
            fontSize: 14,
            fontWeight: 700,
            align: "center",
            color: "#FFFFFF",
            backgroundColor: accent,
            borderRadius: 12,
            shadowIntensity: 24,
          }),
        );
      }
      // =====================================================================
      // 4. CITAÇÃO / MANIFESTO EDITORIAL
      // =====================================================================
      else if (isQuote) {
        const useDarkQuote =
          blueprint === "bold_asymmetric" || blueprint === "cinematic_story" || !organic;
        bg = useDarkQuote ? primary : lightSurface;
        const darkBg = isDarkHex(bg);
        const fg = darkBg ? "#FFFFFF" : "#181331";
        const subFg = darkBg ? "#E4E0F0" : "#443F5A";

        vectors.push(
          {
            id: `vec_${idx}_quote`,
            kind: "quote_mark",
            x: blueprint === "bold_asymmetric" ? 7 : 44,
            y: 18,
            width: 14,
            height: 11,
            color: accent,
            opacity: 42,
          },
          {
            id: `vec_${idx}_brush`,
            kind: "brush_highlight",
            x: blueprint === "bold_asymmetric" ? 7 : 34,
            y: 58,
            width: 32,
            height: 2.2,
            color: accent,
            opacity: 65,
          },
        );
        addSwipe(accent);

        const qAlign = blueprint === "bold_asymmetric" ? "left" : "center";

        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_tag`,
            text: kickerText,
            x: 7,
            y: 6,
            width: 56,
            fontFamily: niche.tagFont,
            fontSize: 10,
            fontWeight: 700,
            color: accent,
            letterSpacing: 1.2,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_title`,
            text: slide.title,
            x: qAlign === "center" ? 9 : 7,
            y: 30,
            width: qAlign === "center" ? 82 : 86,
            fontFamily: niche.quoteFont,
            fontSize: 25,
            fontWeight: 700,
            align: qAlign,
            lineHeight: 1.22,
            color: fg,
            highlightColor: accent,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_body`,
            text: slide.body,
            x: qAlign === "center" ? 11 : 7,
            y: 64,
            width: qAlign === "center" ? 78 : 84,
            fontFamily: niche.bodyFont,
            fontSize: 14.5,
            fontWeight: 400,
            align: qAlign,
            lineHeight: 1.44,
            color: subFg,
            highlightColor: accent,
            shadowIntensity: 0,
          }),
        );
      }
      // =====================================================================
      // 5. SLIDES DE DADOS OU PONTOS — alterna conforme Blueprint da geração!
      // =====================================================================
      else if (
        isData ||
        (blueprint === "contemporary_split" && idx % 2 === 1)
      ) {
        // Split Color Header (cabeçalho colorido + corpo em papel claro + stat_badge)
        bg = lightSurface;

        vectors.push(
          {
            id: `vec_${idx}_header_panel`,
            kind: "split_panel",
            x: 0,
            y: 0,
            width: 100,
            height: 44,
            color: primary,
            opacity: 100,
          },
          {
            id: `vec_${idx}_badge`,
            kind: "geometric_badge",
            x: 74,
            y: 27,
            width: 22,
            height: 18,
            color: accent,
            opacity: 45,
          },
        );
        addSwipe(accent);
        maybeAddStatBadge(48, false);

        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_tag`,
            text: kickerText,
            x: 7,
            y: 6,
            width: 56,
            fontFamily: niche.tagFont,
            fontSize: 10,
            fontWeight: 700,
            color: accent,
            letterSpacing: 1.2,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_title`,
            text: slide.title,
            x: 7,
            y: 17,
            width: 82,
            fontFamily: niche.titleFont,
            fontSize: 25,
            fontWeight: niche.titleFont === "serif" ? 700 : 800,
            color: "#FFFFFF",
            highlightColor: accent,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_body`,
            text: slide.body,
            x: 7,
            y: statBadge ? 58 : 53,
            width: 84,
            fontFamily: niche.bodyFont,
            fontSize: 15.5,
            fontWeight: 400,
            lineHeight: 1.48,
            color: "#27233B",
            highlightColor: accent,
            shadowIntensity: 0,
          }),
        );
      } else {
        // Big Numeral / Card Executivo / Pôster Bold / Revista Suíça
        const isDarkSlide =
          isCover ||
          blueprint === "bold_asymmetric" ||
          blueprint === "cinematic_story" ||
          (blueprint === "executive_authority" && idx % 2 === 0);

        bg = isDarkSlide ? primary : lightSurface;
        const darkBg = isDarkHex(bg);
        const fg = darkBg ? "#FFFFFF" : "#181331";
        const subFg = darkBg ? "#E5E2F2" : "#3B3752";
        const useExecutiveCard = blueprint === "executive_authority" && !isCover;

        vectors.push(
          {
            id: `vec_${idx}_num`,
            kind: "big_numeral",
            x: blueprint === "bold_asymmetric" ? 6 : 56,
            y: blueprint === "bold_asymmetric" ? 68 : 14,
            width: 40,
            height: 26,
            color: darkBg ? "#FFFFFF" : primary,
            opacity: darkBg ? 10 : 9,
            label: slideNum,
          },
          {
            id: `vec_${idx}_signature`,
            kind:
              blueprint === "kinfolk_magazine" || architectural
                ? "swiss_lines"
                : blueprint === "cinematic_story"
                  ? "glow_orb"
                  : organic
                    ? "wave_divider"
                    : "split_panel",
            x: blueprint === "kinfolk_magazine" || architectural ? 7 : blueprint === "cinematic_story" ? 52 : 0,
            y: blueprint === "kinfolk_magazine" || architectural ? 16 : blueprint === "cinematic_story" ? -10 : organic ? 84 : 0,
            width: blueprint === "kinfolk_magazine" || architectural ? 86 : blueprint === "cinematic_story" ? 60 : organic ? 100 : 3.0,
            height: blueprint === "kinfolk_magazine" || architectural ? 68 : blueprint === "cinematic_story" ? 50 : organic ? 16 : 100,
            color:
              blueprint === "kinfolk_magazine" || architectural
                ? darkBg
                  ? "#FFFFFF"
                  : primary
                : accent,
            opacity:
              blueprint === "kinfolk_magazine" || architectural
                ? 12
                : blueprint === "cinematic_story"
                  ? 24
                  : organic
                    ? 16
                    : 92,
          },
          {
            id: `vec_${idx}_bar`,
            kind: blueprint === "bold_asymmetric" ? "brush_highlight" : "accent_bar",
            x: 7,
            y: 22,
            width: blueprint === "bold_asymmetric" ? 22 : 14,
            height: blueprint === "bold_asymmetric" ? 2.0 : 0.9,
            color: accent,
            opacity: 96,
          },
        );
        addSwipe(accent);
        maybeAddStatBadge(80, darkBg);

        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_tag`,
            text: kickerText,
            x: isCover && logoUrl ? 48 : 7,
            y: 6,
            width: isCover && logoUrl ? 44 : 56,
            fontFamily: niche.tagFont,
            fontSize: 10,
            fontWeight: 700,
            align: isCover && logoUrl ? "right" : "left",
            color: accent,
            letterSpacing: 1.2,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_title`,
            text: slide.title,
            x: 7,
            y: 27,
            width: 86,
            fontFamily: blueprint === "bold_asymmetric" ? "display" : niche.titleFont,
            fontSize: isCover ? 29 : 25,
            fontWeight: niche.titleFont === "serif" && blueprint !== "bold_asymmetric" ? 700 : 800,
            lineHeight: 1.16,
            color: fg,
            highlightColor: accent,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_body`,
            text: slide.body,
            x: 7,
            y: 53,
            width: 86,
            fontFamily: niche.bodyFont,
            fontSize: 15,
            fontWeight: 400,
            lineHeight: 1.46,
            color: subFg,
            highlightColor: accent,
            backgroundColor: useExecutiveCard
              ? darkBg
                ? "rgba(255,255,255,0.08)"
                : "#FFFFFF"
              : "",
            borderWidth: useExecutiveCard ? 1 : 0,
            borderColor: useExecutiveCard
              ? darkBg
                ? "rgba(255,255,255,0.2)"
                : `${primary}22`
              : "#FFFFFF",
            borderRadius: 12,
            shadowIntensity: 0,
          }),
        );
      }

      return {
        id: `slide_${idx + 1}`,
        backgroundColor: bg,
        overlayOpacity,
        overlayStyle,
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
              frameMode,
            }
          : null,
        logo: logoUrl
          ? {
              url: logoUrl,
              x: logoX,
              y: logoY,
              width: 22,
              opacity: 96,
            }
          : null,
        vectors,
        blocks,
      };
    });
  }

  if (draft.kind === "single_creative") {
    const sc = draft as SingleCreativePayload;
    const cleanImgUrl = rawBgUrls[0] ?? null;
    const framedSingle = blueprint === "kinfolk_magazine" && Boolean(cleanImgUrl);

    return [
      {
        id: "slide_1",
        backgroundColor: framedSingle ? lightSurface : primary,
        overlayOpacity: cleanImgUrl && !framedSingle ? 56 : 0,
        overlayStyle: cleanImgUrl && !framedSingle ? "bottom_gradient" : "flat",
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
              frameMode: framedSingle ? "framed_card" : "full",
            }
          : null,
        logo: logoUrl
          ? {
              url: logoUrl,
              x: 7,
              y: 4.5,
              width: 22,
              opacity: 96,
            }
          : null,
        vectors: [
          {
            id: "vec_sc_bar",
            kind: organic ? "brush_highlight" : "accent_bar",
            x: 7,
            y: framedSingle ? 58 : cleanImgUrl ? 44 : 21,
            width: 18,
            height: organic ? 2.2 : 0.9,
            color: accent,
            opacity: 95,
          },
        ],
        blocks: [
          createDefaultTextBlock({
            id: "sc_head",
            text: sc.headline,
            x: 7,
            y: framedSingle ? 61 : cleanImgUrl ? 48 : 26,
            width: 86,
            fontFamily: niche.titleFont,
            fontSize: framedSingle ? 26 : 30,
            fontWeight: niche.titleFont === "serif" ? 700 : 800,
            lineHeight: 1.15,
            color: framedSingle ? "#181331" : "#FFFFFF",
            highlightColor: accent,
            shadowIntensity: framedSingle ? 0 : 60,
            shadowY: 2,
            shadowBlur: 12,
          }),
          createDefaultTextBlock({
            id: "sc_sub",
            text: sc.subheadline,
            x: 7,
            y: framedSingle ? 75 : cleanImgUrl ? 68 : 52,
            width: 84,
            fontFamily: niche.bodyFont,
            fontSize: framedSingle ? 14 : 16,
            fontWeight: 500,
            lineHeight: 1.38,
            color: framedSingle ? "#433E58" : "#F6F5FB",
            highlightColor: accent,
            shadowIntensity: framedSingle ? 0 : 48,
          }),
          createDefaultTextBlock({
            id: "sc_cta",
            text: sc.cta,
            x: 7,
            y: framedSingle ? 87 : 82,
            width: 60,
            fontFamily: niche.bodyFont,
            fontSize: 13.5,
            fontWeight: 700,
            align: "center",
            color: "#FFFFFF",
            backgroundColor: accent,
            borderRadius: 12,
            shadowIntensity: 24,
          }),
        ],
      },
    ];
  }

  return [];
}
