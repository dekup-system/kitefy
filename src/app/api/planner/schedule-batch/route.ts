import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient, getSessionContext } from "@/lib/supabase/server";
import type { AssetScheduleMeta } from "@/lib/schedule/actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TYPES = [
  "short_script_kit",
  "typo_carousel",
  "hybrid_carousel",
  "single_creative",
  "geo_article",
  "lp_copy",
] as const;

const itemSchema = z.object({
  week: z.number().int().min(1).max(4),
  funnelStage: z.string().trim().min(1).max(40),
  assetType: z.enum(ALLOWED_TYPES),
  formatLabel: z.string().trim().min(1).max(60),
  title: z.string().trim().min(2).max(180),
  hook: z.string().trim().max(260),
  objective: z.string().trim().min(4).max(300),
});

const bodySchema = z.object({
  brandId: z.string().uuid(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inicial inválida.")
    .optional(),
  preferredTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Horário inválido.")
    .default("10:00"),
  items: z.array(itemSchema).min(1).max(16),
});

function nextMondayYmd(): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = d.getDay(); // 0=Sun..6=Sat
  const daysUntilMonday = day === 0 ? 1 : day === 1 ? 0 : 8 - day;
  d.setDate(d.getDate() + daysUntilMonday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function addDaysYmd(baseYmd: string, deltaDays: number): string {
  const [y = 2026, m = 1, d = 1] = baseYmd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function channelForAssetType(assetType: string, formatLabel: string): string {
  const lower = formatLabel.toLowerCase();
  if (lower.includes("stories") || lower.includes("zap")) return "Instagram Stories + WhatsApp";
  if (assetType === "short_script_kit") return "Instagram Reels / TikTok";
  if (assetType === "geo_article") return "Blog / Google GEO";
  if (assetType === "lp_copy") return "Site / Landing Page";
  return "Instagram Feed";
}

/**
 * Envia as pautas do Planejador Editorial 30 Dias direto para a grade `/schedule`
 * (sem custo de créditos), ativando os lembretes automáticos 30 min antes.
 */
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
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos para agendamento." },
      { status: 422 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: brand } = await supabase
    .from("brand_profiles")
    .select("id")
    .eq("id", parsed.data.brandId)
    .eq("tenant_id", session.tenantId)
    .maybeSingle<{ id: string }>();

  if (!brand) return NextResponse.json({ error: "Marca não encontrada." }, { status: 404 });

  const baseDate = parsed.data.startDate ?? nextMondayYmd();
  const preferredTime = parsed.data.preferredTime;

  // Distribui cada semana em Seg (+0), Qua (+2), Sex (+4)
  const slotOffsetsByWeek = [0, 2, 4, 1, 3, 5];
  const weekCounters = new Map<number, number>();

  const rows = parsed.data.items.map((item) => {
    const idxInWeek = weekCounters.get(item.week) ?? 0;
    weekCounters.set(item.week, idxInWeek + 1);
    const dayOffset = (item.week - 1) * 7 + (slotOffsetsByWeek[idxInWeek % slotOffsetsByWeek.length] ?? 0);
    const dateYmd = addDaysYmd(baseDate, dayOffset);
    const channel = channelForAssetType(item.assetType, item.formatLabel);

    const schedule: AssetScheduleMeta = {
      scheduledFor: `${dateYmd}T${preferredTime}`,
      channel,
      reminderEmail: session.user.email ?? null,
      emailReminderSentAt: null,
      whatsappPhone: null,
      note: item.hook,
    };

    return {
      tenant_id: session.tenantId,
      brand_id: brand.id,
      thread_id: `planner-slot-${randomUUID()}`,
      asset_type: item.assetType,
      status: "draft" as const,
      title: item.title.slice(0, 195),
      credits_charged: 0,
      has_ai_imagery: false,
      content_payload: {
        _schedule: schedule,
        _plannerSlot: {
          brandId: brand.id,
          assetType: item.assetType,
          funnelStage: item.funnelStage,
          formatLabel: item.formatLabel,
          hook: item.hook,
          objective: item.objective,
        },
      },
    };
  });

  const { error: insertErr } = await supabase.from("campaigns_and_assets").insert(rows);
  if (insertErr) {
    return NextResponse.json(
      { error: `Não foi possível enviar as pautas para a agenda: ${insertErr.message}` },
      { status: 500 },
    );
  }

  revalidatePath("/schedule");
  return NextResponse.json({
    scheduledCount: rows.length,
    startDate: baseDate,
    preferredTime,
  });
}
