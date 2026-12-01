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
 * Diretor de Arte Editorial v3 (custo US$ 0,00).
 *
 * Elimina a repetição de templates genéricos combinando:
 *  - 5 arquiteturas estruturalmente distintas por slide (Cinematic Bottom-Scrim,
 *    Framed Magazine Window, Editorial Split 50/50, Big Numeral + Swiss/Wave,
 *    Split Color Header e Manifesto/CTA);
 *  - Biblioteca vetorial expandida (14 formas editoriais autorais);
 *  - Gradientes cinematográficos (scrim) preservando o brilho das fotos IA;
 *  - Tipografia editorial real por nicho (Playfair Display, Space Grotesk, Caveat).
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
}): EditableSlide[] {
  const { draft, rawBgUrls } = input;
  const saved = (draft as unknown as { _editorSlides?: EditableSlide[] })._editorSlides;
  const freshLogoUrl = input.brandLogoUrl?.trim() || null;
  if (Array.isArray(saved) && saved.length > 0) {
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

      const vectors: EditableVectorShape[] = [];
      const blocks: EditableTextBlock[] = [];
      let bg = primary;
      let overlayOpacity = 0;
      let overlayStyle: OverlayStyle = "flat";
      let frameMode: ImageFrameMode = "full";
      let logoX = isCover ? 7 : 70;
      let logoY = 4.5;

      // Helper para tag e indicador "Arraste →"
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

      // =====================================================================
      // ARQUITETURA 1: CAPA COM FOTO IA (Revista Framed OU Cinematic Bottom-Scrim)
      // =====================================================================
      if (isCover && cleanImgUrl) {
        const useFramedMagazineCover = niche.id === "luxury_fashion_beauty";
        if (useFramedMagazineCover) {
          // Capa Revista Kinfolk/Vogue: papel claro + foto nítida emoldurada + tipografia serif limpa abaixo
          bg = lightSurface;
          frameMode = "framed_card";
          overlayOpacity = 0;
          logoX = 7;
          logoY = 4.2;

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
              text: `${slideNum} / ${totalStr}`,
              x: 66,
              y: 5.5,
              width: 26,
              fontFamily: niche.tagFont,
              fontSize: 10.5,
              fontWeight: 700,
              align: "right",
              color: accent,
              letterSpacing: 1.4,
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
              y: 77,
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
        } else {
          // Capa Cinematográfica: foto brilhante no topo + degradê suave apenas na base para o texto
          bg = primary;
          frameMode = "full";
          overlayStyle = "bottom_gradient";
          overlayOpacity = 58;
          logoX = 7;
          logoY = 4.5;

          vectors.push({
            id: `vec_${idx}_brush`,
            kind: organic ? "brush_highlight" : "accent_bar",
            x: 7,
            y: 52,
            width: organic ? 24 : 16,
            height: organic ? 2.4 : 0.9,
            color: accent,
            opacity: 92,
          });
          addSwipe("#FFFFFF");

          blocks.push(
            createDefaultTextBlock({
              id: `s${idx}_tag`,
              text: logoUrl ? `${slideNum} / ${totalStr}` : (brandLabel || "DESTAQUE").toUpperCase(),
              x: logoUrl ? 66 : 7,
              y: 5.8,
              width: 26,
              fontFamily: niche.tagFont,
              fontSize: 10.5,
              fontWeight: 700,
              align: logoUrl ? "right" : "left",
              color: "#FFFFFF",
              letterSpacing: 1.4,
              shadowIntensity: 55,
            }),
            createDefaultTextBlock({
              id: `s${idx}_title`,
              text: slide.title,
              x: 7,
              y: 56,
              width: 86,
              fontFamily: niche.titleFont,
              fontSize: 29,
              fontWeight: niche.titleFont === "serif" ? 700 : 800,
              align: "left",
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
              y: 78,
              width: 84,
              fontFamily: niche.bodyFont,
              fontSize: 14.5,
              fontWeight: 400,
              align: "left",
              lineHeight: 1.38,
              color: "#F3F1FA",
              highlightColor: accent,
              shadowIntensity: 55,
            }),
          );
        }
      }
      // =====================================================================
      // ARQUITETURA 2: SLIDE INTERNO COM FOTO IA -> SPLIT EDITORIAL 50/50 (SEM VÉU CHAPADO!)
      // =====================================================================
      else if (cleanImgUrl && !isCover) {
        if (isQuote) {
          // Citação sobre foto IA com degradê cinematográfico na base
          bg = primary;
          frameMode = "full";
          overlayStyle = "bottom_gradient";
          overlayOpacity = 62;
          logoX = 70;
          logoY = 4.5;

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
              text: `${slideNum} / ${totalStr}`,
              x: 7,
              y: 5.8,
              width: 24,
              fontFamily: niche.tagFont,
              fontSize: 10.5,
              fontWeight: 700,
              color: "#FFFFFF",
              letterSpacing: 1.4,
              shadowIntensity: 55,
            }),
            createDefaultTextBlock({
              id: `s${idx}_title`,
              text: slide.title,
              x: 9,
              y: 54,
              width: 82,
              fontFamily: niche.quoteFont,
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
              y: 78,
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
          // Split 50/50: metade superior foto 100% limpa e vibrante, metade inferior bloco editorial sólido!
          const useDarkBottom = idx % 2 === 0;
          bg = useDarkBottom ? primary : lightSurface;
          const fg = useDarkBottom || isDarkHex(bg) ? "#FFFFFF" : "#181331";
          const subFg = useDarkBottom || isDarkHex(bg) ? "#E6E3F2" : "#3E3A54";
          frameMode = "top_split";
          overlayOpacity = 0;
          logoX = 70;
          logoY = 4.2;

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
              text: `${slideNum} / ${totalStr}`,
              x: 7,
              y: 5.5,
              width: 24,
              fontFamily: niche.tagFont,
              fontSize: 10.5,
              fontWeight: 700,
              color: "#FFFFFF",
              letterSpacing: 1.4,
              backgroundColor: "rgba(15,11,34,0.45)",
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
              align: "left",
              lineHeight: 1.16,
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
              fontSize: 14.5,
              fontWeight: 400,
              align: "left",
              lineHeight: 1.4,
              color: subFg,
              highlightColor: accent,
              shadowIntensity: 0,
            }),
          );
        }
      }
      // =====================================================================
      // ARQUITETURA 3: FECHAMENTO CTA (Conversão Bold + Botão Visual)
      // =====================================================================
      else if (isCta) {
        bg = primary;
        logoX = 70;
        logoY = 4.5;

        vectors.push(
          {
            id: `vec_${idx}_bottom`,
            kind: organic ? "wave_divider" : "diagonal_band",
            x: 0,
            y: 78,
            width: 100,
            height: 22,
            color: accent,
            opacity: 18,
          },
          {
            id: `vec_${idx}_badge`,
            kind: "geometric_badge",
            x: 72,
            y: 16,
            width: 24,
            height: 20,
            color: accent,
            opacity: 32,
          },
        );

        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_tag`,
            text: `${slideNum} / ${totalStr}`,
            x: 7,
            y: 6,
            width: 26,
            fontFamily: niche.tagFont,
            fontSize: 10.5,
            fontWeight: 700,
            color: accent,
            letterSpacing: 1.4,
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
            align: "left",
            lineHeight: 1.15,
            color: "#FFFFFF",
            highlightColor: accent,
            shadowIntensity: 20,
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
            align: "left",
            lineHeight: 1.44,
            color: "#E8E5F2",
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
            shadowIntensity: 28,
          }),
        );
      }
      // =====================================================================
      // ARQUITETURA 4: CITAÇÃO / MANIFESTO EDITORIAL (Tipográfico sem foto)
      // =====================================================================
      else if (isQuote) {
        bg = organic ? lightSurface : primary;
        const darkBg = isDarkHex(bg);
        const fg = darkBg ? "#FFFFFF" : "#181331";
        const subFg = darkBg ? "#E4E0F0" : "#443F5A";
        logoX = 70;
        logoY = 4.5;

        vectors.push(
          {
            id: `vec_${idx}_quote`,
            kind: "quote_mark",
            x: 44,
            y: 18,
            width: 14,
            height: 11,
            color: accent,
            opacity: 42,
          },
          {
            id: `vec_${idx}_brush`,
            kind: "brush_highlight",
            x: 34,
            y: 58,
            width: 32,
            height: 2.2,
            color: accent,
            opacity: 65,
          },
        );
        addSwipe(accent);

        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_tag`,
            text: `${slideNum} / ${totalStr}`,
            x: 7,
            y: 6,
            width: 24,
            fontFamily: niche.tagFont,
            fontSize: 10.5,
            fontWeight: 700,
            color: accent,
            letterSpacing: 1.4,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_title`,
            text: slide.title,
            x: 9,
            y: 30,
            width: 82,
            fontFamily: niche.quoteFont,
            fontSize: 25,
            fontWeight: 700,
            align: "center",
            lineHeight: 1.22,
            color: fg,
            highlightColor: accent,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_body`,
            text: slide.body,
            x: 11,
            y: 64,
            width: 78,
            fontFamily: niche.bodyFont,
            fontSize: 14.5,
            fontWeight: 400,
            align: "center",
            lineHeight: 1.44,
            color: subFg,
            highlightColor: accent,
            shadowIntensity: 0,
          }),
        );
      }
      // =====================================================================
      // ARQUITETURA 5: SPLIT COLOR HEADER (Slide Data / Destaque sem foto)
      // =====================================================================
      else if (isData) {
        bg = lightSurface;
        logoX = 70;
        logoY = 4.5;

        vectors.push(
          {
            id: `vec_${idx}_header_panel`,
            kind: "split_panel",
            x: 0,
            y: 0,
            width: 100,
            height: 45,
            color: primary,
            opacity: 100,
          },
          {
            id: `vec_${idx}_badge`,
            kind: "geometric_badge",
            x: 74,
            y: 28,
            width: 22,
            height: 18,
            color: accent,
            opacity: 45,
          },
        );
        addSwipe(accent);

        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_tag`,
            text: `${slideNum} / ${totalStr}`,
            x: 7,
            y: 6,
            width: 24,
            fontFamily: niche.tagFont,
            fontSize: 10.5,
            fontWeight: 700,
            color: accent,
            letterSpacing: 1.4,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_title`,
            text: slide.title,
            x: 7,
            y: 17,
            width: 82,
            fontFamily: niche.titleFont,
            fontSize: 26,
            fontWeight: niche.titleFont === "serif" ? 700 : 800,
            align: "left",
            lineHeight: 1.16,
            color: "#FFFFFF",
            highlightColor: accent,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_body`,
            text: slide.body,
            x: 7,
            y: 54,
            width: 84,
            fontFamily: niche.bodyFont,
            fontSize: 16,
            fontWeight: 400,
            align: "left",
            lineHeight: 1.48,
            color: "#27233B",
            highlightColor: accent,
            shadowIntensity: 0,
          }),
        );
      }
      // =====================================================================
      // ARQUITETURA 6: BIG NUMERAL EDITORIAL (Capa sem foto ou Ponto interno)
      // =====================================================================
      else {
        const isDarkSlide = isCover || idx % 3 === 2;
        bg = isDarkSlide ? primary : lightSurface;
        const darkBg = isDarkHex(bg);
        const fg = darkBg ? "#FFFFFF" : "#181331";
        const subFg = darkBg ? "#E5E2F2" : "#3B3752";
        logoX = isCover ? 7 : 70;
        logoY = 4.5;

        vectors.push(
          {
            id: `vec_${idx}_num`,
            kind: "big_numeral",
            x: 56,
            y: 14,
            width: 40,
            height: 26,
            color: darkBg ? "#FFFFFF" : primary,
            opacity: darkBg ? 10 : 9,
            label: slideNum,
          },
          {
            id: `vec_${idx}_signature`,
            kind: architectural ? "swiss_lines" : organic ? "wave_divider" : "accent_bar",
            x: architectural ? 7 : 0,
            y: architectural ? 16 : organic ? 84 : 0,
            width: architectural ? 86 : organic ? 100 : 2.6,
            height: architectural ? 68 : organic ? 16 : 100,
            color: architectural ? (darkBg ? "#FFFFFF" : primary) : accent,
            opacity: architectural ? 12 : organic ? 16 : 90,
          },
          {
            id: `vec_${idx}_bar`,
            kind: "accent_bar",
            x: 7,
            y: 23,
            width: 14,
            height: 0.9,
            color: accent,
            opacity: 96,
          },
        );
        addSwipe(accent);

        blocks.push(
          createDefaultTextBlock({
            id: `s${idx}_tag`,
            text: isCover && !logoUrl ? (brandLabel || "DESTAQUE").toUpperCase() : `${slideNum} / ${totalStr}`,
            x: isCover && logoUrl ? 66 : 7,
            y: 6,
            width: 26,
            fontFamily: niche.tagFont,
            fontSize: 10.5,
            fontWeight: 700,
            align: isCover && logoUrl ? "right" : "left",
            color: accent,
            letterSpacing: 1.4,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_title`,
            text: slide.title,
            x: 7,
            y: 28,
            width: 84,
            fontFamily: niche.titleFont,
            fontSize: isCover ? 29 : 25,
            fontWeight: niche.titleFont === "serif" ? 700 : 800,
            align: "left",
            lineHeight: 1.16,
            color: fg,
            highlightColor: accent,
            shadowIntensity: 0,
          }),
          createDefaultTextBlock({
            id: `s${idx}_body`,
            text: slide.body,
            x: 7,
            y: 55,
            width: 84,
            fontFamily: niche.bodyFont,
            fontSize: 15.5,
            fontWeight: 400,
            align: "left",
            lineHeight: 1.46,
            color: subFg,
            highlightColor: accent,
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

    return [
      {
        id: "slide_1",
        backgroundColor: primary,
        overlayOpacity: cleanImgUrl ? 56 : 0,
        overlayStyle: cleanImgUrl ? "bottom_gradient" : "flat",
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
              frameMode: "full",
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
            y: cleanImgUrl ? 44 : 21,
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
            y: cleanImgUrl ? 48 : 26,
            width: 86,
            fontFamily: niche.titleFont,
            fontSize: 30,
            fontWeight: niche.titleFont === "serif" ? 700 : 800,
            align: "left",
            lineHeight: 1.15,
            color: "#FFFFFF",
            highlightColor: accent,
            shadowIntensity: 60,
            shadowY: 2,
            shadowBlur: 12,
          }),
          createDefaultTextBlock({
            id: "sc_sub",
            text: sc.subheadline,
            x: 7,
            y: cleanImgUrl ? 68 : 52,
            width: 84,
            fontFamily: niche.bodyFont,
            fontSize: 16,
            fontWeight: 500,
            align: "left",
            lineHeight: 1.38,
            color: "#F6F5FB",
            highlightColor: accent,
            shadowIntensity: 48,
          }),
          createDefaultTextBlock({
            id: "sc_cta",
            text: sc.cta,
            x: 7,
            y: 82,
            width: 60,
            fontFamily: niche.bodyFont,
            fontSize: 14,
            fontWeight: 700,
            align: "center",
            color: "#FFFFFF",
            backgroundColor: accent,
            borderRadius: 12,
            shadowIntensity: 28,
          }),
        ],
      },
    ];
  }

  return [];
}
