import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Palette, Users } from "lucide-react";
import { BrandForm } from "./brand-form";
import { BrandCreateForm } from "./brand-create-form";
import { BrandLogoForm } from "./brand-logo-form";
import { BrandDeleteForm } from "./brand-delete-form";
import { BrandFactsCard } from "./brand-facts-card";
import { AudienceStudyCard } from "./audience-study-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { signBrandLogo } from "@/lib/brand/logo-storage";
import { PLANS } from "@/lib/pricing";
import type { BrandProfileRow } from "@/types/domain";

export const metadata: Metadata = { title: "Marcas e Personas" };

export default async function BrandSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string; tab?: string }>;
}) {
  const session = await getSessionContext();
  if (!session) redirect("/login");

  const params = await searchParams;
  const initialTab = params.tab === "publico" ? "publico" : "marca";
  const supabase = await createSupabaseServerClient();

  const brandsQuery = await supabase
    .from("brand_profiles")
    .select("*")
    .eq("tenant_id", session.tenantId)
    .order("created_at", { ascending: true });

  const brands = (brandsQuery.data ?? []) as BrandProfileRow[];
  const selected = brands.find((brand) => brand.id === params.brand) ?? brands[0];
  const plan = PLANS[session.planTier];

  const logoPath = selected?.visual_tokens?.logo_path ?? null;
  const logoUrl = logoPath ? await signBrandLogo(logoPath) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Marcas e Personas"
        description="Gerencie separadamente a identidade da sua marca e o estudo do seu público-alvo. Tudo é cruzado automaticamente antes de gerar cada conteúdo."
      />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Suas marcas ({brands.length} de {plan.maxBrands} no plano {plan.name})</CardTitle>
          <CardDescription>
            Cada marca possui cores, logomarca, ofertas e público-alvo independentes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {brands.length > 1 ? (
            <nav aria-label="Selecionar marca" className="flex flex-wrap gap-2">
              {brands.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/settings/brand?brand=${brand.id}&tab=${initialTab}`}
                  aria-current={brand.id === selected?.id ? "page" : undefined}
                  className={`inline-flex h-8 items-center rounded-full border px-3 text-sm transition-colors ${
                    brand.id === selected?.id
                      ? "border-brand-navy bg-brand-navy font-medium text-white"
                      : "border-border bg-card hover:bg-accent/50"
                  }`}
                >
                  {brand.brand_name}
                </Link>
              ))}
            </nav>
          ) : null}

          <BrandCreateForm
            brandCount={brands.length}
            maxBrands={plan.maxBrands}
            planName={plan.name}
          />
        </CardContent>
      </Card>

      {brands.length === 0 ? (
        <EmptyState
          title="Nenhuma marca cadastrada"
          description="Crie a primeira marca em menos de um minuto."
          action={
            <Link href="/onboarding" className="text-sm underline underline-offset-4">
              Configurar primeira marca
            </Link>
          }
        />
      ) : selected ? (
        <Tabs key={`tabs-${selected.id}`} defaultValue={initialTab} className="space-y-5">
          <TabsList className="grid h-auto w-full grid-cols-2 p-1">
            <TabsTrigger value="marca" className="gap-1.5 py-2 text-xs sm:text-sm">
              <Palette className="size-4 shrink-0 text-brand-signal" aria-hidden="true" />
              Identidade e Marca
            </TabsTrigger>
            <TabsTrigger value="publico" className="gap-1.5 py-2 text-xs sm:text-sm">
              <Users className="size-4 shrink-0 text-brand-signal" aria-hidden="true" />
              Público-Alvo e Personas
            </TabsTrigger>
          </TabsList>

          {/* ABA 1: O QUE É DA MARCA */}
          <TabsContent value="marca" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Identidade visual, voz e ofertas · {selected.brand_name}</CardTitle>
                <CardDescription>
                  Logomarca, paleta de cores, tom de conversa, posicionamento e catálogo de ofertas.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <BrandLogoForm
                  key={`logo-${selected.id}`}
                  brandId={selected.id}
                  brandName={selected.brand_name}
                  logoUrl={logoUrl}
                  hasLogo={Boolean(logoPath)}
                />
                <BrandForm key={`form-brand-${selected.id}`} brand={selected} section="brand" />
              </CardContent>
            </Card>

            <BrandFactsCard
              key={`facts-${selected.id}`}
              brandId={selected.id}
              facts={selected.entity_facts ?? []}
            />

            <Card className="border-destructive/25">
              <CardContent className="pt-6">
                <BrandDeleteForm
                  key={`delete-${selected.id}`}
                  brandId={selected.id}
                  brandName={selected.brand_name}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* ABA 2: O QUE TEM RELAÇÃO COM O PÚBLICO-ALVO */}
          <TabsContent value="publico" className="space-y-6">
            <AudienceStudyCard key={`audience-${selected.id}`} brand={selected} />

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Perfil do cliente, dores e objeções · {selected.brand_name}</CardTitle>
                <CardDescription>
                  Complemente como seu cliente fala, o que busca resolver e o que costuma travar a compra.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BrandForm key={`form-audience-${selected.id}`} brand={selected} section="audience" />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  );
}
