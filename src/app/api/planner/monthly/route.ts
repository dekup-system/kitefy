import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { generateText } from "ai";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv, isMockMode } from "@/lib/env";
import { CREDIT_COSTS } from "@/lib/pricing";
import { getLanguageModel } from "@/lib/ai/models";
import { buildToneVectorDirective } from "@/lib/ai/marketing-knowledge";
import { saveEditorialPlanHistory } from "@/lib/planner/history";
import type { EntityFact, ToneOfVoice } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  brandId: z.string().uuid(),
  monthFocus: z.string().trim().max(240).optional(),
});

export interface MonthlyPlanItem {
  week: 1 | 2 | 3 | 4;
  funnelStage: "Atração" | "Storytelling" | "Objeções" | "Oferta";
  assetType: "typo_carousel" | "hybrid_carousel" | "short_script_kit" | "single_creative" | "geo_article";
  formatLabel: string;
  title: string;
  hook: string;
  objective: string;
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
    return NextResponse.json({ error: "Marca inválida." }, { status: 422 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: brand } = await supabase
    .from("brand_profiles")
    .select("id, brand_name, icp_description, tone_of_voice, entity_facts")
    .eq("id", parsed.data.brandId)
    .eq("tenant_id", session.tenantId)
    .maybeSingle<{
      id: string;
      brand_name: string;
      icp_description: string | null;
      tone_of_voice: ToneOfVoice | null;
      entity_facts: EntityFact[] | null;
    }>();

  if (!brand) return NextResponse.json({ error: "Marca não encontrada." }, { status: 404 });

  const cost = session.isPlatformAdmin ? 0 : CREDIT_COSTS.editorial_30d;
  const chargeRef = `monthly_planner:${randomUUID()}`;
  const admin = createSupabaseAdminClient();

  if (cost > 0) {
    const { error: debitErr } = await admin.rpc("consume_credits", {
      p_tenant_id: session.tenantId,
      p_delta: -cost,
      p_reason: "monthly_planner",
      p_reference_id: chargeRef,
    });
    if (debitErr) {
      return NextResponse.json(
        { error: `Créditos insuficientes para gerar o Plano Editorial 30 Dias (custo: ${CREDIT_COSTS.editorial_30d} créditos).` },
        { status: 402 },
      );
    }
  }

  const monthName = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  try {
    if (isMockMode()) {
      const mockItems: MonthlyPlanItem[] = [
        { week: 1, funnelStage: "Atração", assetType: "typo_carousel", formatLabel: "Carrossel", title: "3 sinais de que você está perdendo tempo no método antigo", hook: "Você ainda resolve isso do jeito mais caro sem perceber?", objective: `Mostrar os 3 sinais de gargalo que o público de ${brand.brand_name} enfrenta` },
        { week: 1, funnelStage: "Storytelling", assetType: "hybrid_carousel", formatLabel: "Carrossel Storytelling", title: "Como um ajuste simples mudou a rotina do cliente", hook: "Tudo parecia travado até mudar uma única etapa do processo.", objective: `Contar história de transformação mostrando o método da ${brand.brand_name}` },
        { week: 1, funnelStage: "Objeções", assetType: "short_script_kit", formatLabel: "Roteiro", title: "Por que o barato sai caro nesse serviço", hook: "Antes de escolher pelo menor preço, confira estes 2 critérios.", objective: `Derrubar objeção de preço do público da ${brand.brand_name}` },
        { week: 2, funnelStage: "Atração", assetType: "geo_article", formatLabel: "Artigo GEO", title: `Guia completo: como escolher ${brand.brand_name} sem errar`, hook: "Critérios práticos para decidir com segurança.", objective: `Artigo GEO respondendo às principais dúvidas do Google sobre ${brand.brand_name}` },
        { week: 2, funnelStage: "Storytelling", assetType: "short_script_kit", formatLabel: "Stories + Zap", title: "Bastidores reais de como entregamos qualidade", hook: "Olha o que acontece antes de entregarmos o resultado final.", objective: `Sequência de Stories mostrando bastidores reais e abrindo conversa no WhatsApp` },
        { week: 2, funnelStage: "Oferta", assetType: "single_creative", formatLabel: "Post", title: "Agenda aberta para diagnóstico inicial", hook: "Quer clareza sobre o próximo passo? Comece por aqui.", objective: `Convite direto para avaliação inicial com ${brand.brand_name}` },
      ];
      const saved = await saveEditorialPlanHistory(supabase, {
        tenantId: session.tenantId,
        brandId: brand.id,
        month: monthName,
        focus: parsed.data.monthFocus ?? null,
        items: mockItems,
      });
      return NextResponse.json({
        id: saved?.id ?? null,
        savedAt: saved?.savedAt ?? new Date().toISOString(),
        month: monthName,
        items: mockItems,
        creditsCharged: cost,
      });
    }

    const toneVector = buildToneVectorDirective(brand.tone_of_voice ?? {});
    const factsText = (brand.entity_facts ?? []).map((f) => f.claim).slice(0, 6).join("; ");
    const model = getLanguageModel(getServerEnv().MODEL_ROUTER);

    const res = await generateText({
      model,
      temperature: 0.72,
      maxOutputTokens: 2200,
      system: [
        `Você é o estrategista editorial sênior da marca ${brand.brand_name}.`,
        `Crie um Plano Editorial de 30 dias (${monthName}) com EXATAMENTE 12 pautas distribuídas nas 4 semanas (3 pautas por semana), balanceadas pelo funil de Eugene Schwartz:`,
        "- 5 pautas de 'Atração' (dor real, erro comum, dúvidas do Google)",
        "- 3 pautas de 'Storytelling' (histórias reais, bastidores, transformação)",
        "- 2 pautas de 'Objeções' (quebra de mitos, comparativo de método)",
        "- 2 pautas de 'Oferta' (convite claro para WhatsApp/avaliação, sem promessa absoluta — CONAR)",
        `ICP: ${brand.icp_description ?? "Público da marca"}`,
        toneVector ? `Contexto da marca: ${toneVector}` : "",
        factsText ? `Diferenciais: ${factsText}` : "",
        "Responda APENAS com JSON válido no formato:",
        `{"items":[{"week":1,"funnelStage":"Atração","assetType":"typo_carousel","formatLabel":"Carrossel","title":"título curto","hook":"gancho de 8 a 14 palavras","objective":"objetivo pronto para o Estúdio (25 a 160 chars)"}]}`,
        "Valores permitidos em assetType: typo_carousel, hybrid_carousel, short_script_kit, single_creative, geo_article.",
      ]
        .filter(Boolean)
        .join("\n"),
      prompt: parsed.data.monthFocus
        ? `Foco comercial deste mês: ${parsed.data.monthFocus}`
        : `Monte o plano de 30 dias de ${monthName} para fortalecer o branding e gerar clientes qualificados.`,
    });

    const match = /\{[\s\S]*\}/.exec(res.text);
    const data = match ? (JSON.parse(match[0]) as { items?: MonthlyPlanItem[] }) : null;
    if (!data?.items || !Array.isArray(data.items) || data.items.length === 0) {
      throw new Error("Não foi possível estruturar o plano mensal.");
    }

    const items = data.items.slice(0, 12);
    const saved = await saveEditorialPlanHistory(supabase, {
      tenantId: session.tenantId,
      brandId: brand.id,
      month: monthName,
      focus: parsed.data.monthFocus ?? null,
      items,
    });

    return NextResponse.json({
      id: saved?.id ?? null,
      savedAt: saved?.savedAt ?? new Date().toISOString(),
      month: monthName,
      items,
      creditsCharged: cost,
    });
  } catch (err) {
    if (cost > 0) {
      await admin.rpc("consume_credits", {
        p_tenant_id: session.tenantId,
        p_delta: cost,
        p_reason: "refund_monthly_planner",
        p_reference_id: `${chargeRef}:refund`,
      });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Falha ao gerar plano mensal." },
      { status: 500 },
    );
  }
}
