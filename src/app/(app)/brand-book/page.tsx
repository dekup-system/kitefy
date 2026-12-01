import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { CopyButton } from "@/components/ui/copy-button";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { signVisualPaths } from "@/lib/agent/visual-adapter";
import {
  BrandVoiceRewriterCard,
  PrintBrandBookButton,
  SocialProofEngineCard,
} from "./brand-book-actions";
import type { EntityFact, ToneOfVoice, VisualTokens } from "@/types/domain";

export const metadata: Metadata = { title: "Brand Book Vivo" };

interface BrandBookRow {
  id: string;
  brand_name: string;
  website_url: string | null;
  icp_description: string | null;
  tone_of_voice: ToneOfVoice | null;
  visual_tokens: VisualTokens | null;
  entity_facts: EntityFact[] | null;
}

export default async function BrandBookPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string }>;
}) {
  const session = await getSessionContext();
  if (!session) redirect("/login");

  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: brandsData } = await supabase
    .from("brand_profiles")
    .select("id, brand_name, website_url, icp_description, tone_of_voice, visual_tokens, entity_facts")
    .eq("tenant_id", session.tenantId)
    .order("created_at", { ascending: true });

  const brands = (brandsData ?? []) as BrandBookRow[];
  if (brands.length === 0) redirect("/onboarding");

  const active = brands.find((b) => b.id === params.brand) ?? brands[0]!;
  const tone = active.tone_of_voice ?? {};
  const tokens = active.visual_tokens ?? {};
  const facts = Array.isArray(active.entity_facts) ? active.entity_facts : [];
  const personas = tone.audience_study?.personas ?? [];

  const logoPath = tokens.logo_path?.trim() || "";
  const logoUrls = logoPath ? await signVisualPaths([logoPath]).catch(() => []) : [];
  const logoUrl = logoUrls[0] ?? null;

  const paletteSwatches = [
    { label: "Cor Primária", hex: tokens.primary || "#181331" },
    { label: "Cor de Destaque", hex: tokens.accent || "#FD3E01" },
    ...(tokens.secondary ? [{ label: "Cor Secundária", hex: tokens.secondary }] : []),
    { label: "Fundo Claro", hex: tokens.background || "#FFFFFF" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="print:hidden">
        <PageHeader
          title="Brand Book Vivo & Voz da Marca"
          description="Manual apresentável da marca em PDF, revisor de textos na voz oficial e motor de prova social com avaliações reais."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/settings/brand">Editar marca</Link>
              </Button>
              <PrintBrandBookButton />
            </div>
          }
        />
      </div>

      {brands.length > 1 ? (
        <div className="flex flex-wrap gap-2 print:hidden">
          {brands.map((b) => (
            <Button
              key={b.id}
              asChild
              size="sm"
              variant={b.id === active.id ? "default" : "outline"}
            >
              <Link href={`/brand-book?brand=${b.id}`}>{b.brand_name}</Link>
            </Button>
          ))}
        </div>
      ) : null}

      {/* Documento imprimível do Manual de Marca */}
      <article className="space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-8 print:border-0 print:p-0 print:shadow-none">
        {/* Cabeçalho do Brand Book */}
        <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={`Logomarca ${active.brand_name}`}
                className="h-14 w-auto max-w-[160px] rounded-lg border border-border bg-background object-contain p-2"
              />
            ) : null}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-signal">
                Manual de Marca · Brand Book
              </p>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {active.brand_name}
              </h1>
              {active.website_url ? (
                <p className="text-xs text-muted-foreground">{active.website_url}</p>
              ) : null}
            </div>
          </div>
          {tone.target_regions && tone.target_regions.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {tone.target_regions.map((r) => (
                <Badge key={r} variant="secondary" className="text-[11px]">
                  {r}
                </Badge>
              ))}
            </div>
          ) : null}
        </header>

        {/* Paleta Cromática */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            01 · Identidade Cromática
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {paletteSwatches.map((swatch) => (
              <div
                key={swatch.label}
                className="overflow-hidden rounded-xl border border-border bg-background"
              >
                <div className="h-14 w-full" style={{ backgroundColor: swatch.hex }} />
                <div className="flex items-center justify-between gap-1 px-3 py-2">
                  <div>
                    <p className="text-xs font-medium text-foreground">{swatch.label}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{swatch.hex}</p>
                  </div>
                  <div className="print:hidden">
                    <CopyButton value={swatch.hex} label="Copiar" size="sm" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Posicionamento & Voz */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            02 · Posicionamento & Tom de Voz
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">
                  Público-alvo (ICP) & Proposta Única
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-foreground">
                <p>{active.icp_description || "Não informado."}</p>
                {tone.uvp ? (
                  <p className="border-l-2 border-brand-signal pl-3 text-xs text-muted-foreground">
                    <strong className="text-foreground">Diferencial central:</strong> {tone.uvp}
                  </p>
                ) : null}
                {tone.contrarian_thesis ? (
                  <p className="text-xs text-muted-foreground">
                    <strong className="text-foreground">Ponto de vista da marca:</strong> {tone.contrarian_thesis}
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">
                  Diretrizes de Linguagem
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <p>
                  <strong className="text-foreground">Arquétipo:</strong> {tone.archetype || "Consultivo e direto"}
                </p>
                <p>
                  <strong className="text-foreground">Usar na comunicação:</strong>{" "}
                  {(tone.descriptors ?? []).join(", ") || "clareza, objetividade e provas reais"}
                </p>
                <p>
                  <strong className="text-foreground">Evitar sempre:</strong>{" "}
                  {(tone.avoid ?? []).join(", ") || "clichês genéricos e promessas exageradas"}
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Personas */}
        {personas.length > 0 ? (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              03 · Personas & Demografia ({tone.audience_study?.ibge.regionLabel})
            </h2>
            <div className="grid gap-3 md:grid-cols-3">
              {personas.slice(0, 3).map((p) => (
                <div key={p.name} className="space-y-2 rounded-xl border border-border bg-background p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-foreground">{p.name}</p>
                    <Badge variant="outline" className="text-[10px]">
                      ABEP {p.abepClass}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">{p.ageRange} · {p.archetype}</p>
                  <p><strong className="text-foreground">Dor:</strong> {p.triedAndFailed}</p>
                  <p><strong className="text-foreground">Gatilho:</strong> {p.buyingTrigger}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Diferenciais */}
        {facts.length > 0 ? (
          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              04 · Diferenciais Próprios & Fatos Verificáveis
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {facts.map((f, i) => (
                <li
                  key={i}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
                >
                  {f.claim}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>

      {/* Ferramentas interativas de uso diário (ocultas na impressão PDF) */}
      <div className="grid gap-6 lg:grid-cols-2 print:hidden">
        <BrandVoiceRewriterCard brandId={active.id} brandName={active.brand_name} />
        <SocialProofEngineCard brandId={active.id} brandName={active.brand_name} />
      </div>
    </div>
  );
}
