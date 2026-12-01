import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { generateText } from "ai";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv, isMockMode } from "@/lib/env";
import { getLanguageModel } from "@/lib/ai/models";
import { searchWithCache } from "@/lib/serp/client";
import { saveGeoVisibilitySnapshot } from "@/lib/planner/history";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  brandId: z.string().uuid(),
  queries: z.array(z.string().trim().min(4).max(140)).min(1).max(3),
});

export interface GeoVisibilityCheck {
  query: string;
  brandFound: boolean;
  topCitedDomains: string[];
  diagnosis: string;
  recommendedArticleObjective: string;
}

export interface GeoVisibilityReport {
  score: number;
  summary: string;
  checks: GeoVisibilityCheck[];
}

function normalizeHost(url?: string | null): string {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await getSessionContext();
  if (!session) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Informe de 1 a 3 perguntas reais que seu cliente faria no Google ou ChatGPT." },
      { status: 422 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: brand } = await supabase
    .from("brand_profiles")
    .select("id, brand_name, website_url, icp_description")
    .eq("id", parsed.data.brandId)
    .eq("tenant_id", session.tenantId)
    .maybeSingle<{
      id: string;
      brand_name: string;
      website_url: string | null;
      icp_description: string | null;
    }>();

  if (!brand) return NextResponse.json({ error: "Marca não encontrada." }, { status: 404 });

  const cost = session.isPlatformAdmin ? 0 : 2;
  const chargeRef = `geo_visibility_audit:${randomUUID()}`;
  const admin = createSupabaseAdminClient();

  if (cost > 0) {
    const { error: debitErr } = await admin.rpc("consume_credits", {
      p_tenant_id: session.tenantId,
      p_delta: -cost,
      p_reason: "geo_visibility_audit",
      p_reference_id: chargeRef,
    });
    if (debitErr) {
      return NextResponse.json(
        { error: "Créditos insuficientes para o Radar de Visibilidade em IAs (custo: 2 créditos)." },
        { status: 402 },
      );
    }
  }

  try {
    const brandHost = normalizeHost(brand.website_url);
    const brandLower = brand.brand_name.toLowerCase();

    const serpResults = await Promise.all(
      parsed.data.queries.map((q) => searchWithCache({ query: q, locale: "pt-BR", num: 8 })),
    );

    const rawChecks = serpResults.map((serp, idx) => {
      const query = parsed.data.queries[idx]!;
      const domains = serp.competitor_gaps
        .map((g) => normalizeHost(g.url))
        .filter(Boolean)
        .slice(0, 5);
      const found =
        (brandHost && domains.some((d) => d.includes(brandHost) || brandHost.includes(d))) ||
        serp.competitor_gaps.some((g) => g.title.toLowerCase().includes(brandLower));
      return {
        query,
        brandFound: Boolean(found),
        topCitedDomains: Array.from(new Set(domains)).slice(0, 4),
      };
    });

    const foundCount = rawChecks.filter((c) => c.brandFound).length;
    const baseScore = Math.round((foundCount / rawChecks.length) * 80 + (brandHost ? 15 : 5));

    if (isMockMode()) {
      const report: GeoVisibilityReport = {
        score: Math.min(100, baseScore),
        summary:
          foundCount > 0
            ? `${brand.brand_name} já aparece em ${foundCount} de ${rawChecks.length} buscas analisadas.`
            : `${brand.brand_name} ainda não aparece nas primeiras fontes citadas para essas perguntas — oportunidade clara para Artigos GEO.`,
        checks: rawChecks.map((c) => ({
          ...c,
          diagnosis: c.brandFound
            ? "Sua marca já aparece entre as fontes principais desta consulta."
            : "Concorrentes e portais dominam esta resposta; publique um artigo GEO direto com FAQ e Schema.org.",
          recommendedArticleObjective: `Responder de forma direta e citável por IAs à dúvida: "${c.query}"`,
        })),
      };
      const saved = await saveGeoVisibilitySnapshot(supabase, {
        tenantId: session.tenantId,
        brandId: brand.id,
        queries: parsed.data.queries,
        report,
      });
      return NextResponse.json({
        id: saved?.id ?? null,
        savedAt: saved?.savedAt ?? new Date().toISOString(),
        report,
        creditsCharged: cost,
      });
    }

    const model = getLanguageModel(getServerEnv().MODEL_ROUTER);
    const res = await generateText({
      model,
      temperature: 0.35,
      maxOutputTokens: 900,
      system: [
        `Você é um especialista em GEO (Generative Engine Optimization) analisando a marca ${brand.brand_name}.`,
        "Com base nos resultados reais de busca abaixo, dê um diagnóstico objetivo e acionável por pergunta.",
        "Responda APENAS com JSON válido:",
        `{"summary":"resumo em 1-2 frases","checks":[{"query":"...","diagnosis":"por que aparece ou não aparece e o que fazer","recommendedArticleObjective":"objetivo pronto para gerar Artigo GEO"}]}`,
      ].join("\n"),
      prompt: JSON.stringify(rawChecks),
    });

    const match = /\{[\s\S]*\}/.exec(res.text);
    const aiParsed = match
      ? (JSON.parse(match[0]) as {
          summary?: string;
          checks?: { query: string; diagnosis: string; recommendedArticleObjective: string }[];
        })
      : null;

    const report: GeoVisibilityReport = {
      score: Math.min(100, Math.max(10, baseScore)),
      summary:
        aiParsed?.summary ||
        `${brand.brand_name} apareceu em ${foundCount} de ${rawChecks.length} consultas reais analisadas.`,
      checks: rawChecks.map((c, i) => ({
        ...c,
        diagnosis:
          aiParsed?.checks?.[i]?.diagnosis ||
          (c.brandFound
            ? "Sua marca já aparece como fonte relevante nesta consulta."
            : "Outras marcas estão sendo citadas primeiro; publique um Artigo GEO respondendo diretamente a esta pergunta."),
        recommendedArticleObjective:
          aiParsed?.checks?.[i]?.recommendedArticleObjective ||
          `Responder com profundidade e dados verificáveis à pergunta: "${c.query}"`,
      })),
    };

    const saved = await saveGeoVisibilitySnapshot(supabase, {
      tenantId: session.tenantId,
      brandId: brand.id,
      queries: parsed.data.queries,
      report,
    });

    return NextResponse.json({
      id: saved?.id ?? null,
      savedAt: saved?.savedAt ?? new Date().toISOString(),
      report,
      creditsCharged: cost,
    });
  } catch (err) {
    if (cost > 0) {
      await admin.rpc("consume_credits", {
        p_tenant_id: session.tenantId,
        p_delta: cost,
        p_reason: "refund_geo_visibility_audit",
        p_reference_id: `${chargeRef}:refund`,
      });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Falha na auditoria GEO." },
      { status: 500 },
    );
  }
}
