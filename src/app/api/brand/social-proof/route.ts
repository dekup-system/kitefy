import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { generateText } from "ai";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv, isMockMode } from "@/lib/env";
import { getLanguageModel } from "@/lib/ai/models";
import type { ToneOfVoice } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  brandId: z.string().uuid(),
  reviewsText: z
    .string()
    .trim()
    .min(20, "Cole pelo menos 1 ou 2 avaliações/depoimentos reais de clientes.")
    .max(5000),
});

export interface SocialProofResult {
  realVocQuotes: string[];
  realDifferentials: string[];
  landingProofBlock: string;
  storyIdeas: {
    title: string;
    assetType: "hybrid_carousel" | "short_script_kit";
    objective: string;
  }[];
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
      { status: 422 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: brand } = await supabase
    .from("brand_profiles")
    .select("id, brand_name, icp_description, tone_of_voice")
    .eq("id", parsed.data.brandId)
    .eq("tenant_id", session.tenantId)
    .maybeSingle<{
      id: string;
      brand_name: string;
      icp_description: string | null;
      tone_of_voice: ToneOfVoice | null;
    }>();

  if (!brand) {
    return NextResponse.json({ error: "Marca não encontrada." }, { status: 404 });
  }

  const cost = session.isPlatformAdmin ? 0 : 1;
  const chargeRef = `social_proof_engine:${randomUUID()}`;
  const admin = createSupabaseAdminClient();

  if (cost > 0) {
    const { error: debitErr } = await admin.rpc("consume_credits", {
      p_tenant_id: session.tenantId,
      p_delta: -cost,
      p_reason: "social_proof_engine",
      p_reference_id: chargeRef,
    });
    if (debitErr) {
      return NextResponse.json(
        { error: "Créditos insuficientes (custo: 1 crédito)." },
        { status: 402 },
      );
    }
  }

  try {
    if (isMockMode()) {
      const mockRes: SocialProofResult = {
        realVocQuotes: [
          "Atendimento rápido e sem enrolação.",
          "Entregaram exatamente o combinado no prazo.",
        ],
        realDifferentials: [
          "Clareza no processo e previsibilidade na entrega",
          "Acompanhamento próximo após a contratação",
        ],
        landingProofBlock: `Quem já trabalha com a ${brand.brand_name} destaca a clareza no atendimento e o cumprimento rigoroso dos prazos — sem surpresas no meio do caminho.`,
        storyIdeas: [
          {
            title: "Carrossel Storytelling: o que clientes reais mais elogiam na prática",
            assetType: "hybrid_carousel",
            objective: `Transformar avaliações reais de clientes da ${brand.brand_name} em uma história de confiança sem exageros`,
          },
          {
            title: "Stories + WhatsApp: prova real que derruba o medo de contratar",
            assetType: "short_script_kit",
            objective: `Usar depoimentos reais da ${brand.brand_name} em 5 telas de Stories com convite natural para o WhatsApp`,
          },
        ],
      };
      return NextResponse.json({ result: mockRes, creditsCharged: cost });
    }

    const model = getLanguageModel(getServerEnv().MODEL_ROUTER);
    const res = await generateText({
      model,
      temperature: 0.45,
      maxOutputTokens: 1100,
      system: [
        `Você é um estrategista de Prova Social e Branding para a marca ${brand.brand_name}.`,
        "Analise os depoimentos/avaliações REAIS fornecidos pelo usuário sem inventar nenhum dado, número ou promessa absoluta (100% conforme CONAR).",
        "Responda APENAS com um objeto JSON válido no formato exato:",
        `{"realVocQuotes":["3 a 5 frases/elogios reais curtos extraídos dos depoimentos"],"realDifferentials":["2 a 4 diferenciais concretos confirmados pelos clientes"],"landingProofBlock":"1 parágrafo persuasivo e natural de prova social pronto para colar no site ou WhatsApp","storyIdeas":[{"title":"título da pauta 1","assetType":"hybrid_carousel","objective":"objetivo pronto (20-160 chars)"},{"title":"título da pauta 2","assetType":"short_script_kit","objective":"objetivo pronto (20-160 chars)"}]}`,
      ].join("\n"),
      prompt: `Avaliações e mensagens reais de clientes:\n${parsed.data.reviewsText}`,
    });

    const jsonMatch = /\{[\s\S]*\}/.exec(res.text);
    const parsedJson = jsonMatch ? (JSON.parse(jsonMatch[0]) as SocialProofResult) : null;
    if (!parsedJson || !Array.isArray(parsedJson.realVocQuotes)) {
      throw new Error("Não foi possível estruturar a análise das avaliações.");
    }

    return NextResponse.json({ result: parsedJson, creditsCharged: cost });
  } catch (err) {
    if (cost > 0) {
      await admin.rpc("consume_credits", {
        p_tenant_id: session.tenantId,
        p_delta: cost,
        p_reason: "refund_social_proof_engine",
        p_reference_id: `${chargeRef}:refund`,
      });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Falha ao analisar depoimentos." },
      { status: 500 },
    );
  }
}
