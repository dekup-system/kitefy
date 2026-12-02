import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { analyzeCompetitors } from "@/lib/competitors/analyze";
import { analyzeCompetitorsByTheme } from "@/lib/competitors/serp-analysis";
import { createLogger } from "@/lib/logger";

import type { ToneOfVoice } from "@/types/domain";

const log = createLogger("api.competitors.analyze");

const bodySchema = z.object({
  brandId: z.string().uuid().optional(),
  competitorUrls: z.array(z.string().trim().min(4)).min(1).max(3).optional(),
  themes: z.array(z.string().trim().min(4)).min(1).max(4).optional(),
});

async function persistCompetitorGapsMemory(input: {
  tenantId: string;
  brandId?: string;
  gaps: string[];
}): Promise<void> {
  const cleanGaps = input.gaps
    .map((g) => g.trim())
    .filter((g) => g.length >= 4)
    .slice(0, 6);
  if (cleanGaps.length === 0) return;

  try {
    const supabase = await createSupabaseServerClient();
    const baseQuery = supabase
      .from("brand_profiles")
      .select("id, tone_of_voice")
      .eq("tenant_id", input.tenantId);

    const brandQuery = input.brandId
      ? await baseQuery.eq("id", input.brandId).maybeSingle<{ id: string; tone_of_voice: ToneOfVoice | null }>()
      : await baseQuery
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle<{ id: string; tone_of_voice: ToneOfVoice | null }>();

    if (!brandQuery.data?.id) return;

    const existingMemory = brandQuery.data.tone_of_voice?.competitor_gaps_memory ?? [];
    const merged = Array.from(new Set([...cleanGaps, ...existingMemory])).slice(0, 6);

    await supabase
      .from("brand_profiles")
      .update({
        tone_of_voice: {
          ...(brandQuery.data.tone_of_voice ?? {}),
          competitor_gaps_memory: merged,
        },
      })
      .eq("id", brandQuery.data.id)
      .eq("tenant_id", input.tenantId);
  } catch (err) {
    log.warn("Nao foi possivel salvar memoria competitiva na marca", {
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await requireSessionContext();

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Informe de 1 a 4 temas ou de 1 a 3 URLs de concorrentes." },
      { status: 400 },
    );
  }

  if (parsed.data.themes && parsed.data.themes.length > 0) {
    try {
      const analysis = await analyzeCompetitorsByTheme({ themes: parsed.data.themes });
      await persistCompetitorGapsMemory({
        tenantId: session.tenantId,
        brandId: parsed.data.brandId,
        gaps: [...analysis.gaps, ...analysis.questions.slice(0, 3)],
      });
      return NextResponse.json({ serpAnalysis: analysis });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Falha ao consultar a busca.";
      log.warn("Analise por tema falhou", { message });
      return NextResponse.json({ error: message }, { status: 422 });
    }
  }

  const supabase = await createSupabaseServerClient();
  const brandQuery = parsed.data.brandId
    ? supabase
        .from("brand_profiles")
        .select("id, brand_name, website_url")
        .eq("tenant_id", session.tenantId)
        .eq("id", parsed.data.brandId)
    : supabase
        .from("brand_profiles")
        .select("id, brand_name, website_url")
        .eq("tenant_id", session.tenantId)
        .order("created_at", { ascending: true })
        .limit(1);

  const brand = await brandQuery.maybeSingle<{
    id: string;
    brand_name: string;
    website_url: string | null;
  }>();

  if (!parsed.data.competitorUrls || !brand.data?.website_url) {
    return NextResponse.json(
      { error: "Cadastre o site da sua marca em Configurações → Marca antes de comparar." },
      { status: 400 },
    );
  }

  try {
    const analysis = await analyzeCompetitors({
      brandUrl: brand.data.website_url,
      competitorUrls: parsed.data.competitorUrls ?? [],
      budgetMs: 7_000,
    });
    await persistCompetitorGapsMemory({
      tenantId: session.tenantId,
      brandId: brand.data.id,
      gaps: analysis.gaps.map((g) =>
        g.covered_by.length > 0
          ? `${g.topic} (abordado por ${g.covered_by.slice(0, 2).join(", ")})`
          : g.topic,
      ),
    });
    return NextResponse.json({ analysis });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao analisar concorrentes.";
    log.warn("Análise de concorrentes falhou", { message });
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
