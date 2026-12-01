import type {
  CarouselPayload,
  ContentPayload,
  SingleCreativePayload,
  VisualThemeId,
} from "@/types/domain";
import {
  createDefaultTextBlock,
  type EditableSlide,
  type EditableVectorShape,
} from "@/components/studio/carousel-editor/types";

/**
 * Agente Especializado em Design Editorial & Vetores (custo US$ 0,00).
 *
 * Cruza a paleta cromática da marca, o estilo visual (`visualTheme`) e o papel
 * narrativo de cada slide (cover, point, data, quote, cta) aplicando Gestalt,
 * regra 60-30-10 e hierarquia tipográfica para compor camadas vetoriais SVG +
 * gradientes + sombras equilibradas — eliminando slides "lisos sem design".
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

function buildVectorComposition(input: {
  slideIndex: number;
  totalSlides: number;
  layout: string;
  hasImage: boolean;
  primary: string;
  accent: string;
  isDarkBg: boolean;
  theme: VisualThemeId;
}): EditableVectorShape[] {
  const { slideIndex, layout, hasImage, primary, accent, isDarkBg, theme } = input;
  const shapes: EditableVectorShape[] = [];
  const subtleColor = isDarkBg ? "#FFFFFF" : primary;

  if (hasImage) {
    // Sobre imagem IA: moldura editorial discreta + barra de sinal para ancora visual
    shapes.push({
      id: `vec_${slideIndex}_bar`,
      kind: "accent_bar",
      x: 8,
      y: 44,
      width: 14,
      height: 1.2,
      color: accent,
      opacity: 95,
    });
    if (slideIndex === 0) {
      shapes.push({
        id: `vec_${slideIndex}_frame`,
        kind: "editorial_frame",
        x: 4,
        y: 4,
        width: 92,
        height: 92,
        color: "#FFFFFF",
        opacity: 22,
      });
    }
    return shapes;
  }

  // Slides SEM imagem IA: composição editorial rica com vetores geométricos da identidade
  if (slideIndex === 0 || layout === "cover") {
    shapes.push(
      {
        id: `vec_${slideIndex}_orb`,
        kind: "glow_orb",
        x: 52,
        y: -12,
        width: 68,
        height: 55,
        color: accent,
        opacity: 26,
      },
      {
        id: `vec_${slideIndex}_grid`,
        kind: "dot_grid",
        x: 68,
        y: 66,
        width: 26,
        height: 24,
        color: subtleColor,
        opacity: 22,
      },
      {
        id: `vec_${slideIndex}_bar`,
        kind: "accent_bar",
        x: 8,
        y: 22,
        width: 18,
        height: 1.4,
        color: accent,
        opacity: 100,
      },
    );
    return shapes;
  }

  if (layout === "cta") {
    shapes.push(
      {
        id: `vec_${slideIndex}_band`,
        kind: "diagonal_band",
        x: 0,
        y: 72,
        width: 100,
        height: 28,
        color: accent,
        opacity: 18,
      },
      {
        id: `vec_${slideIndex}_arc`,
        kind: "corner_arc",
        x: 64,
        y: -8,
        width: 44,
        height: 36,
        color: accent,
        opacity: 28,
      },
      {
        id: `vec_${slideIndex}_bar`,
        kind: "accent_bar",
        x: 8,
        y: 22,
        width: 16,
        height: 1.4,
        color: accent,
        opacity: 100,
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
        y: 13,
        width: 16,
        height: 12,
        color: accent,
        opacity: 35,
      },
      {
        id: `vec_${slideIndex}_frame`,
        kind: "editorial_frame",
        x: 5,
        y: 5,
        width: 90,
        height: 90,
        color: subtleColor,
        opacity: 14,
      },
    );
    return shapes;
  }

  // Slides intermediários (point / data): varia composição conforme tema e paridade
  if (theme === "magazine_split" || slideIndex % 2 === 1) {
    shapes.push(
      {
        id: `vec_${slideIndex}_side`,
        kind: "accent_bar",
        x: 0,
        y: 0,
        width: 3.5,
        height: 100,
        color: accent,
        opacity: 92,
      },
      {
        id: `vec_${slideIndex}_grid`,
        kind: "dot_grid",
        x: 72,
        y: 8,
        width: 22,
        height: 18,
        color: subtleColor,
        opacity: 16,
      },
      {
        id: `vec_${slideIndex}_arc`,
        kind: "corner_arc",
        x: 68,
        y: 74,
        width: 40,
        height: 32,
        color: accent,
        opacity: 16,
      },
    );
  } else {
    shapes.push(
      {
        id: `vec_${slideIndex}_frame`,
        kind: "editorial_frame",
        x: 5,
        y: 5,
        width: 90,
        height: 90,
        color: subtleColor,
        opacity: 14,
      },
      {
        id: `vec_${slideIndex}_bar`,
        kind: "accent_bar",
        x: 8,
        y: 23,
        width: 14,
        height: 1.2,
        color: accent,
        opacity: 100,
      },
      {
        id: `vec_${slideIndex}_orb`,
        kind: "glow_orb",
        x: 62,
        y: 65,
        width: 48,
        height: 40,
        color: accent,
        opacity: 15,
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
}): EditableSlide[] {
  const { draft, rawBgUrls } = input;
  const saved = (draft as unknown as { _editorSlides?: EditableSlide[] })._editorSlides;
  const freshLogoUrl = input.brandLogoUrl?.trim() || null;
  if (Array.isArray(saved) && saved.length > 0) {
    return saved.map((s, idx) => ({
      ...s,
      vectors: Array.isArray(s.vectors) ? s.vectors : [],
      // Renova URLs assinadas temporárias do Storage para nunca expirarem após salvar
      image: s.image
        ? { ...s.image, url: rawBgUrls[idx] || s.image.url }
        : null,
      logo: s.logo
        ? { ...s.logo, url: freshLogoUrl || s.logo.url }
        : null,
    }));
  }

  const primary = input.brandPrimary || "#181331";
  const accent = input.brandAccent || "#FD3E01";
  const theme: VisualThemeId = input.visualTheme ?? "editorial_classic";
  const brandLabel = (input.brandName || "").trim();
  const logoUrl = input.brandLogoUrl?.trim() || null;

  if (draft.kind === "typo_carousel" || draft.kind === "hybrid_carousel") {
    const carousel = draft as CarouselPayload;
    const total = carousel.slides.length;
    return carousel.slides.map((slide, idx) => {
      const cleanImgUrl =
        slide.image_url && slide.image_url.startsWith("data:image/")
          ? slide.image_url
          : rawBgUrls[idx] ?? null;

      const isDarkSlide =
        Boolean(cleanImgUrl) ||
        idx === 0 ||
        slide.layout === "cta" ||
        theme === "dark_impact" ||
        (idx % 3 === 2 && theme === "editorial_classic");

      const bg = isDarkSlide ? primary : "#F8F8FA";
      const fg = isDarkSlide || isDarkHex(bg) ? "#FFFFFF" : "#181331";
      const subFg = isDarkSlide || isDarkHex(bg) ? "#E5E2F2" : "#3B3752";
      const slideNum = String(idx + 1).padStart(2, "0");

      const vectors = buildVectorComposition({
        slideIndex: idx,
        totalSlides: total,
        layout: slide.layout,
        hasImage: Boolean(cleanImgUrl),
        primary,
        accent,
        isDarkBg: isDarkSlide,
        theme,
      });

      const blocks = [
        createDefaultTextBlock({
          id: `s${idx}_tag`,
          text:
            idx === 0
              ? logoUrl
                ? "01"
                : brandLabel
                  ? brandLabel.toUpperCase()
                  : "DESTAQUE"
              : `${slideNum} / ${String(total).padStart(2, "0")}`,
          x: 8,
          y: cleanImgUrl ? 37 : 12,
          width: 60,
          fontFamily: "mono",
          fontSize: 13,
          fontWeight: 700,
          color: cleanImgUrl ? "#FFFFFF" : accent,
          letterSpacing: 1.5,
          shadowIntensity: cleanImgUrl ? 55 : 0,
        }),
        createDefaultTextBlock({
          id: `s${idx}_title`,
          text: slide.title,
          x: 8,
          y: cleanImgUrl ? 48 : 27,
          width: 84,
          fontSize: idx === 0 ? 33 : 27,
          fontWeight: 800,
          lineHeight: 1.18,
          color: cleanImgUrl ? "#FFFFFF" : fg,
          highlightColor: accent,
          shadowIntensity: cleanImgUrl ? 70 : isDarkSlide ? 30 : 0,
          shadowY: 3,
          shadowBlur: cleanImgUrl ? 14 : 6,
        }),
        createDefaultTextBlock({
          id: `s${idx}_body`,
          text: slide.body,
          x: 8,
          y: cleanImgUrl ? 70 : 54,
          width: 84,
          fontSize: 18,
          fontWeight: 400,
          lineHeight: 1.42,
          color: cleanImgUrl ? "#F6F5FB" : subFg,
          highlightColor: accent,
          shadowIntensity: cleanImgUrl ? 55 : 0,
        }),
      ];

      if (brandLabel && idx > 0 && !logoUrl) {
        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_brand`,
            text: brandLabel,
            x: 8,
            y: 89,
            width: 50,
            fontFamily: "mono",
            fontSize: 11,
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
              x: idx === 0 ? 8 : 68,
              y: idx === 0 ? 6 : 86,
              width: idx === 0 ? 26 : 22,
              opacity: 95,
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
    const vectors = buildVectorComposition({
      slideIndex: 0,
      totalSlides: 1,
      layout: "cover",
      hasImage: Boolean(cleanImgUrl),
      primary,
      accent,
      isDarkBg: true,
      theme,
    });

    return [
      {
        id: "slide_1",
        backgroundColor: primary,
        overlayOpacity: cleanImgUrl ? 44 : 0,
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
              y: 6,
              width: 26,
              opacity: 95,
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
            fontSize: 34,
            fontWeight: 800,
            lineHeight: 1.15,
            color: "#FFFFFF",
            highlightColor: accent,
            shadowIntensity: 65,
            shadowY: 3,
            shadowBlur: 12,
          }),
          createDefaultTextBlock({
            id: "sc_sub",
            text: sc.subheadline,
            x: 8,
            y: 51,
            width: 84,
            fontSize: 19,
            fontWeight: 500,
            lineHeight: 1.38,
            color: "#F6F5FB",
            highlightColor: accent,
            shadowIntensity: 50,
          }),
          createDefaultTextBlock({
            id: "sc_cta",
            text: sc.cta,
            x: 8,
            y: 76,
            width: 58,
            fontSize: 16,
            fontWeight: 700,
            align: "center",
            color: "#FFFFFF",
            backgroundColor: accent,
            borderRadius: 10,
            shadowIntensity: 30,
          }),
        ],
      },
    ];
  }

  return [];
}
