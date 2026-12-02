import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NewRunForm } from "./new-run-form";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { getServerEnv } from "@/lib/env";
import type { AssetType } from "@/types/domain";

export const metadata: Metadata = { title: "Criar conteúdo" };

const ASSET_TYPES: AssetType[] = [
  "short_script_kit",
  "typo_carousel",
  "hybrid_carousel",
  "single_creative",
  "geo_article",
  "lp_copy",
];

export default async function NewStudioRunPage({
  searchParams,
}: {
  searchParams: Promise<{
    brand?: string;
    type?: string;
    objective?: string;
    product?: string;
    slotId?: string;
    formatLabel?: string;
  }>;
}) {
  const session = await getSessionContext();
  if (!session) redirect("/login");

  const params = await searchParams;
  const supabase = await createSupabaseServerClient();

  const [brandsQuery, chunksQuery] = await Promise.all([
    supabase
      .from("brand_profiles")
      .select("id, brand_name, icp_description, tone_of_voice, entity_facts")
      .eq("tenant_id", session.tenantId)
      .order("created_at", { ascending: true }),
    supabase
      .from("knowledge_chunks")
      .select("brand_id, content")
      .eq("tenant_id", session.tenantId)
      .eq("source_type", "brand_doc")
      .order("created_at", { ascending: false })
      .limit(24),
  ]);

  const highlightsByBrand = new Map<string, string[]>();
  for (const row of (chunksQuery.data ?? []) as { brand_id: string; content: string }[]) {
    const list = highlightsByBrand.get(row.brand_id) ?? [];
    if (list.length < 4 && row.content.trim().length > 16) {
      list.push(row.content.trim());
      highlightsByBrand.set(row.brand_id, list);
    }
  }

  const brands = ((brandsQuery.data ?? []) as {
    id: string;
    brand_name: string;
    icp_description?: string | null;
    tone_of_voice?: import("@/types/domain").ToneOfVoice | null;
    entity_facts?: { claim: string }[];
  }[]).map((brand) => ({
    ...brand,
    knowledge_highlights: highlightsByBrand.get(brand.id) ?? [],
  }));

  if (brands.length === 0) {
    redirect("/onboarding");
  }

  const tenant = await supabase
    .from("tenants")
    .select("credit_balance")
    .eq("id", session.tenantId)
    .single<{ credit_balance: number }>();

  const assetType =
    params.type && ASSET_TYPES.includes(params.type as AssetType)
      ? (params.type as AssetType)
      : undefined;

  const defaultBrandId =
    params.brand && brands.some((brand) => brand.id === params.brand) ? params.brand : brands[0]?.id;

  let pendingSlot: {
    id: string;
    title: string;
    scheduledFor: string;
    channel: string;
  } | null = null;
  let slotFallbackObjective: string | undefined;

  if (params.slotId && /^[0-9a-f-]{36}$/i.test(params.slotId)) {
    const { data: slotRow } = await supabase
      .from("campaigns_and_assets")
      .select("id, title, thread_id, content_payload")
      .eq("id", params.slotId)
      .eq("tenant_id", session.tenantId)
      .maybeSingle<{
        id: string;
        title: string;
        thread_id: string;
        content_payload: Record<string, unknown> | null;
      }>();

    const rawSched = slotRow?.content_payload?._schedule as
      | { scheduledFor?: string; channel?: string }
      | undefined;
    const rawPlanner = slotRow?.content_payload?._plannerSlot as
      | { objective?: string; hook?: string }
      | undefined;

    if (slotRow && slotRow.thread_id.startsWith("planner-slot-") && rawSched?.scheduledFor) {
      pendingSlot = {
        id: slotRow.id,
        title: slotRow.title,
        scheduledFor: rawSched.scheduledFor,
        channel: rawSched.channel ?? "Instagram Feed",
      };
      slotFallbackObjective = [
        `Tema do dia: "${slotRow.title}"`,
        rawPlanner?.objective ?? "",
        rawPlanner?.hook ? `Gancho sugerido: "${rawPlanner.hook}"` : "",
      ]
        .filter(Boolean)
        .join(" — ")
        .slice(0, 380);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        title="Criar conteúdo"
        description="Escolha o formato e informe sua ideia. O contexto da marca entra automaticamente."
      />
      <NewRunForm
        brands={brands}
        defaultBrandId={defaultBrandId}
        defaultAssetType={assetType}
        defaultFormatLabel={params.formatLabel}
        defaultObjective={params.objective || slotFallbackObjective}
        defaultProduct={params.product}
        pendingSlot={pendingSlot}
        creditBalance={tenant.data?.credit_balance ?? 0}
        mockMode={getServerEnv().LLM_PROVIDER_MODE === "mock"}
      />
    </div>
  );
}
