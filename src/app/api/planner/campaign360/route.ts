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
import { saveCampaign360History } from "@/lib/planner/history";
import type { ToneOfVoice } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  brandId: z.string().uuid(),
  campaignIdea: z
    .string()
    .trim()
    .min(10, "Descreva a ideia ou oferta central da semana (mín. 10 caracteres).")
    .max(300),
});

export interface Campaign360Result {
  themeTitle: string;
  narrativeThread: string;
  pieces: {
    channel: string;
    assetType: "hybrid_carousel" | "short_script_kit" | "single_creative";
    title: string;
    angle: string;
    objective: string;
  }[];
  whatsappMessage: string;
  emailSubject: string;
  emailBody: string;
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

  if (!brand) return NextResponse.json({ error: "Marca não encontrada." }, { status: 404 });

  const cost = session.isPlatformAdmin ? 0 : CREDIT_COSTS.campaign_360;
  const chargeRef = `campaign_360:${randomUUID()}`;
  const admin = createSupabaseAdminClient();

  if (cost > 0) {
    const { error: debitErr } = await admin.rpc("consume_credits", {
      p_tenant_id: session.tenantId,
      p_delta: -cost,
      p_reason: "campaign_360",
      p_reference_id: chargeRef,
    });
    if (debitErr) {
      return NextResponse.json(
        { error: `Créditos insuficientes para gerar a Campanha 360° (custo: ${CREDIT_COSTS.campaign_360} créditos).` },
        { status: 402 },
      );
    }
  }

  try {
    if (isMockMode()) {
      const mock: Campaign360Result = {
        themeTitle: `Campanha da Semana — ${brand.brand_name}`,
        narrativeThread: `Fio condutor único conectando atenção, prova prática e convite direto sobre: ${parsed.data.campaignIdea}`,
        pieces: [
          { channel: "Carrossel Storytelling", assetType: "hybrid_carousel", title: "A história por trás da mudança", angle: "Brand Storytelling", objective: `Carrossel Storytelling sobre: ${parsed.data.campaignIdea}` },
          { channel: "Reels / TikTok (30–60s)", assetType: "short_script_kit", title: "O erro silencioso que trava resultados", angle: "Quebra de padrão", objective: `Roteiro curto sobre: ${parsed.data.campaignIdea}` },
          { channel: "Post Único de Oferta", assetType: "single_creative", title: "Próximo passo claro", angle: "Benefício direto", objective: `Post único destacando: ${parsed.data.campaignIdea}` },
        ],
        whatsappMessage: `Olá! Esta semana na ${brand.brand_name} preparamos algo especial sobre ${parsed.data.campaignIdea}. Quer que eu te explique em 2 minutos como funciona para o seu caso?`,
        emailSubject: `Um caminho mais simples para ${parsed.data.campaignIdea.slice(0, 50)}`,
        emailBody: `Olá,\n\nMuita gente adia resolver ${parsed.data.campaignIdea} por falta de clareza no processo. Na ${brand.brand_name}, estruturamos um passo a passo direto.\n\nResponda este e-mail se quiser conhecer os detalhes.`,
      };
      const saved = await saveCampaign360History(supabase, {
        tenantId: session.tenantId,
        brandId: brand.id,
        idea: parsed.data.campaignIdea,
        result: mock,
      });
      return NextResponse.json({
        id: saved?.id ?? null,
        savedAt: saved?.savedAt ?? new Date().toISOString(),
        result: mock,
        creditsCharged: cost,
      });
    }

    const toneVector = buildToneVectorDirective(brand.tone_of_voice ?? {});
    const model = getLanguageModel(getServerEnv().MODEL_ROUTER);
    const res = await generateText({
      model,
      temperature: 0.7,
      maxOutputTokens: 1500,
      system: [
        `Você é o diretor de campanhas da marca ${brand.brand_name}.`,
        "Transforme 1 ideia central em uma Campanha 360° coesa (mesmo fio narrativo, sem promessas absolutas — CONAR).",
        toneVector ? `Contexto da marca: ${toneVector}` : "",
        "Responda APENAS com JSON válido no formato:",
        `{"themeTitle":"nome curto da campanha","narrativeThread":"fio condutor em 1 frase","pieces":[{"channel":"Carrossel Storytelling","assetType":"hybrid_carousel","title":"título","angle":"ângulo","objective":"objetivo pronto (25-180 chars)"},{"channel":"Roteiro Reels / TikTok","assetType":"short_script_kit","title":"título","angle":"ângulo","objective":"objetivo pronto"},{"channel":"Post Único de Conversão","assetType":"single_creative","title":"título","angle":"ângulo","objective":"objetivo pronto"}],"whatsappMessage":"mensagem pronta natural para WhatsApp","emailSubject":"assunto curto","emailBody":"corpo limpo de e-mail em PT-BR"}`,
      ]
        .filter(Boolean)
        .join("\n"),
      prompt: `Ideia / oferta central da semana: ${parsed.data.campaignIdea}`,
    });

    const match = /\{[\s\S]*\}/.exec(res.text);
    const parsedJson = match ? (JSON.parse(match[0]) as Campaign360Result) : null;
    if (!parsedJson?.pieces?.length) {
      throw new Error("Não foi possível montar a campanha 360°.");
    }

    const saved = await saveCampaign360History(supabase, {
      tenantId: session.tenantId,
      brandId: brand.id,
      idea: parsed.data.campaignIdea,
      result: parsedJson,
    });

    return NextResponse.json({
      id: saved?.id ?? null,
      savedAt: saved?.savedAt ?? new Date().toISOString(),
      result: parsedJson,
      creditsCharged: cost,
    });
  } catch (err) {
    if (cost > 0) {
      await admin.rpc("consume_credits", {
        p_tenant_id: session.tenantId,
        p_delta: cost,
        p_reason: "refund_campaign_360",
        p_reference_id: `${chargeRef}:refund`,
      });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Falha ao gerar campanha 360°." },
      { status: 500 },
    );
  }
}
