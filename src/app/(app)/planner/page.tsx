import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { PlannerClient } from "./planner-client";

export const metadata: Metadata = { title: "Planejador 30 Dias & Campanha 360°" };

export default async function PlannerPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("brand_profiles")
    .select("id, brand_name")
    .eq("tenant_id", session.tenantId)
    .order("created_at", { ascending: true });

  const brands = (data ?? []) as { id: string; brand_name: string }[];
  if (brands.length === 0) redirect("/onboarding");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Planejador Editorial & Campanha 360°"
        description="Acabe com a folha em branco: gere o plano estratégico de 30 dias por funil ou multiplique 1 ideia em uma campanha semanal completa."
      />
      <PlannerClient brands={brands} />
    </div>
  );
}
