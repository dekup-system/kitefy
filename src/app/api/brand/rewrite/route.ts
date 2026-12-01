import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { generateText } from "ai";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv, isMockMode } from "@/lib/env";
import { getLanguageModel } from "@/lib/ai/models";
import { buildToneVectorDirective } from "@/lib/ai/marketing-knowledge";
import { buildPreGenerationConarDirective } from "@/lib/compliance/pre-flight";
import type { ToneOfVoice } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  brandId: z.string().uuid(),
  channel: z
    .enum(["whatsapp", "email", "bio", "proposta", "legenda"])
    .default("whatsapp"),
  rawText: z.string().trim().min(10, "Cole um texto com pelo menos 10 caracteres.").max(2500),
});

const CHANNEL_GUIDANCE: Record<string, string> = {
  whatsapp: "Mensagem de WhatsApp comercial: natural, calorosa, direta, parágrafos curtos e sem parecer robô.",
  email: "E-mail profissional: assunto claro, abertura direta, corpo escaneável e fechamento objetivo.",
  bio: "Bio / perfil de rede social: ultra concisa, proposta única de valor clara e chamada simples.",
  proposta: "Trecho de proposta comercial / apresentação: autoridade, clareza de entregáveis e segurança.",
  legenda: "Legenda para post: primeiros 125 caracteres fortes, ritmo fluido e chamada natural.",
};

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
  const chargeRef = `brand_voice_rewrite:${randomUUID()}`;
  const admin = createSupabaseAdminClient();

  if (cost > 0) {
    const { error: debitErr } = await admin.rpc("consume_credits", {
      p_tenant_id: session.tenantId,
      p_delta: -cost,
      p_reason: "brand_voice_rewrite",
      p_reference_id: chargeRef,
    });
    if (debitErr) {
      return NextResponse.json(
        { error: "Créditos insuficientes para reescrever este texto (custo: 1 crédito)." },
        { status: 402 },
      );
    }
  }

  try {
    if (isMockMode()) {
      return NextResponse.json({
        rewritten: `[Na voz de ${brand.brand_name}]\n\n${parsed.data.rawText}\n\n(Texto ajustado para ${CHANNEL_GUIDANCE[parsed.data.channel]} com diretrizes CONAR.)`,
        creditsCharged: cost,
      });
    }

    const tone = brand.tone_of_voice ?? {};
    const toneVector = buildToneVectorDirective(tone);
    const conar = buildPreGenerationConarDirective({
      objective: parsed.data.rawText.slice(0, 200),
      productInput: brand.brand_name,
      brandName: brand.brand_name,
      icpDescription: brand.icp_description,
    });

    const model = getLanguageModel(getServerEnv().MODEL_ROUTER);
    const result = await generateText({
      model,
      temperature: 0.55,
      maxOutputTokens: 900,
      system: [
        `Você é o editor de voz da marca ${brand.brand_name}.`,
        `Reescreva o texto enviado pelo usuário preservando 100% da intenção original, mas elevando clareza, naturalidade em PT-BR e total aderência à identidade da marca.`,
        `Tom de voz: ${tone.archetype ?? "consultivo e claro"}; descritores: ${(tone.descriptors ?? []).join(", ") || "direto, confiável"}; evitar: ${(tone.avoid ?? []).join(", ") || "clichês genéricos"}.`,
        toneVector ? `DNA da marca: ${toneVector}` : "",
        `Canal de destino: ${CHANNEL_GUIDANCE[parsed.data.channel]}`,
        `Conformidade CONAR: ${conar}`,
        "Responda APENAS com o texto reescrito pronto para copiar e colar, sem títulos extras, sem aspas em volta e sem símbolos de Markdown.",
      ]
        .filter(Boolean)
        .join("\n"),
      prompt: parsed.data.rawText,
    });

    return NextResponse.json({
      rewritten: result.text.trim(),
      creditsCharged: cost,
    });
  } catch (err) {
    if (cost > 0) {
      await admin.rpc("consume_credits", {
        p_tenant_id: session.tenantId,
        p_delta: cost,
        p_reason: "refund_brand_voice_rewrite",
        p_reference_id: `${chargeRef}:refund`,
      });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Falha ao reescrever o texto." },
      { status: 500 },
    );
  }
}
