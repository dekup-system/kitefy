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
} from "@/components/studio/carousel-editor/types";
import {
  resolveEditorialPalette,
  resolveNicheArtDirection,
  type NicheArtDirection,
} from "./niche-design-intelligence";

/**
 * Agente Especializado em Design Editorial e Direção de Arte por Nicho (custo US$ 0,00).
 *
 * Cruza o perfil do nicho/produto/público da marca com paleta, tipografia editorial
 * e motivos vetoriais, mantendo a logomarca enquadrada com segurança.
 */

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

function buildNicheVectorComposition(input: {
  slideIndex: number;
  layout: string;
  hasImage: boolean;
  primary: string;
  accent: string;
  isDarkBg: boolean;
  barY: number;
  align: "left" | "center";
  niche: NicheArtDirection;
}): EditableVectorShape[] {
  const { slideIndex, layout, hasImage, primary, accent, isDarkBg, barY, align, niche } = input;
  const shapes: EditableVectorShape[] = [];
  const subtleColor = isDarkBg ? "#FFFFFF" : primary;
  const barX = align === "center" ? 42 : 8;

  if (hasImage) {
    // Sobre imagem IA: barra de sinal alinhada ao solver + moldura editorial limpa na capa
    shapes.push({
      id: `vec_${slideIndex}_bar`,
      kind: "accent_bar",
      x: barX,
      y: barY,
      width: 16,
      height: 0.9,
      color: accent,
      opacity: 95,
    });
    if (slideIndex === 0) {
      shapes.push({
        id: `vec_${slideIndex}_frame`,
        kind: "editorial_frame",
        x: 3.5,
        y: 3.5,
        width: 93,
        height: 93,
        color: "#FFFFFF",
        opacity: 18,
      });
    }
    return shapes;
  }

  // Slides editoriais sem foto IA: direção de arte guiada pelo nicho (sem sobrepor texto)
  shapes.push({
    id: `vec_${slideIndex}_bar`,
    kind: "accent_bar",
    x: barX,
    y: barY,
    width: align === "center" ? 16 : 15,
    height: 1.0,
    color: accent,
    opacity: 96,
  });

  if (slideIndex === 0 || layout === "cover") {
    shapes.push({
      id: `vec_${slideIndex}_primary`,
      kind: niche.primaryVector === "accent_bar" ? "corner_arc" : niche.primaryVector,
      x: niche.primaryVector === "editorial_frame" ? 3.5 : 58,
      y: niche.primaryVector === "editorial_frame" ? 3.5 : -6,
      width: niche.primaryVector === "editorial_frame" ? 93 : 48,
      height: niche.primaryVector === "editorial_frame" ? 93 : 38,
      color: niche.primaryVector === "editorial_frame" ? subtleColor : accent,
      opacity: niche.primaryVector === "editorial_frame" ? 16 : 22,
    });
    shapes.push({
      id: `vec_${slideIndex}_secondary`,
      kind: niche.secondaryVector === "editorial_frame" ? "dot_grid" : niche.secondaryVector,
      x: 70,
      y: 74,
      width: 24,
      height: 20,
      color: subtleColor,
      opacity: 14,
    });
    return shapes;
  }

  if (layout === "cta") {
    shapes.push(
      {
        id: `vec_${slideIndex}_band`,
        kind: "diagonal_band",
        x: 0,
        y: 80,
        width: 100,
        height: 20,
        color: accent,
        opacity: 16,
      },
      {
        id: `vec_${slideIndex}_frame`,
        kind: "editorial_frame",
        x: 3.5,
        y: 3.5,
        width: 93,
        height: 93,
        color: subtleColor,
        opacity: 15,
      },
    );
    return shapes;
  }

  if (layout === "quote") {
    shapes.push(
      {
        id: `vec_${slideIndex}_quote`,
        kind: "quote_mark",
        x: 7,
        y: Math.max(15, barY - 7),
        width: 12,
        height: 8,
        color: accent,
        opacity: 28,
      },
      {
        id: `vec_${slideIndex}_frame`,
        kind: "editorial_frame",
        x: 4,
        y: 4,
        width: 92,
        height: 92,
        color: subtleColor,
        opacity: 12,
      },
    );
    return shapes;
  }

  // Alterna composição editorial em slides internos conforme o nicho
  if (slideIndex % 2 === 1) {
    shapes.push(
      {
        id: `vec_${slideIndex}_rail`,
        kind: "accent_bar",
        x: 0,
        y: 0,
        width: 2.2,
        height: 100,
        color: accent,
        opacity: 85,
      },
      {
        id: `vec_${slideIndex}_decor`,
        kind: niche.secondaryVector === "editorial_frame" ? "corner_arc" : niche.secondaryVector,
        x: 72,
        y: 76,
        width: 30,
        height: 24,
        color: accent,
        opacity: 14,
      },
    );
  } else {
    shapes.push(
      {
        id: `vec_${slideIndex}_frame`,
        kind: "editorial_frame",
        x: 4,
        y: 4,
        width: 92,
        height: 92,
        color: subtleColor,
        opacity: 12,
      },
      {
        id: `vec_${slideIndex}_orb`,
        kind: "glow_orb",
        x: 62,
        y: 68,
        width: 44,
        height: 36,
        color: accent,
        opacity: 14,
      },
    );
  }

  return shapes;
}

export function composeEditorialSlidesWithDesignAgent(input: {
  draft: ContentPayload;
  rawBgUrls: (string | null)[];
  brandName?: string;
  brandLogoUrl?: string | null;
  brandPrimary?: string;
  brandAccent?: string;
  visualTheme?: VisualThemeId;
  /** Contexto adicional de nicho/público/serviço para direção de arte sob medida. */
  brandNicheContext?: string;
}): EditableSlide[] {
  const { draft, rawBgUrls } = input;
  const saved = (draft as unknown as { _editorSlides?: EditableSlide[] })._editorSlides;
  const freshLogoUrl = input.brandLogoUrl?.trim() || null;
  if (Array.isArray(saved) && saved.length > 0) {
    return saved.map((s, idx) => ({
      ...s,
      vectors: Array.isArray(s.vectors) ? s.vectors : [],
      image: s.image
        ? { ...s.image, url: rawBgUrls[idx] || s.image.url }
        : null,
      logo: s.logo
        ? {
            ...s.logo,
            url: freshLogoUrl || s.logo.url,
            // Garante que logos antigas salvas também fiquem dentro dos limites seguros
            x: Math.max(2, Math.min(96 - s.logo.width, s.logo.x)),
            y: Math.max(2, Math.min(87, s.logo.y)),
          }
        : null,
    }));
  }

  const brandLabel = (input.brandName || "").trim();
  const logoUrl = input.brandLogoUrl?.trim() || null;
  const theme: VisualThemeId = input.visualTheme ?? "editorial_classic";

  // Agrega texto da marca + nicho + conteúdo gerado para detectar o perfil de direção de arte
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

      const isDarkSlide =
        Boolean(cleanImgUrl) ||
        isCover ||
        isCta ||
        theme === "dark_impact" ||
        (idx % 3 === 2 && theme === "editorial_classic");

      const bg = isDarkSlide ? primary : lightSurface;
      const fg = isDarkSlide || isDarkHex(bg) ? "#FFFFFF" : "#181331";
      const subFg = isDarkSlide || isDarkHex(bg) ? "#E8E5F2" : "#3E3A54";
      const slideNum = String(idx + 1).padStart(2, "0");

      const isData = slide.layout === "data";
      const isElevatedPoint = !isCover && !isCta && !isQuote && !isData && !cleanImgUrl && idx % 2 === 0;

      const align: "left" | "center" =
        (isCover && niche.coverAlign === "center") || (isQuote && !cleanImgUrl)
          ? "center"
          : "left";

      // Composições estruturais distintas por papel narrativo do slide (cover, data, quote, point, cta)
      const barY = cleanImgUrl ? 42 : isQuote ? 24 : isData ? 18 : 21;
      const titleY = cleanImgUrl ? 46 : isQuote ? 31 : isData ? 23 : 26;
      const bodyY = cleanImgUrl ? 69 : isQuote ? 60 : isData ? 56 : isCta ? 51 : 54;
      const titleFontSize = isCover ? 29 : isQuote ? 25 : isData ? 25 : 24;
      const bodyFontSize = isQuote ? 14.5 : 15.5;

      const vectors = buildNicheVectorComposition({
        slideIndex: idx,
        layout: slide.layout,
        hasImage: Boolean(cleanImgUrl),
        primary,
        accent,
        isDarkBg: isDarkSlide,
        barY,
        align,
        niche,
      });

      const titleFont = isQuote ? niche.quoteFont : niche.titleFont;

      // Posicionamento seguro de Logo e Tag no topo (lados opostos)
      const logoOnLeft = isCover;
      const tagX = logoUrl && logoOnLeft ? 64 : 8;
      const tagAlign: "left" | "right" = logoUrl && logoOnLeft ? "right" : "left";

      const titleBoxBg =
        isData && !cleanImgUrl
          ? isDarkSlide
            ? "rgba(255,255,255,0.10)"
            : "#FFFFFF"
          : "";
      const bodyBoxBg =
        isElevatedPoint
          ? isDarkSlide
            ? "rgba(255,255,255,0.08)"
            : "#FFFFFF"
          : "";

      const blocks: EditableTextBlock[] = [
        createDefaultTextBlock({
          id: `s${idx}_tag`,
          text: isCover
            ? logoUrl
              ? `01 / ${String(total).padStart(2, "0")}`
              : brandLabel
                ? brandLabel.toUpperCase()
                : "DESTAQUE"
            : `${slideNum} / ${String(total).padStart(2, "0")}`,
          x: tagX,
          y: 6.5,
          width: 28,
          fontFamily: niche.tagFont,
          fontSize: 10.5,
          fontWeight: 700,
          align: tagAlign,
          color: cleanImgUrl ? "#FFFFFF" : accent,
          letterSpacing: 1.2,
          shadowIntensity: cleanImgUrl ? 50 : 0,
        }),
        createDefaultTextBlock({
          id: `s${idx}_title`,
          text: slide.title,
          x: 8,
          y: titleY,
          width: 84,
          fontFamily: titleFont,
          fontSize: titleFontSize,
          fontWeight: titleFont === "serif" ? 700 : 800,
          align,
          lineHeight: 1.18,
          color: cleanImgUrl ? "#FFFFFF" : fg,
          highlightColor: accent,
          backgroundColor: titleBoxBg,
          borderWidth: titleBoxBg ? 1 : 0,
          borderColor: isDarkSlide ? "rgba(255,255,255,0.22)" : `${accent}55`,
          borderRadius: titleBoxBg ? 12 : 8,
          shadowIntensity: cleanImgUrl ? 68 : isDarkSlide ? 24 : 0,
          shadowY: 2,
          shadowBlur: cleanImgUrl ? 12 : 5,
        }),
        createDefaultTextBlock({
          id: `s${idx}_body`,
          text: slide.body,
          x: 8,
          y: bodyY,
          width: 84,
          fontFamily: niche.bodyFont,
          fontSize: bodyFontSize,
          fontWeight: 400,
          align,
          lineHeight: 1.42,
          color: cleanImgUrl ? "#F6F5FB" : subFg,
          highlightColor: accent,
          backgroundColor: bodyBoxBg,
          borderWidth: bodyBoxBg ? 1 : 0,
          borderColor: isDarkSlide ? "rgba(255,255,255,0.18)" : `${primary}22`,
          borderRadius: bodyBoxBg ? 12 : 8,
          shadowIntensity: cleanImgUrl ? 50 : 0,
        }),
      ];

      // Slide final (CTA): botão visual de chamada para ação (editável em camada)
      if (isCta && !cleanImgUrl) {
        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_cta_pill`,
            text: brandLabel ? `Fale com ${brandLabel} →` : "Salve e envie uma mensagem →",
            x: 8,
            y: 78,
            width: 68,
            fontFamily: niche.bodyFont,
            fontSize: 13.5,
            fontWeight: 700,
            align: "center",
            color: "#FFFFFF",
            backgroundColor: accent,
            borderRadius: 10,
            shadowIntensity: 25,
          }),
        );
      }

      if (brandLabel && idx > 0 && !logoUrl) {
        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_brand`,
            text: brandLabel,
            x: 8,
            y: 91.5,
            width: 60,
            fontFamily: niche.tagFont,
            fontSize: 9.5,
            fontWeight: 600,
            color: cleanImgUrl || isDarkSlide ? "#C8C4DA" : "#6E6A85",
            opacity: 80,
            shadowIntensity: 0,
          }),
        );
      }

      return {
        id: `slide_${idx + 1}`,
        backgroundColor: bg,
        overlayOpacity: cleanImgUrl ? 48 : 0,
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
        logo: logoUrl
          ? {
              url: logoUrl,
              // Sempre no topo com margem segura (x: 8 na capa, x: 70 nos internos; y: 4.5)
              // Nunca vaza pela borda inferior nem colide com o corpo do texto!
              x: logoOnLeft ? 8 : 70,
              y: 4.5,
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

    const vectors = buildNicheVectorComposition({
      slideIndex: 0,
      layout: "cover",
      hasImage: Boolean(cleanImgUrl),
      primary,
      accent,
      isDarkBg: true,
      barY: 20,
      align: niche.coverAlign,
      niche,
    });

    return [
      {
        id: "slide_1",
        backgroundColor: primary,
        overlayOpacity: cleanImgUrl ? 46 : 0,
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
        logo: logoUrl
          ? {
              url: logoUrl,
              x: 8,
              y: 4.5,
              width: 22,
              opacity: 96,
            }
          : null,
        vectors,
        blocks: [
          createDefaultTextBlock({
            id: "sc_head",
            text: sc.headline,
            x: 8,
            y: 25,
            width: 84,
            fontFamily: niche.titleFont,
            fontSize: 30,
            fontWeight: niche.titleFont === "serif" ? 700 : 800,
            align: niche.coverAlign,
            lineHeight: 1.15,
            color: "#FFFFFF",
            highlightColor: accent,
            shadowIntensity: 65,
            shadowY: 2,
            shadowBlur: 10,
          }),
          createDefaultTextBlock({
            id: "sc_sub",
            text: sc.subheadline,
            x: 8,
            y: 52,
            width: 84,
            fontFamily: niche.bodyFont,
            fontSize: 16.5,
            fontWeight: 500,
            align: niche.coverAlign,
            lineHeight: 1.38,
            color: "#F6F5FB",
            highlightColor: accent,
            shadowIntensity: 48,
          }),
          createDefaultTextBlock({
            id: "sc_cta",
            text: sc.cta,
            x: niche.coverAlign === "center" ? 21 : 8,
            y: 76,
            width: 58,
            fontFamily: niche.bodyFont,
            fontSize: 14,
            fontWeight: 700,
            align: "center",
            color: "#FFFFFF",
            backgroundColor: accent,
            borderRadius: 10,
            shadowIntensity: 28,
          }),
        ],
      },
    ];
  }

  return [];
}
