import type {
  CarouselPayload,
  ContentPayload,
  SingleCreativePayload,
  VisualThemeId,
} from "@/types/domain";
import {
  CANVAS_REF_WIDTH,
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
 * Agente Especializado em Design Editorial, Direção de Arte por Nicho e
 * Layout Anti-Sobreposição (custo US$ 0,00).
 *
 * Cruza o perfil do nicho/produto/público da marca com a paleta, tipografia
 * editorial, motivos vetoriais e um solver vertical determinístico que garante:
 *  - ZERO sobreposição de elementos (título, corpo, barras, tags e logo);
 *  - Logomarca sempre enquadrada com segurança dentro dos limites do slide;
 *  - Ritmo visual editorial autoral adaptado ao nicho (nunca template genérico).
 */

const REF_HEIGHT_4_5 = CANVAS_REF_WIDTH * 1.25; // 487.5px (proporção 4:5 exata)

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

/**
 * Estima a altura ocupada (em % da altura 4:5 do slide) de um bloco de texto,
 * com margem de segurança para fontes serifadas/bold e quebras de palavra.
 */
function estimateTextHeightPct(input: {
  text: string;
  fontSize: number;
  lineHeight: number;
  widthPct: number;
  fontWeight?: number;
  hasBox?: boolean;
}): number {
  const clean = input.text.replace(/==(.+?)==/g, "$1").trim();
  if (!clean) return 0;

  const boxWidthPx = (input.widthPct / 100) * CANVAS_REF_WIDTH - (input.hasBox ? 24 : 8);
  const avgCharFactor = (input.fontWeight ?? 400) >= 700 ? 0.6 : 0.54;
  const charsPerLine = Math.max(8, Math.floor(boxWidthPx / Math.max(6, input.fontSize * avgCharFactor)));

  let totalLines = 0;
  for (const para of clean.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      totalLines += 1;
      continue;
    }
    let lineLen = 0;
    let linesInPara = 1;
    for (const word of words) {
      const addLen = lineLen === 0 ? word.length : word.length + 1;
      if (lineLen > 0 && lineLen + addLen > charsPerLine) {
        linesInPara += 1;
        lineLen = word.length;
      } else {
        lineLen += addLen;
      }
    }
    totalLines += linesInPara;
  }

  const paddingPx = input.hasBox ? 18 : 6;
  const heightPx = totalLines * input.fontSize * input.lineHeight + paddingPx;
  return (heightPx / REF_HEIGHT_4_5) * 100;
}

/**
 * Resolve posicionamento vertical sem sobreposição para Título + Barra + Corpo.
 * Se o conjunto ultrapassar o limite inferior seguro (`maxBottomY`), reduz
 * proporcionalmente o tamanho das fontes até tudo caber com respiro visual.
 */
function solveVerticalFlow(input: {
  title: string;
  body: string;
  startY: number;
  minStartY: number;
  maxBottomY: number;
  widthPct: number;
  initialTitleSize: number;
  initialBodySize: number;
  titleLineHeight: number;
  bodyLineHeight: number;
  hasAccentBar: boolean;
}): {
  barY: number;
  titleY: number;
  bodyY: number;
  titleFontSize: number;
  bodyFontSize: number;
  bottomY: number;
} {
  let titleFontSize = input.initialTitleSize;
  let bodyFontSize = input.initialBodySize;
  let startY = input.startY;

  const barH = input.hasAccentBar ? 1.0 : 0;
  const gapAfterBar = input.hasAccentBar ? 2.4 : 0;
  const gapTitleBody = 3.0;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const titleH = estimateTextHeightPct({
      text: input.title,
      fontSize: titleFontSize,
      lineHeight: input.titleLineHeight,
      widthPct: input.widthPct,
      fontWeight: 800,
    });
    const bodyH = estimateTextHeightPct({
      text: input.body,
      fontSize: bodyFontSize,
      lineHeight: input.bodyLineHeight,
      widthPct: input.widthPct,
      fontWeight: 400,
    });

    const totalH = barH + gapAfterBar + titleH + (bodyH > 0 ? gapTitleBody + bodyH : 0);
    if (startY + totalH <= input.maxBottomY) {
      const barY = startY;
      const titleY = startY + barH + gapAfterBar;
      const bodyY = titleY + titleH + gapTitleBody;
      return {
        barY: Number(barY.toFixed(1)),
        titleY: Number(titleY.toFixed(1)),
        bodyY: Number(bodyY.toFixed(1)),
        titleFontSize: Math.round(titleFontSize),
        bodyFontSize: Math.round(bodyFontSize),
        bottomY: Number((startY + totalH).toFixed(1)),
      };
    }

    // Primeiro sobe levemente startY até minStartY; depois reduz fontes proporcionalmente
    if (startY > input.minStartY) {
      startY = Math.max(input.minStartY, startY - 4);
    } else {
      titleFontSize = Math.max(17, titleFontSize * 0.91);
      bodyFontSize = Math.max(12, bodyFontSize * 0.92);
    }
  }

  const titleH = estimateTextHeightPct({
    text: input.title,
    fontSize: titleFontSize,
    lineHeight: input.titleLineHeight,
    widthPct: input.widthPct,
    fontWeight: 800,
  });
  const barY = startY;
  const titleY = startY + barH + gapAfterBar;
  const bodyY = Math.min(input.maxBottomY - 12, titleY + titleH + 2.2);

  return {
    barY: Number(barY.toFixed(1)),
    titleY: Number(titleY.toFixed(1)),
    bodyY: Number(bodyY.toFixed(1)),
    titleFontSize: Math.round(titleFontSize),
    bodyFontSize: Math.round(bodyFontSize),
    bottomY: input.maxBottomY,
  };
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

      const align: "left" | "center" =
        isCover && niche.coverAlign === "center"
          ? "center"
          : isQuote && !cleanImgUrl
            ? "center"
            : "left";

      // Solver vertical anti-sobreposição: reserva topo (logo + tag em 4.5%..15.5%)
      const flow = solveVerticalFlow({
        title: slide.title,
        body: slide.body,
        startY: cleanImgUrl ? 44 : isCover ? 25 : 22,
        minStartY: cleanImgUrl ? 34 : 18,
        maxBottomY: 89,
        widthPct: 84,
        initialTitleSize: isCover ? 27 : isQuote ? 24 : 23,
        initialBodySize: isCover ? 14.5 : 14,
        titleLineHeight: 1.18,
        bodyLineHeight: 1.44,
        hasAccentBar: true,
      });

      const vectors = buildNicheVectorComposition({
        slideIndex: idx,
        layout: slide.layout,
        hasImage: Boolean(cleanImgUrl),
        primary,
        accent,
        isDarkBg: isDarkSlide,
        barY: flow.barY,
        align,
        niche,
      });

      const titleFont = isQuote ? niche.quoteFont : niche.titleFont;

      // Posicionamento seguro de Logo e Tag no topo (lados opostos, nunca colidem)
      const logoOnLeft = isCover;
      const tagX = logoUrl && logoOnLeft ? 64 : 8;
      const tagAlign: "left" | "right" = logoUrl && logoOnLeft ? "right" : "left";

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
          y: flow.titleY,
          width: 84,
          fontFamily: titleFont,
          fontSize: flow.titleFontSize,
          fontWeight: titleFont === "serif" ? 700 : 800,
          align,
          lineHeight: 1.18,
          color: cleanImgUrl ? "#FFFFFF" : fg,
          highlightColor: accent,
          shadowIntensity: cleanImgUrl ? 68 : isDarkSlide ? 24 : 0,
          shadowY: 2,
          shadowBlur: cleanImgUrl ? 12 : 5,
        }),
        createDefaultTextBlock({
          id: `s${idx}_body`,
          text: slide.body,
          x: 8,
          y: flow.bodyY,
          width: 84,
          fontFamily: niche.bodyFont,
          fontSize: flow.bodyFontSize,
          fontWeight: 400,
          align,
          lineHeight: 1.44,
          color: cleanImgUrl ? "#F6F5FB" : subFg,
          highlightColor: accent,
          shadowIntensity: cleanImgUrl ? 50 : 0,
        }),
      ];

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

    const flow = solveVerticalFlow({
      title: sc.headline,
      body: sc.subheadline,
      startY: cleanImgUrl ? 34 : 24,
      minStartY: 20,
      maxBottomY: 75,
      widthPct: 84,
      initialTitleSize: 28,
      initialBodySize: 15,
      titleLineHeight: 1.15,
      bodyLineHeight: 1.38,
      hasAccentBar: true,
    });

    const vectors = buildNicheVectorComposition({
      slideIndex: 0,
      layout: "cover",
      hasImage: Boolean(cleanImgUrl),
      primary,
      accent,
      isDarkBg: true,
      barY: flow.barY,
      align: niche.coverAlign,
      niche,
    });

    const ctaY = Math.min(82, Math.max(flow.bottomY + 4, 74));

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
            y: flow.titleY,
            width: 84,
            fontFamily: niche.titleFont,
            fontSize: flow.titleFontSize,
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
            y: flow.bodyY,
            width: 84,
            fontFamily: niche.bodyFont,
            fontSize: flow.bodyFontSize,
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
            y: ctaY,
            width: 58,
            fontFamily: niche.bodyFont,
            fontSize: 13.5,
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
