import type { SupabaseClient } from "@supabase/supabase-js";
import type { MonthlyPlanItem } from "@/app/api/planner/monthly/route";
import type { Campaign360Result } from "@/app/api/planner/campaign360/route";
import type { GeoVisibilityReport } from "@/app/api/geo/visibility/route";

export interface SavedEditorialPlan {
  id: string;
  brandId: string;
  month: string;
  focus: string | null;
  items: MonthlyPlanItem[];
  savedAt: string;
}

export interface SavedCampaign360 {
  id: string;
  brandId: string;
  idea: string;
  result: Campaign360Result;
  savedAt: string;
}

export interface SavedGeoSnapshot {
  id: string;
  brandId: string;
  queries: string[];
  report: GeoVisibilityReport;
  savedAt: string;
}

interface ChunkRow {
  id: string;
  brand_id: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export async function saveEditorialPlanHistory(
  supabase: SupabaseClient,
  input: {
    tenantId: string;
    brandId: string;
    month: string;
    focus?: string | null;
    items: MonthlyPlanItem[];
  },
): Promise<SavedEditorialPlan | null> {
  const savedAt = new Date().toISOString();
  const content = `Plano editorial 30 dias (${input.month}): ${input.items
    .map((i) => i.title)
    .slice(0, 6)
    .join(" | ")}`;

  const { data, error } = await supabase
    .from("knowledge_chunks")
    .insert({
      tenant_id: input.tenantId,
      brand_id: input.brandId,
      source_type: "serp_insight",
      content,
      embedding: null,
      metadata: {
        kind: "editorial_plan_30d",
        month: input.month,
        focus: input.focus ?? null,
        items: input.items,
        savedAt,
      },
    })
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error || !data) return null;
  return {
    id: data.id,
    brandId: input.brandId,
    month: input.month,
    focus: input.focus ?? null,
    items: input.items,
    savedAt,
  };
}

export async function listEditorialPlanHistory(
  supabase: SupabaseClient,
  tenantId: string,
  limit = 12,
): Promise<SavedEditorialPlan[]> {
  const { data } = await supabase
    .from("knowledge_chunks")
    .select("id, brand_id, metadata, created_at")
    .eq("tenant_id", tenantId)
    .eq("source_type", "serp_insight")
    .filter("metadata->>kind", "eq", "editorial_plan_30d")
    .order("created_at", { ascending: false })
    .limit(limit);

  const out: SavedEditorialPlan[] = [];
  for (const row of (data ?? []) as ChunkRow[]) {
    const meta = row.metadata ?? {};
    const items = Array.isArray(meta.items) ? (meta.items as MonthlyPlanItem[]) : [];
    if (items.length === 0) continue;
    out.push({
      id: row.id,
      brandId: row.brand_id,
      month: typeof meta.month === "string" ? meta.month : "Plano 30 dias",
      focus: typeof meta.focus === "string" ? meta.focus : null,
      items,
      savedAt: typeof meta.savedAt === "string" ? meta.savedAt : row.created_at,
    });
  }
  return out;
}

export async function saveCampaign360History(
  supabase: SupabaseClient,
  input: {
    tenantId: string;
    brandId: string;
    idea: string;
    result: Campaign360Result;
  },
): Promise<SavedCampaign360 | null> {
  const savedAt = new Date().toISOString();
  const content = `Campanha 360° (${input.result.themeTitle}): ${input.idea}`;

  const { data, error } = await supabase
    .from("knowledge_chunks")
    .insert({
      tenant_id: input.tenantId,
      brand_id: input.brandId,
      source_type: "serp_insight",
      content,
      embedding: null,
      metadata: {
        kind: "campaign_360",
        idea: input.idea,
        result: input.result,
        savedAt,
      },
    })
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error || !data) return null;
  return {
    id: data.id,
    brandId: input.brandId,
    idea: input.idea,
    result: input.result,
    savedAt,
  };
}

export async function listCampaign360History(
  supabase: SupabaseClient,
  tenantId: string,
  limit = 12,
): Promise<SavedCampaign360[]> {
  const { data } = await supabase
    .from("knowledge_chunks")
    .select("id, brand_id, metadata, created_at")
    .eq("tenant_id", tenantId)
    .eq("source_type", "serp_insight")
    .filter("metadata->>kind", "eq", "campaign_360")
    .order("created_at", { ascending: false })
    .limit(limit);

  const out: SavedCampaign360[] = [];
  for (const row of (data ?? []) as ChunkRow[]) {
    const meta = row.metadata ?? {};
    const result = meta.result as Campaign360Result | undefined;
    if (!result?.pieces?.length) continue;
    out.push({
      id: row.id,
      brandId: row.brand_id,
      idea: typeof meta.idea === "string" ? meta.idea : result.themeTitle,
      result,
      savedAt: typeof meta.savedAt === "string" ? meta.savedAt : row.created_at,
    });
  }
  return out;
}

export async function saveGeoVisibilitySnapshot(
  supabase: SupabaseClient,
  input: {
    tenantId: string;
    brandId: string;
    queries: string[];
    report: GeoVisibilityReport;
  },
): Promise<SavedGeoSnapshot | null> {
  const savedAt = new Date().toISOString();
  const content = `Auditoria GEO Score ${input.report.score}/100: ${input.queries.join(" | ")}`;

  const { data, error } = await supabase
    .from("knowledge_chunks")
    .insert({
      tenant_id: input.tenantId,
      brand_id: input.brandId,
      source_type: "serp_insight",
      content,
      embedding: null,
      performance_score: Number((Math.min(100, Math.max(0, input.report.score)) / 100).toFixed(4)),
      metadata: {
        kind: "geo_visibility_snapshot",
        queries: input.queries,
        report: input.report,
        savedAt,
      },
    })
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error || !data) return null;
  return {
    id: data.id,
    brandId: input.brandId,
    queries: input.queries,
    report: input.report,
    savedAt,
  };
}

export async function listGeoVisibilityHistory(
  supabase: SupabaseClient,
  tenantId: string,
  brandId: string,
  limit = 12,
): Promise<SavedGeoSnapshot[]> {
  const { data } = await supabase
    .from("knowledge_chunks")
    .select("id, brand_id, metadata, created_at")
    .eq("tenant_id", tenantId)
    .eq("brand_id", brandId)
    .eq("source_type", "serp_insight")
    .filter("metadata->>kind", "eq", "geo_visibility_snapshot")
    .order("created_at", { ascending: false })
    .limit(limit);

  const out: SavedGeoSnapshot[] = [];
  for (const row of (data ?? []) as ChunkRow[]) {
    const meta = row.metadata ?? {};
    const report = meta.report as GeoVisibilityReport | undefined;
    if (!report || typeof report.score !== "number") continue;
    out.push({
      id: row.id,
      brandId: row.brand_id,
      queries: Array.isArray(meta.queries) ? (meta.queries as string[]) : [],
      report,
      savedAt: typeof meta.savedAt === "string" ? meta.savedAt : row.created_at,
    });
  }
  return out;
}
