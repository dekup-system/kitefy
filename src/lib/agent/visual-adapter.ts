import sharp from "sharp";
import type { AssetType, BrandContext, ContentPayload, VisualThemeId, VisualTokens } from "@/types/domain";
import type { RenderFormat } from "@/lib/visual/render";
import { createLogger } from "@/lib/logger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import {
  renderCarousel,
  renderSingleCreative,
  uploadRenderedAssets,
  type RenderedAsset,
} from "@/lib/visual";
import { generateEditorialImageDataUrl, isLiveImageGenerationEnabled } from "@/lib/visual/image-gen";
import { resolveNicheArtDirection } from "@/lib/visual/niche-design-intelligence";
import type { CarouselOutput, SingleCreativeOutput } from "@/lib/ai/content-schemas";
import type { HybridCarouselPreset } from "@/lib/pricing";
import type { CreativeVisualUniverse } from "@/lib/ai/marketing-knowledge";

/**
 * Adaptador fino entre o grafo e o motor visual.
 *
 * Motivo de existir: o grafo não deve conhecer detalhes de Satori/resvg/Storage.
 * Se o motor visual mudar a assinatura, apenas este arquivo muda.
 */

const log = createLogger("agent.visual");

export interface RenderVisualInput {
  tenantId: string;
  brandId: string;
  threadId: string;
  assetType: AssetType;
  /** Formato dos slides: feed (4:5) ou story/reels (9:16). */
  format?: RenderFormat;
  /** Tema visual escolhido pelo Orquestrador Estratégico (4 estilos distintos). */
  visualTheme?: VisualThemeId;
  /** Universo fotográfico rotacionado diariamente pelo Orquestrador para evitar imagens repetitivas. */
  visualUniverse?: CreativeVisualUniverse;
  /** Preset do carrossel ilustrado (5 slides / 2 IA, 7 slides / 3 IA ou 6 slides Storytelling). */
  carouselPreset?: HybridCarouselPreset;
  payload: ContentPayload;
  brand: BrandContext;
}

export interface RenderVisualResult {
  paths: string[];
  /** Caminhos no Storage das imagens IA limpas (SEM texto) por índice de slide, para edição em camadas. */
  rawBgPaths: (string | null)[];
  hasAiImagery: boolean;
  warnings: string[];
}

function decodeDataUrlToPngBuffer(dataUrl: string): Buffer | null {
  const m = /^data:image\/[a-z0-9.+-]+;base64,(.+)$/i.exec(dataUrl.trim());
  if (!m?.[1]) return null;
  try {
    return Buffer.from(m[1], "base64");
  } catch {
    return null;
  }
}

function needsVisual(assetType: AssetType): boolean {
  return (
    assetType === "typo_carousel" ||
    assetType === "hybrid_carousel" ||
    assetType === "single_creative"
  );
}

async function loadBrandLogoDataUrl(logoPath: string | undefined): Promise<string | null> {
  if (!logoPath || !logoPath.trim()) return null;
  try {
    const supabase = createSupabaseAdminClient();
    const bucket = getServerEnv().SUPABASE_STORAGE_BUCKET;
    const { data, error } = await supabase.storage.from(bucket).download(logoPath);
    if (error || !data) {
      log.warn("Logomarca não encontrada no Storage ao renderizar ativo", {
        logoPath,
        error: error?.message,
      });
      return null;
    }
    const raw = Buffer.from(await data.arrayBuffer());
    // Remove margens transparentes/vazias excessivas antes de redimensionar para
    // que a arte real da logomarca ocupe o espaço completo (264x84) sem encolher.
    let trimmedBuf = raw;
    try {
      trimmedBuf = await sharp(raw, { failOn: "error" }).trim({ threshold: 10 }).toBuffer();
    } catch {
      trimmedBuf = raw;
    }
    // Dimensões fixas (264x84) com fundo transparente: o Satori exige width e
    // height explícitos em <img> para não colapsar a largura para 0px.
    const resized = await sharp(trimmedBuf, { failOn: "error" })
      .resize(264, 84, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png({ compressionLevel: 9 })
      .toBuffer();
    return `data:image/png;base64,${resized.toString("base64")}`;
  } catch (err) {
    log.warn("Falha ao processar logomarca para renderização", {
      logoPath,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export async function renderAndUploadVisuals(input: RenderVisualInput): Promise<RenderVisualResult> {
  if (!needsVisual(input.assetType)) {
    return { paths: [], rawBgPaths: [], hasAiImagery: false, warnings: [] };
  }

  const tokens: VisualTokens = input.brand.visual_tokens ?? {};
  const warnings: string[] = [];
  const format: RenderFormat = input.format ?? "4:5";
  const brandLogoDataUrl = await loadBrandLogoDataUrl(tokens.logo_path);

  let assets: RenderedAsset[] = [];
  let hasAiImagery = false;
  const rawBgDataUrls: (string | null)[] = [];

  if (input.assetType === "single_creative") {
    const payload = input.payload as SingleCreativeOutput;
    const universeHint = input.visualUniverse?.promptDirective
      ? ` Visual direction: ${input.visualUniverse.promptDirective}.`
      : "";
    const generatedUrl =
      payload.image_prompt && isLiveImageGenerationEnabled()
        ? await generateEditorialImageDataUrl({
            prompt: `${payload.image_prompt}.${universeHint}`,
            aspectRatio: "4:3",
            brandPrimaryHex: tokens.primary,
          })
        : null;
    hasAiImagery = Boolean(generatedUrl);
    rawBgDataUrls.push(generatedUrl ?? null);
    const rendered = await renderSingleCreative({
      headline: payload.headline,
      subheadline: payload.subheadline,
      body: payload.body,
      cta: payload.cta,
      brandName: input.brand.brand_name,
      tokens,
      format,
      visualTheme: input.visualTheme,
      output: "png",
      imageUrl: generatedUrl,
      hasAiImagery,
      brandLogoDataUrl,
    });
    assets = [...rendered.assets];
    warnings.push(...rendered.warnings);
  } else {
    const payload = input.payload as CarouselOutput;
    // Remove qualquer image_url alucinada pelo LLM (ex.: https://example.com/...)
    // mantendo apenas data URLs reais já geradas pelo motor visual.
    let slides: CarouselOutput["slides"] = payload.slides.map((slide) => {
      const hasRealDataUrl =
        typeof slide.image_url === "string" && slide.image_url.trim().startsWith("data:image/");
      if (hasRealDataUrl) return slide;
      const { image_url: _discarded, ...rest } = slide;
      void _discarded;
      return rest;
    });

    // Carrossel híbrido:
    // - 5_slides_2_ai -> 2 imagens IA
    // - 7_slides_3_ai -> 3 imagens IA
    // - 6_slides_storytelling_6_ai -> TODAS as 6 imagens IA com arco cinematográfico contínuo
    if (input.assetType === "hybrid_carousel" && isLiveImageGenerationEnabled()) {
      const isStorytellingAllAi = input.carouselPreset === "6_slides_storytelling_6_ai";
      const targetImageCount = isStorytellingAllAi
        ? slides.length
        : input.carouselPreset === "7_slides_3_ai"
          ? 3
          : 2;
      const chosenIndexes = new Set<number>(isStorytellingAllAi ? slides.map((_, i) => i) : [0]);
      if (!isStorytellingAllAi) {
        slides.forEach((slide, idx) => {
          if (chosenIndexes.size < targetImageCount && slide.has_ai_imagery) {
            chosenIndexes.add(idx);
          }
        });
        // Garante distribuição visual equilibrada (ex.: [0, 2] ou [0, 2, 4]) se o LLM marcou menos slides.
        const fallbackSlots =
          targetImageCount === 3
            ? [0, Math.min(2, slides.length - 1), Math.min(4, slides.length - 1)]
            : [0, Math.min(2, slides.length - 1)];
        for (const slot of fallbackSlots) {
          if (chosenIndexes.size >= targetImageCount) break;
          chosenIndexes.add(slot);
        }
      }

      const artDirectionBySlot = isStorytellingAllAi
        ? [
            "Cinematic storytelling establishing shot, dramatic golden-hour lighting, editorial film still, consistent visual world, clean negative space, no text",
            "Cinematic storytelling medium shot showing tension and everyday friction, soft moody shadows, same visual world and color harmony, no text",
            "Cinematic storytelling turning point scene, dynamic composition with emerging warm key light, editorial film grain, consistent palette, no text",
            "Cinematic storytelling clarity and craft scene, clean organized environment representing method and guidance, refined lighting, no text",
            "Cinematic storytelling transformation moment, bright natural daylight, genuine relief and progress atmosphere, consistent aesthetic, no text",
            "Cinematic storytelling inspiring finale wide shot, elevated brand presence, balanced architectural harmony, clean negative space, no text",
          ]
        : [
            "Hero magazine cover editorial photography, dramatic architectural lighting, deep focal depth, clean negative space",
            "Modern minimalist studio lifestyle scene, warm natural shadows, crisp editorial composition",
            "Close-up conceptual visual metaphor, refined textures, contemporary luxury editorial aesthetic",
          ];

      // Geração sequencial para evitar rate-limit (HTTP 429) no provedor de imagem IA.
      // Incorpora o universo visual rotacionado pelo Orquestrador para evitar imagens repetidas.
      const nicheArt = resolveNicheArtDirection(
        `${input.brand.brand_name} ${input.brand.icp_description ?? ""} ${slides.map((s) => s.title).join(" ")}`,
      );
      const universePrefix = input.visualUniverse?.promptDirective
        ? `${input.visualUniverse.promptDirective}. `
        : "";
      let slotOrder = 0;
      const enrichedSlides = [];
      for (let idx = 0; idx < slides.length; idx += 1) {
        const slide = slides[idx]!;
        if (!chosenIndexes.has(idx) || slide.image_url) {
          enrichedSlides.push(slide);
          continue;
        }
        const direction = artDirectionBySlot[slotOrder % artDirectionBySlot.length]!;
        slotOrder += 1;
        // Prioriza o prompt fotográfico em inglês co-dirigido pelo LLM (evitando jogar frases abstratas em PT-BR no modelo de imagem)
        const sceneCore =
          slide.image_prompt && slide.image_prompt.trim().length >= 16
            ? slide.image_prompt.trim()
            : `Editorial visual scene representing: ${slide.title}`;
        const img = await generateEditorialImageDataUrl({
          prompt: `${sceneCore}. ${nicheArt.photographyMood}. ${universePrefix}${direction}. Generous clean negative space for editorial typography, strictly no text`,
          aspectRatio: idx === 0 ? "3:4" : "4:3",
          brandPrimaryHex: tokens.primary,
        });
        enrichedSlides.push(img ? { ...slide, image_url: img, has_ai_imagery: true } : slide);
      }
      slides = enrichedSlides;
    }

    for (const s of slides) {
      rawBgDataUrls.push(
        typeof s.image_url === "string" && s.image_url.startsWith("data:image/") ? s.image_url : null,
      );
    }

    const rendered = await renderCarousel({
      slides,
      brandName: input.brand.brand_name,
      tokens,
      format,
      visualTheme: input.visualTheme,
      output: "png",
      brandLogoDataUrl,
    });
    assets = [...rendered.assets];
    warnings.push(...rendered.warnings);
    hasAiImagery = rendered.assets.some((asset) => asset.hasAiImagery);
  }

  if (assets.length === 0) {
    throw new Error("Renderização não produziu nenhum arquivo.");
  }

  const bucket = getServerEnv().SUPABASE_STORAGE_BUCKET;
  let paths: string[] = [];

  try {
    paths = await uploadRenderedAssets({
      tenantId: input.tenantId,
      brandId: input.brandId,
      assetId: input.threadId,
      assets,
      bucket,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Falha ao gravar ativos no Storage (${bucket}): ${message}`);
  }

  // Faz upload também das imagens IA limpas (SEM texto) para o Editor Visual em camadas.
  const rawBgPaths: (string | null)[] = new Array(rawBgDataUrls.length).fill(null);
  if (rawBgDataUrls.some(Boolean)) {
    try {
      const supabase = createSupabaseAdminClient();
      for (let i = 0; i < rawBgDataUrls.length; i += 1) {
        const dataUrl = rawBgDataUrls[i];
        if (!dataUrl) continue;
        const buf = decodeDataUrlToPngBuffer(dataUrl);
        if (!buf) continue;
        const bgPath = `${input.tenantId}/${input.brandId}/${input.threadId}/bg-${String(i + 1).padStart(2, "0")}.png`;
        const { error: bgErr } = await supabase.storage
          .from(bucket)
          .upload(bgPath, buf, { contentType: "image/png", upsert: true });
        if (!bgErr) {
          rawBgPaths[i] = bgPath;
        }
      }
    } catch {
      // Melhor esforço: não bloqueia o fluxo se o upload de camada limpa falhar.
    }
  }

  log.info("Ativos visuais renderizados", {
    threadId: input.threadId,
    files: paths.length,
    rawBgs: rawBgPaths.filter(Boolean).length,
    hasAiImagery,
    warnings: warnings.length,
  });

  return { paths, rawBgPaths, hasAiImagery, warnings };
}

/** Utilitário usado pela UI para gerar URLs assinadas sob demanda. */
export async function signVisualPaths(paths: string[], expiresIn = 3600): Promise<string[]> {
  if (paths.length === 0) return [];
  const supabase = createSupabaseAdminClient();
  const bucket = getServerEnv().SUPABASE_STORAGE_BUCKET;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrls(paths, expiresIn);
  if (error) throw new Error(`Falha ao assinar URLs: ${error.message}`);
  return (data ?? [])
    .map((item) => item.signedUrl)
    .filter((url): url is string => typeof url === "string" && url.length > 0);
}
