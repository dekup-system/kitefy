import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeBlock } from "@/components/ui/code-block";
import { CopyButton } from "@/components/ui/copy-button";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { readStudioRun, runBelongsToTenant } from "@/lib/agent/runner";
import {
  applyComplianceFixAction,
  decideStudioRunAction,
} from "@/lib/studio/actions";
import { describeComplianceRule, suggestComplianceRewrite } from "@/lib/compliance/rewrite";
import { ScheduleAssetCard } from "./schedule-asset-card";
import { QuickFeedbackCard } from "./quick-feedback-card";
import { AssetActionBar } from "./asset-action-bar";
import { CarouselEditor } from "@/components/studio/carousel-editor/CarouselEditor";
import type { AssetScheduleMeta } from "@/lib/schedule/actions";
import type { QuickFeedbackRating } from "@/lib/telemetry/actions";
import { signVisualPaths } from "@/lib/agent/visual-adapter";
import { buildCleanCopyText } from "@/lib/export/pack";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";
import { serializeJsonLd } from "@/lib/geo/jsonld";
import { CREDIT_COSTS } from "@/lib/pricing";
import { buildPublishChecklist, computeContentScore } from "@/lib/ui/workspace-insights";
import type { AngleType, AssetType, CampaignAssetRow, ContentPayload, HookVariantRow } from "@/types/domain";

export const metadata: Metadata = { title: "Estúdio" };
export const maxDuration = 300;

const ASSET_LABEL: Record<string, string> = {
  short_script_kit: "Roteiro de Vídeo Curto (Reels / TikTok)",
  typo_carousel: "Carrossel para Instagram",
  hybrid_carousel: "Carrossel Ilustrado",
  single_creative: "Post Único para Feed",
  geo_article: "Artigo para Blog e Buscadores",
  lp_copy: "Texto de Página de Vendas",
};

const ANGLE_HUMAN_LABEL: Record<AngleType, string> = {
  vace_pattern_interrupt: "Curiosidade (Quebra de padrão)",
  contrarian_frame: "Mito vs. Verdade",
  outcome_anchored: "Foco no resultado prático",
  negative_constraint: "Erro comum a evitar",
};

function extractReadyCaption(payload: ContentPayload | null): {
  fullText: string;
  captionOnly: string;
  hashtags: string[];
  charCount: number;
  foldPreview: string;
} | null {
  if (!payload) return null;

  if (
    payload.kind === "short_script_kit" ||
    payload.kind === "typo_carousel" ||
    payload.kind === "hybrid_carousel" ||
    payload.kind === "single_creative"
  ) {
    const captionOnly = payload.caption.seo.trim();
    const hashtags = payload.caption.hashtags
      .map((tag) => tag.trim())
      .filter(Boolean)
      .map((tag) => (tag.startsWith("#") ? tag : `#${tag.replace(/^#+/, "")}`));
    const hashtagLine = hashtags.join(" ");
    const fullText = hashtagLine ? `${captionOnly}\n\n${hashtagLine}` : captionOnly;
    return {
      fullText,
      captionOnly,
      hashtags,
      charCount: fullText.length,
      foldPreview: captionOnly.slice(0, 125),
    };
  }

  return null;
}

export default async function StudioPage({
  params,
  searchParams,
}: {
  params: Promise<{ threadId: string }>;
  searchParams: Promise<{ aprovado?: string; rejeitado?: string; error?: string; erro?: string }>;
}) {
  const session = await getSessionContext();
  if (!session) notFound();

  const { threadId } = await params;
  const query = await searchParams;

  const run = await readStudioRun(threadId).catch(() => null);

  // Defesa em profundidade: o thread só é exibido para o tenant dono.
  if (run && !(await runBelongsToTenant(threadId, session.tenantId).catch(() => false))) {
    notFound();
  }

  // Fallback: ativo já aprovado/persistido no banco (sobrevive a restart ou limpeza de checkpoint).
  const supabase = await createSupabaseServerClient();
  const persisted = await supabase
    .from("campaigns_and_assets")
    .select("*")
    .eq("thread_id", threadId)
    .eq("tenant_id", session.tenantId)
    .maybeSingle<CampaignAssetRow>();

  if (!run && !persisted.data) {
    if (!process.env.SUPABASE_DB_URL) {
      return (
        <div className="mx-auto max-w-2xl space-y-6 py-12">
          <PageHeader
            title="Rascunho não disponível nesta instância"
            description="O conteúdo foi gerado, mas a conexão direta com o banco de estado não estava ativa."
          />
          <Alert variant="warning">
            <AlertTriangle className="size-4" aria-hidden="true" />
            <AlertDescription>
              Configure <code className="font-mono">SUPABASE_DB_URL</code> para manter rascunhos entre requisições.
            </AlertDescription>
          </Alert>
          <div className="flex gap-3">
            <Button asChild>
              <Link href="/studio/new">Criar novo conteúdo</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/campaigns">Ver meus conteúdos</Link>
            </Button>
          </div>
        </div>
      );
    }

    notFound();
  }

  const asset = persisted.data ?? null;

  // Último feedback rápido registrado para este ativo (Bombou / Foi bem / Fraco)
  let initialFeedbackRating: QuickFeedbackRating | null = null;
  if (asset) {
    const fbQuery = await supabase
      .from("performance_telemetry")
      .select("channel_label")
      .eq("tenant_id", session.tenantId)
      .eq("asset_id", asset.id)
      .like("channel_label", "feedback_%")
      .order("recorded_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ channel_label: string }>();
    const raw = fbQuery.data?.channel_label?.replace("feedback_", "");
    if (raw === "great" || raw === "average" || raw === "weak") {
      initialFeedbackRating = raw;
    }
  }

  // Se o ativo já foi aprovado e o checkpoint não está em memória, recupera os ganchos do banco.
  let persistedHooks: HookVariantRow[] = [];
  if (asset && (!run || run.view.hooks.length === 0)) {
    const hooksQuery = await supabase
      .from("hook_variants")
      .select("*")
      .eq("asset_id", asset.id)
      .eq("tenant_id", session.tenantId)
      .order("is_selected", { ascending: false });
    persistedHooks = (hooksQuery.data ?? []) as HookVariantRow[];
  }

  const brandBaseQuery = supabase
    .from("brand_profiles")
    .select("id, brand_name, icp_description, visual_tokens, tone_of_voice, entity_facts")
    .eq("tenant_id", session.tenantId);

  const brandQuery = await (asset?.brand_id
    ? brandBaseQuery.eq("id", asset.brand_id)
    : brandBaseQuery.order("created_at", { ascending: true }).limit(1)
  ).maybeSingle<{
    id: string;
    brand_name: string;
    icp_description: string | null;
    visual_tokens: { primary?: string; accent?: string; logo_path?: string } | null;
    tone_of_voice: {
      visual_style_preference?: string;
      niche?: string;
      style?: string;
      audience?: string;
    } | null;
    entity_facts: { claim?: string }[] | null;
  }>();

  const brandName = brandQuery.data?.brand_name ?? "Sua marca";
  const brandId = asset?.brand_id ?? brandQuery.data?.id ?? "";
  const brandPrimary = brandQuery.data?.visual_tokens?.primary ?? "#181331";
  const brandAccent = brandQuery.data?.visual_tokens?.accent ?? "#FD3E01";
  const brandLogoPath = brandQuery.data?.visual_tokens?.logo_path?.trim() || "";
  const brandVisualPref = brandQuery.data?.tone_of_voice?.visual_style_preference;
  const brandNicheContext = [
    brandQuery.data?.icp_description,
    brandQuery.data?.tone_of_voice?.niche,
    brandQuery.data?.tone_of_voice?.style,
    brandQuery.data?.tone_of_voice?.audience,
    ...(brandQuery.data?.entity_facts ?? []).map((f) => f.claim).slice(0, 4),
  ]
    .filter(Boolean)
    .join(" ");
  const visualTheme =
    brandVisualPref === "editorial_classic" ||
    brandVisualPref === "magazine_split" ||
    brandVisualPref === "dark_impact" ||
    brandVisualPref === "swiss_minimal"
      ? brandVisualPref
      : undefined;
  // Uma vez salvo no banco (`asset`), `asset.content_payload` é sempre a fonte de verdade
  // (preservando edições do Editor Visual `_editorSlides` e correções CONAR aplicadas).
  const draft = (asset?.content_payload ?? run?.view.draft ?? null) as ContentPayload | null;
  const hooks =
    run && run.view.hooks.length > 0
      ? run.view.hooks
      : persistedHooks.map((h, idx) => ({
          index: idx,
          hook_text: h.hook_text,
          angle_type: h.angle_type,
          framework: h.framework,
        }));

  const compliance = run?.view.compliance ?? null;
  const visualPaths =
    run && run.view.visualPaths.length > 0 ? run.view.visualPaths : (asset?.visual_urls ?? []);
  const rawBgPaths =
    ((draft as unknown as { _rawBgPaths?: (string | null)[] } | null)?._rawBgPaths ?? []);
  const validRawPaths = rawBgPaths.filter((p): p is string => typeof p === "string" && p.length > 0);
  const [signedUrls, signedRawList, signedLogoList] = await Promise.all([
    signVisualPaths(visualPaths).catch(() => []),
    validRawPaths.length > 0 ? signVisualPaths(validRawPaths).catch(() => []) : Promise.resolve([]),
    brandLogoPath ? signVisualPaths([brandLogoPath]).catch(() => []) : Promise.resolve([]),
  ]);
  const brandLogoUrl = signedLogoList[0] ?? null;
  const rawUrlByPath = new Map<string, string>();
  validRawPaths.forEach((p, i) => {
    if (signedRawList[i]) rawUrlByPath.set(p, signedRawList[i]!);
  });
  const rawBgUrls: (string | null)[] = rawBgPaths.map((p) => (p ? (rawUrlByPath.get(p) ?? null) : null));
  const awaiting = run?.status === "awaiting_approval" && !asset;
  const approved = Boolean(asset) || run?.status === "approved";
  const isExported = asset?.status === "exported";
  const credits =
    asset?.credits_charged ??
    run?.interrupt?.creditsCost ??
    CREDIT_COSTS[(run?.view.assetType ?? "short_script_kit") as keyof typeof CREDIT_COSTS] ??
    1;

  const cleanCopyText = draft
    ? buildCleanCopyText(draft, run?.interrupt?.title ?? asset?.title ?? "Conteúdo")
    : "";

  const readyCaption = extractReadyCaption(draft);
  const jsonLdText = asset?.json_ld ? serializeJsonLd(asset.json_ld) : null;
  const resolvedAssetType = (run?.view.assetType ?? asset?.asset_type ?? "short_script_kit") as AssetType;
  const contentScore = computeContentScore({
    payload: draft,
    hookCount: hooks.length,
    visualCount: signedUrls.length,
    compliancePassed: compliance ? compliance.approved : true,
    complianceIssuesCount: compliance ? compliance.violations.length : 0,
    hasJsonLd: Boolean(jsonLdText),
  });
  const publishChecklist = buildPublishChecklist(resolvedAssetType);

  const isVisualDraft = Boolean(
    draft &&
      (draft.kind === "typo_carousel" ||
        draft.kind === "hybrid_carousel" ||
        draft.kind === "single_creative"),
  );

  return (
    <div className={`mx-auto space-y-6 ${isVisualDraft ? "max-w-6xl" : "max-w-4xl"}`}>
      <div>
        <Link
          href="/campaigns"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar para a biblioteca
        </Link>
      </div>

      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {ASSET_LABEL[run?.view.assetType ?? asset?.asset_type ?? "short_script_kit"]}
            <Badge variant={isExported ? "secondary" : approved ? "success" : awaiting ? "warning" : "outline"}>
              {isExported
                ? "Já publicado"
                : approved
                  ? "Pronto para postar"
                  : awaiting
                    ? "Aguardando sua aprovação"
                    : "Rascunho"}
            </Badge>
          </span>
        }
        description={run?.view.objective ?? asset?.title ?? "Conteúdo gerado pelo estúdio."}
        actions={
          approved && asset ? (
            <AssetActionBar
              assetId={asset.id}
              threadId={threadId}
              brandId={brandId}
              assetType={resolvedAssetType}
              objective={run?.view.objective ?? asset.title}
              productInput={asset.title}
              isVisual={isVisualDraft}
              isExported={isExported}
              hasJsonLd={Boolean(jsonLdText)}
              creditsCost={credits}
            />
          ) : null
        }
      />

      {/* Editor Visual em camadas (imagem limpa + vetores do Agente de Design + textos editáveis) */}
      {isVisualDraft && draft ? (
        <CarouselEditor
          assetId={asset?.id ?? null}
          threadId={threadId}
          draft={draft}
          rawBgUrls={rawBgUrls}
          brandName={brandName}
          brandLogoUrl={brandLogoUrl}
          brandPrimary={brandPrimary}
          brandAccent={brandAccent}
          visualTheme={visualTheme}
          brandNicheContext={brandNicheContext}
        />
      ) : null}

      {/* Content Score determinístico (0–100) + Checklist de publicação por formato */}
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="size-4 text-brand-signal" aria-hidden="true" />
                Qualidade do conteúdo (Content Score)
              </CardTitle>
              <Badge
                variant={
                  contentScore.tier === "excelente"
                    ? "success"
                    : contentScore.tier === "bom"
                      ? "secondary"
                      : "warning"
                }
                className="font-mono"
              >
                {contentScore.score}/100
              </Badge>
            </div>
            <CardDescription>
              Avaliação automática de ganchos, conformidade da marca, estrutura e entregáveis.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-surface-inset"
              role="progressbar"
              aria-valuenow={contentScore.score}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Content Score: ${contentScore.score} de 100`}
            >
              <div
                className={
                  contentScore.tier === "excelente"
                    ? "h-full rounded-full bg-success"
                    : contentScore.tier === "bom"
                      ? "h-full rounded-full bg-brand-navy"
                      : "h-full rounded-full bg-brand-signal"
                }
                style={{ width: `${contentScore.score}%` }}
              />
            </div>
            <ul className="space-y-2 text-xs">
              {contentScore.checks.map((check) => (
                <li key={check.label} className="flex items-start gap-2">
                  {check.passed ? (
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
                  )}
                  <span>
                    <strong className="text-foreground">{check.label}:</strong>{" "}
                    <span className="text-muted-foreground">{check.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Checklist de exportação e publicação</CardTitle>
            <CardDescription>
              Passos recomendados para publicar este formato com máximo aproveitamento.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2 text-xs text-muted-foreground">
              {publishChecklist.map((step, idx) => (
                <li key={step} className="flex items-start gap-2">
                  <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-surface-inset font-mono text-[10px] font-semibold text-foreground">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      {query.aprovado ? (
        <Alert variant="success">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          <AlertDescription>
            Conteúdo aprovado! Copie a legenda e baixe as imagens na ordem abaixo para publicar.
          </AlertDescription>
        </Alert>
      ) : null}

      {query.rejeitado ? (
        <Alert variant="warning">
          <XCircle className="size-4" aria-hidden="true" />
          <AlertDescription>
            Rascunho descartado. Nenhum crédito foi descontado da sua conta.
          </AlertDescription>
        </Alert>
      ) : null}

      {query.erro || query.error ? (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription>{decodeURIComponent(query.erro ?? query.error ?? "")}</AlertDescription>
        </Alert>
      ) : null}

      {run?.view.error ? (
        <Alert variant="warning">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription>{run.view.error}</AlertDescription>
        </Alert>
      ) : null}

      {(() => {
        const blockersCount = compliance
          ? compliance.violations.filter((v) => v.severity === "blocker").length
          : 0;
        const warningsCount = compliance
          ? compliance.violations.filter((v) => v.severity === "warning").length
          : 0;

        if (blockersCount > 0) {
          return (
            <div className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-100">
              <AlertTriangle className="size-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
              <span>
                <strong className="font-semibold">
                  Revisão CONAR: {blockersCount} proibição{blockersCount > 1 ? "ões" : ""}
                  {warningsCount > 0 ? ` e ${warningsCount} recomendação${warningsCount > 1 ? "ões" : ""}` : ""} encontrada{blockersCount + warningsCount > 1 ? "s" : ""}.
                </strong>{" "}
                Abra a aba <em>Revisão CONAR</em> abaixo para aplicar as sugestões de correção automática.
              </span>
            </div>
          );
        }

        if (warningsCount > 0) {
          return (
            <div className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100">
              <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>
                <strong className="font-semibold">
                  Revisão publicitária concluída com {warningsCount} recomendação{warningsCount > 1 ? "ões" : ""} de melhoria.
                </strong>{" "}
                Nenhum termo proibido, mas há sugestões prontas para aplicar na aba <em>Revisão CONAR</em> abaixo.
              </span>
            </div>
          );
        }

        return (
          <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100">
            <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>
              <strong className="font-semibold">Revisão publicitária concluída (100% conforme):</strong>{" "}
              nenhum termo proibido ou recomendação pendente pelo CONAR.
            </span>
          </div>
        );
      })()}

      {(compliance?.requires_transparency_label || asset?.has_ai_imagery) ? (
        <Alert variant="warning">
          <AlertDescription>
            Este conteúdo contém ilustração gerada por IA. Ao postar no Instagram ou TikTok, marque a opção &ldquo;Conteúdo gerado por IA&rdquo;.
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Finalização e escolha da abertura */}
      {awaiting ? (
        <Card className="border-foreground/30">
          <CardHeader>
            <CardTitle>Passo final: escolha a abertura e salve na biblioteca</CardTitle>
            <CardDescription>
              {credits} crédito{credits > 1 ? "s" : ""} já debitado{credits > 1 ? "s" : ""} na geração deste conteúdo. Escolha sua abertura favorita abaixo para salvar na biblioteca e liberar os downloads diretos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={decideStudioRunAction} className="space-y-4">
              <input type="hidden" name="threadId" value={threadId} />
              {hooks.length > 0 ? (
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">Qual frase de abertura combina mais com você hoje?</legend>
                  {hooks.map((hook) => (
                    <label
                      key={hook.index}
                      className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3 text-sm hover:bg-accent/40"
                    >
                      <input
                        type="radio"
                        name="selectedHookIndex"
                        value={hook.index}
                        defaultChecked={hook.index === 0}
                        className="mt-1 size-4 accent-foreground"
                      />
                      <span className="space-y-1">
                        <span className="block font-medium text-pretty">{hook.hook_text}</span>
                        <span className="inline-block rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          Estilo: {ANGLE_HUMAN_LABEL[hook.angle_type] ?? "Direto"}
                        </span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : null}

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="submit" name="approved" value="true" size="lg" className="flex-1">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Salvar na biblioteca e liberar arquivos
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Galeria estática exibida apenas para ativos legados que não usam o Editor Visual */}
      {signedUrls.length > 0 &&
      !(
        draft &&
        (draft.kind === "typo_carousel" ||
          draft.kind === "hybrid_carousel" ||
          draft.kind === "single_creative")
      ) ? (
        <section aria-labelledby="visuals-title" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="visuals-title" className="text-base font-semibold">
                Imagens prontas na ordem ({signedUrls.length} {signedUrls.length === 1 ? "imagem" : "slides"})
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {signedUrls.map((url, index) => (
              <div
                key={url}
                className="flex flex-col overflow-hidden rounded-lg border border-border bg-card"
              >
                <a href={url} target="_blank" rel="noreferrer" className="group overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Slide ${index + 1}`}
                    className="aspect-[4/5] w-full object-cover transition-transform group-hover:scale-[1.02]"
                    loading="lazy"
                  />
                </a>
                <div className="flex items-center justify-between border-t border-border px-2.5 py-2">
                  <span className="text-xs font-medium">
                    Slide {index + 1} {index === 0 ? "(Capa)" : ""}
                  </span>
                  <a
                    href={url}
                    download={`slide-0${index + 1}.png`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium underline underline-offset-4 hover:text-primary"
                  >
                    <Download className="size-3" aria-hidden="true" />
                    Baixar PNG
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Momento 2: Legenda pronta para copiar em 1 clique + Medidor de Legenda */}
      {readyCaption ? (
        <Card>
          <CardHeader className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">Legenda pronta com hashtags</CardTitle>
              <CardDescription>
                {readyCaption.charCount} de 2.200 caracteres · {readyCaption.hashtags.length} hashtags incluídas
              </CardDescription>
            </div>
            <CopyButton value={readyCaption.fullText} label="Copiar legenda pronta" size="default" />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-border bg-muted/30 p-3.5 text-sm leading-relaxed whitespace-pre-wrap">
              {readyCaption.fullText}
            </div>
            <div className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              <strong className="font-medium text-foreground">Prévia antes do &ldquo;...mais&rdquo; no Instagram (primeiros 125 caracteres):</strong>{" "}
              &ldquo;{readyCaption.foldPreview}...&rdquo;
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Modo Teleprompter / Roteiro fácil para short_script_kit */}
      {draft?.kind === "short_script_kit" ? (
        <Card>
          <CardHeader className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Texto para você falar na câmera (~{draft.body.estimated_seconds} segundos)
              </CardTitle>
              <CardDescription>
                Leia com naturalidade olhando para a lente do celular.
              </CardDescription>
            </div>
            <CopyButton value={draft.body.script} label="Copiar fala do vídeo" size="sm" variant="outline" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-5 text-lg font-medium leading-relaxed">
              {draft.body.script}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Passo a passo das cenas (o que mostrar e escrever na tela)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {draft.scene_guide.map((scene) => (
                  <div key={scene.scene} className="rounded-lg border border-border bg-muted/20 p-3 text-xs space-y-1">
                    <span className="font-semibold text-foreground">Cena {scene.scene + 1}</span>
                    <p className="text-muted-foreground">{scene.visual}</p>
                    <p className="font-medium text-foreground">Texto na tela: &ldquo;{scene.on_screen_text}&rdquo;</p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Opções de gancho A/B em linguagem humana */}
      {hooks.length > 0 ? (
        <section aria-labelledby="hooks-title" className="space-y-3">
          <h2 id="hooks-title" className="text-sm font-medium">
            Opções de frase de abertura (Ganchos)
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {hooks.map((hook) => (
              <Card key={`${hook.index}-${hook.hook_text.slice(0, 12)}`} className="gap-2">
                <CardHeader className="gap-1.5">
                  <Badge variant="outline" className="w-fit text-[11px]">
                    {ANGLE_HUMAN_LABEL[hook.angle_type] ?? "Abertura direta"}
                  </Badge>
                  <CardTitle className="text-pretty text-sm leading-snug">{hook.hook_text}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CopyButton value={hook.hook_text} label="Copiar frase" size="sm" variant="ghost" />
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Agendamento na grade semanal (7 dias) após salvar o ativo */}
      {approved && asset ? (
        <ScheduleAssetCard
          assetId={asset.id}
          threadId={threadId}
          existingSchedule={
            (asset.content_payload as unknown as { _schedule?: AssetScheduleMeta } | null)?._schedule ?? null
          }
        />
      ) : null}

      {/* Feedback de resultado em 1 clique (F1) para alimentar o aprendizado real do agente */}
      {approved && asset && brandId ? (
        <QuickFeedbackCard
          assetId={asset.id}
          brandId={brandId}
          threadId={threadId}
          brandName={brandName}
          initialRating={initialFeedbackRating}
        />
      ) : null}

      {/* Detalhes completos e exportação técnica (Progressive Disclosure) */}
      <Tabs defaultValue="conteudo" className="space-y-3">
        <TabsList className="flex h-auto flex-wrap gap-1.5">
          <TabsTrigger value="conteudo">Texto completo</TabsTrigger>
          <TabsTrigger
            value="conformidade"
            className="border border-orange-300/90 bg-orange-100/80 font-medium text-orange-950 hover:bg-orange-100 data-[state=active]:border-orange-500 data-[state=active]:bg-orange-200/90 data-[state=active]:text-orange-950 dark:border-orange-800 dark:bg-orange-950/50 dark:text-orange-200 dark:data-[state=active]:bg-orange-900/60"
          >
            Revisão CONAR
          </TabsTrigger>
          {jsonLdText ? <TabsTrigger value="jsonld">Código para Site (Schema.org)</TabsTrigger> : null}
        </TabsList>

        <TabsContent value="conteudo" className="space-y-3">
          {cleanCopyText ? (
            <Card>
              <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-sm">Texto pronto para copiar e baixar</CardTitle>
                  <CardDescription className="text-xs">
                    Copie o texto limpo ou baixe diretamente em Markdown (.MD) ou HTML (.HTML).
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <CopyButton value={cleanCopyText} label="Copiar tudo" size="sm" />
                  {approved && asset ? (
                    <>
                      <Button asChild variant="outline" size="sm">
                        <a href={`/api/assets/${asset.id}/export?format=md`}>
                          <Download className="size-3.5" aria-hidden="true" />
                          Baixar Markdown (.MD)
                        </a>
                      </Button>
                      <Button asChild size="sm">
                        <a href={`/api/assets/${asset.id}/export?format=html`}>
                          <Download className="size-3.5" aria-hidden="true" />
                          Baixar HTML
                        </a>
                      </Button>
                    </>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent>
                <div className="scrollbar-thin max-h-96 overflow-auto whitespace-pre-wrap rounded-md bg-muted/40 p-4 font-sans text-sm leading-relaxed text-foreground">
                  {cleanCopyText}
                </div>
              </CardContent>
            </Card>
          ) : (
            <p className="text-sm text-muted-foreground">
              Texto não encontrado para este rascunho.
            </p>
          )}
        </TabsContent>

        <TabsContent value="conformidade" className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Relatório de segurança publicitária (CONAR)</CardTitle>
              <CardDescription>
                Verificação automática contra promessas enganosas, termos proibidos e regras do tom de voz da sua marca.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {compliance ? (
                <>
                  {compliance.violations.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Nenhuma restrição encontrada. Conteúdo seguro para publicação.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {compliance.violations.map((violation, index) => {
                        const aiSuggestion = violation.suggestion?.trim();
                        const hasDistinctAiSuggestion =
                          Boolean(aiSuggestion) &&
                          aiSuggestion!.toLowerCase() !== violation.excerpt.trim().toLowerCase() &&
                          !/^(remova|substitua|evite|adicione|ajuste|inclua)\b/i.test(aiSuggestion!);
                        const suggested = hasDistinctAiSuggestion
                          ? aiSuggestion!
                          : suggestComplianceRewrite(violation.excerpt, violation.rule);
                        return (
                          <li
                            key={`${violation.rule}-${index}`}
                            className={`space-y-2.5 rounded-lg border p-3.5 ${
                              violation.severity === "blocker"
                                ? "border-red-200 bg-red-50/50 dark:border-red-900/50 dark:bg-red-950/20"
                                : "border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Badge variant={violation.severity === "blocker" ? "destructive" : "warning"}>
                                {violation.severity === "blocker" ? "Proibição (ajuste obrigatório)" : "Recomendação"}
                              </Badge>
                              <span className="text-[11px] font-medium text-muted-foreground">
                                {describeComplianceRule(violation.rule)}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              <strong className="text-foreground">Trecho atual no texto (o que melhorar):</strong> &ldquo;{violation.excerpt}&rdquo;
                            </p>
                            <div className="rounded-md border border-border bg-background p-2.5 text-xs">
                              <p className="font-medium text-foreground">Sugestão de substituição:</p>
                              <p className="mt-1 text-foreground">&ldquo;{suggested}&rdquo;</p>
                            </div>
                            <form action={applyComplianceFixAction}>
                              <input type="hidden" name="threadId" value={threadId} />
                              <input type="hidden" name="assetId" value={asset?.id ?? ""} />
                              <input type="hidden" name="original" value={violation.excerpt} />
                              <input type="hidden" name="replacement" value={suggested} />
                              <Button type="submit" size="sm" variant="outline">
                                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                                Aplicar correção
                              </Button>
                            </form>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Conteúdo revisado e aprovado pelas regras do CONAR.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {jsonLdText ? (
          <TabsContent value="jsonld" className="space-y-3">
            {approved && asset ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  Cole o código abaixo no <code className="font-mono">&lt;head&gt;</code> da página ou baixe o arquivo pronto.
                </p>
                <Button asChild size="sm">
                  <a href={`/api/assets/${asset.id}/export?format=jsonld`}>
                    <Download className="size-3.5" aria-hidden="true" />
                    Baixar Schema (.JSON-LD)
                  </a>
                </Button>
              </div>
            ) : null}
            <CodeBlock code={jsonLdText} language="json" title="Dados estruturados Schema.org para o seu site" />
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}
