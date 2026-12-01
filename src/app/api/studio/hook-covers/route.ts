import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { generateText } from "ai";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv, isMockMode } from "@/lib/env";
import { getLanguageModel } from "@/lib/ai/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  assetId: z.string().uuid(),
  currentTitle: z.string().trim().min(3).max(200),
  currentBody: z.string().trim().max(400).optional(),
});

export interface BehavioralCoverVariant {
  bias: "Aversão à Perda" | "Lacuna de Curiosidade" | "Especificidade & Prova";
  author: string;
  title: string;
  body: string;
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
    return NextResponse.json({ error: "Dados da capa inválidos." }, { status: 422 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: asset } = await supabase
    .from("campaigns_and_assets")
    .select("id, brand_id, brand_profiles!inner(brand_name)")
    .eq("id", parsed.data.assetId)
    .eq("tenant_id", session.tenantId)
    .maybeSingle<{ id: string; brand_id: string; brand_profiles: { brand_name: string } }>();

  if (!asset) return NextResponse.json({ error: "Conteúdo não encontrado." }, { status: 404 });

  const cost = session.isPlatformAdmin ? 0 : 1;
  const chargeRef = `hook_covers_ab:${randomUUID()}`;
  const admin = createSupabaseAdminClient();

  if (cost > 0) {
    const { error: debitErr } = await admin.rpc("consume_credits", {
      p_tenant_id: session.tenantId,
      p_delta: -cost,
      p_reason: "hook_covers_ab",
      p_reference_id: chargeRef,
    });
    if (debitErr) {
      return NextResponse.json(
        { error: "Créditos insuficientes para gerar 3 capas A/B (custo: 1 crédito)." },
        { status: 402 },
      );
    }
  }

  try {
    if (isMockMode()) {
      const variants: BehavioralCoverVariant[] = [
        {
          bias: "Aversão à Perda",
          author: "Daniel Kahneman",
          title: `O custo oculto de ignorar ${parsed.data.currentTitle.slice(0, 32)}`,
          body: "Veja o que trava seus resultados todos os meses sem você notar.",
        },
        {
          bias: "Lacuna de Curiosidade",
          author: "George Loewenstein",
          title: "O detalhe que muda tudo antes da decisão do cliente",
          body: "A maioria pula exatamente a etapa que gera mais confiança.",
        },
        {
          bias: "Especificidade & Prova",
          author: "David Ogilvy",
          title: "Método claro em 3 passos práticos — sem improviso",
          body: "Como aplicar hoje com previsibilidade e critério real.",
        },
      ];
      return NextResponse.json({ variants, creditsCharged: cost });
    }

    const model = getLanguageModel(getServerEnv().MODEL_ROUTER);
    const res = await generateText({
      model,
      temperature: 0.78,
      maxOutputTokens: 700,
      system: [
        `Você é um especialista em Ciência Comportamental e Copywriting para a marca ${asset.brand_profiles.brand_name}.`,
        "Crie 3 variações de Capa (Slide 1) para teste A/B aplicando 3 vieses científicos distintos, sem promessas absolutas (CONAR) e com títulos curtos (máx. 8 palavras) + apoio curto (12 a 22 palavras).",
        "Responda APENAS com JSON válido:",
        `{"variants":[{"bias":"Aversão à Perda","author":"Daniel Kahneman","title":"...","body":"..."},{"bias":"Lacuna de Curiosidade","author":"George Loewenstein","title":"...","body":"..."},{"bias":"Especificidade & Prova","author":"David Ogilvy","title":"...","body":"..."}]}`,
      ].join("\n"),
      prompt: `Capa atual:\nTítulo: ${parsed.data.currentTitle}\nTexto: ${parsed.data.currentBody ?? ""}`,
    });

    const match = /\{[\s\S]*\}/.exec(res.text);
    const parsedJson = match ? (JSON.parse(match[0]) as { variants?: BehavioralCoverVariant[] }) : null;
    if (!parsedJson?.variants || parsedJson.variants.length < 3) {
      throw new Error("Não foi possível gerar as 3 variações de capa.");
    }

    return NextResponse.json({ variants: parsedJson.variants.slice(0, 3), creditsCharged: cost });
  } catch (err) {
    if (cost > 0) {
      await admin.rpc("consume_credits", {
        p_tenant_id: session.tenantId,
        p_delta: cost,
        p_reason: "refund_hook_covers_ab",
        p_reference_id: `${chargeRef}:refund`,
      });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Falha ao gerar capas A/B." },
      { status: 500 },
    );
  }
}
