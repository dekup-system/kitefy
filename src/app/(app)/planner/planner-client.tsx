"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CalendarRange,
  CheckCircle2,
  History,
  Layers,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MonthlyPlanItem } from "@/app/api/planner/monthly/route";
import type { Campaign360Result } from "@/app/api/planner/campaign360/route";
import type { SavedCampaign360, SavedEditorialPlan } from "@/lib/planner/history";

interface BrandLite {
  id: string;
  brand_name: string;
}

function formatShortDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function defaultNextMonday(): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = d.getDay();
  const diff = day === 0 ? 1 : day === 1 ? 0 : 8 - day;
  d.setDate(d.getDate() + diff);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

export function PlannerClient({
  brands,
  initialPlans = [],
  initialCampaigns = [],
}: {
  brands: BrandLite[];
  initialPlans?: SavedEditorialPlan[];
  initialCampaigns?: SavedCampaign360[];
}) {
  const [brandId, setBrandId] = useState(brands[0]?.id ?? "");
  const [plansHistory, setPlansHistory] = useState<SavedEditorialPlan[]>(initialPlans);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(
    initialPlans.find((p) => p.brandId === (brands[0]?.id ?? ""))?.id ?? null,
  );

  const [campaignsHistory, setCampaignsHistory] = useState<SavedCampaign360[]>(initialCampaigns);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(
    initialCampaigns.find((c) => c.brandId === (brands[0]?.id ?? ""))?.id ?? null,
  );

  const [monthFocus, setMonthFocus] = useState("");
  const [monthlyLoading, setMonthlyLoading] = useState(false);
  const [monthlyError, setMonthlyError] = useState<string | null>(null);

  const [scheduleStartDate, setScheduleStartDate] = useState(defaultNextMonday);
  const [scheduleTime, setScheduleTime] = useState("10:00");
  const [schedulingBatch, setSchedulingBatch] = useState(false);
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const [campaignIdea, setCampaignIdea] = useState("");
  const [campaignLoading, setCampaignLoading] = useState(false);
  const [campaignError, setCampaignError] = useState<string | null>(null);
  const [campaignScheduling, setCampaignScheduling] = useState(false);
  const [campaignScheduleNotice, setCampaignScheduleNotice] = useState<string | null>(null);
  const [campaignScheduleError, setCampaignScheduleError] = useState<string | null>(null);

  const activeBrand = brands.find((b) => b.id === brandId) ?? brands[0];
  const brandPlans = plansHistory.filter((p) => p.brandId === brandId);
  const activePlan =
    brandPlans.find((p) => p.id === selectedPlanId) ?? brandPlans[0] ?? null;

  const brandCampaigns = campaignsHistory.filter((c) => c.brandId === brandId);
  const activeCampaign =
    brandCampaigns.find((c) => c.id === selectedCampaignId) ?? brandCampaigns[0] ?? null;

  function handleSelectBrand(nextBrandId: string) {
    setBrandId(nextBrandId);
    setScheduleNotice(null);
    setScheduleError(null);
    setCampaignScheduleNotice(null);
    setCampaignScheduleError(null);
    setSelectedPlanId(plansHistory.find((p) => p.brandId === nextBrandId)?.id ?? null);
    setSelectedCampaignId(campaignsHistory.find((c) => c.brandId === nextBrandId)?.id ?? null);
  }

  async function handleGenerateMonthly() {
    setMonthlyLoading(true);
    setMonthlyError(null);
    setScheduleNotice(null);
    setScheduleError(null);
    try {
      const res = await fetch("/api/planner/monthly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId, monthFocus: monthFocus.trim() || undefined }),
      });
      const data = (await res.json()) as {
        id?: string | null;
        savedAt?: string;
        month?: string;
        items?: MonthlyPlanItem[];
        error?: string;
      };
      if (!res.ok || !data.items) {
        setMonthlyError(data.error ?? "Não foi possível gerar o plano de 30 dias.");
        return;
      }
      const saved: SavedEditorialPlan = {
        id: data.id ?? `local-${Date.now()}`,
        brandId,
        month: data.month ?? "Próximos 30 dias",
        focus: monthFocus.trim() || null,
        items: data.items,
        savedAt: data.savedAt ?? new Date().toISOString(),
      };
      setPlansHistory((prev) => [saved, ...prev]);
      setSelectedPlanId(saved.id);
    } catch {
      setMonthlyError("Falha de conexão. Tente novamente.");
    } finally {
      setMonthlyLoading(false);
    }
  }

  async function handleSendToSchedule() {
    if (!activePlan || activePlan.items.length === 0) return;
    setSchedulingBatch(true);
    setScheduleError(null);
    setScheduleNotice(null);
    try {
      const res = await fetch("/api/planner/schedule-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId,
          startDate: scheduleStartDate || undefined,
          preferredTime: scheduleTime || "10:00",
          items: activePlan.items,
        }),
      });
      const data = (await res.json()) as {
        scheduledCount?: number;
        startDate?: string;
        preferredTime?: string;
        error?: string;
      };
      if (!res.ok || !data.scheduledCount) {
        setScheduleError(data.error ?? "Não foi possível enviar o plano para a agenda.");
        return;
      }
      const dateBr = (data.startDate ?? scheduleStartDate).split("-").reverse().join("/");
      setScheduleNotice(
        `${data.scheduledCount} pautas agendadas automaticamente a partir de ${dateBr} às ${data.preferredTime ?? scheduleTime} (Seg/Qua/Sex), com lembretes por e-mail 30 min antes.`,
      );
    } catch {
      setScheduleError("Falha de conexão ao agendar. Tente novamente.");
    } finally {
      setSchedulingBatch(false);
    }
  }

  async function handleGenerateCampaign360() {
    if (campaignIdea.trim().length < 10) return;
    setCampaignLoading(true);
    setCampaignError(null);
    setCampaignScheduleNotice(null);
    setCampaignScheduleError(null);
    try {
      const res = await fetch("/api/planner/campaign360", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId, campaignIdea: campaignIdea.trim() }),
      });
      const data = (await res.json()) as {
        id?: string | null;
        savedAt?: string;
        result?: Campaign360Result;
        error?: string;
      };
      if (!res.ok || !data.result) {
        setCampaignError(data.error ?? "Não foi possível montar a campanha 360°.");
        return;
      }
      const saved: SavedCampaign360 = {
        id: data.id ?? `local-${Date.now()}`,
        brandId,
        idea: campaignIdea.trim(),
        result: data.result,
        savedAt: data.savedAt ?? new Date().toISOString(),
      };
      setCampaignsHistory((prev) => [saved, ...prev]);
      setSelectedCampaignId(saved.id);
    } catch {
      setCampaignError("Falha de conexão. Tente novamente.");
    } finally {
      setCampaignLoading(false);
    }
  }

  async function handleSendCampaignToSchedule() {
    if (!activeCampaign || activeCampaign.result.pieces.length === 0) return;
    setCampaignScheduling(true);
    setCampaignScheduleError(null);
    setCampaignScheduleNotice(null);
    try {
      const items = activeCampaign.result.pieces.map((piece) => ({
        week: 1 as const,
        funnelStage: "Campanha 360°",
        assetType: piece.assetType,
        formatLabel: piece.channel,
        title: piece.title,
        hook: piece.angle,
        objective: piece.objective,
      }));
      const res = await fetch("/api/planner/schedule-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId,
          startDate: scheduleStartDate || undefined,
          preferredTime: scheduleTime || "10:00",
          items,
        }),
      });
      const data = (await res.json()) as {
        scheduledCount?: number;
        startDate?: string;
        preferredTime?: string;
        error?: string;
      };
      if (!res.ok || !data.scheduledCount) {
        setCampaignScheduleError(data.error ?? "Não foi possível agendar a campanha 360°.");
        return;
      }
      const dateBr = (data.startDate ?? scheduleStartDate).split("-").reverse().join("/");
      setCampaignScheduleNotice(
        `${data.scheduledCount} peças da Campanha 360° agendadas para a semana de ${dateBr} às ${data.preferredTime ?? scheduleTime} (Seg/Qua/Sex), com lembretes por e-mail 30 min antes.`,
      );
    } catch {
      setCampaignScheduleError("Falha de conexão ao agendar. Tente novamente.");
    } finally {
      setCampaignScheduling(false);
    }
  }

  return (
    <div className="space-y-6">
      {brands.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Marca:</span>
          {brands.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => handleSelectBrand(b.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                brandId === b.id
                  ? "border-brand-signal bg-brand-signal/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {b.brand_name}
            </button>
          ))}
        </div>
      ) : null}

      <Tabs defaultValue="monthly" className="space-y-5">
        <TabsList className="flex h-auto flex-wrap gap-1.5">
          <TabsTrigger value="monthly" className="gap-1.5">
            <CalendarRange className="size-3.5" aria-hidden="true" />
            Plano Editorial 30 Dias (7 cr)
          </TabsTrigger>
          <TabsTrigger value="campaign360" className="gap-1.5">
            <Layers className="size-3.5" aria-hidden="true" />
            Campanha 360° da Semana (5 cr)
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: PLANO EDITORIAL 30 DIAS */}
        <TabsContent value="monthly" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                12 pautas estratégicas distribuídas em 4 semanas para {activeBrand?.brand_name}
              </CardTitle>
              <CardDescription>
                Balanceado automaticamente pelo funil de consciência (Atração, Storytelling, Objeções e Oferta) — cada plano fica salvo no histórico e pode ser enviado para a Agenda em 1 clique.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={monthFocus}
                  onChange={(e) => setMonthFocus(e.target.value)}
                  placeholder="Foco opcional deste mês (ex.: atrair empresas para plano anual)"
                  maxLength={240}
                />
                <Button
                  type="button"
                  onClick={() => void handleGenerateMonthly()}
                  disabled={monthlyLoading}
                  className="shrink-0"
                >
                  {monthlyLoading ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-4" aria-hidden="true" />
                  )}
                  {monthlyLoading ? "Montando 30 dias..." : "Gerar plano de 30 dias (7 cr)"}
                </Button>
              </div>
              {monthlyError ? (
                <Alert variant="destructive">
                  <AlertDescription>{monthlyError}</AlertDescription>
                </Alert>
              ) : null}

              {brandPlans.length > 0 ? (
                <div className="space-y-2 rounded-xl border border-border/70 bg-muted/20 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <History className="size-3.5 text-brand-signal" aria-hidden="true" />
                    Planos salvos ({brandPlans.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {brandPlans.map((plan) => {
                      const isActive = plan.id === activePlan?.id;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => {
                            setSelectedPlanId(plan.id);
                            setScheduleNotice(null);
                            setScheduleError(null);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            isActive
                              ? "border-brand-signal bg-brand-signal/10 text-foreground"
                              : "border-border bg-background text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span className="capitalize">{plan.month}</span>
                          <span className="text-muted-foreground">· {formatShortDate(plan.savedAt)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {activePlan && activePlan.items.length > 0 ? (
            <div className="space-y-5">
              {/* Barra de envio em 1 clique para /schedule */}
              <div className="flex flex-col gap-3 rounded-xl border border-orange-200 bg-orange-50/70 p-4 dark:border-orange-900/50 dark:bg-orange-950/30 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-signal">
                    Calendário salvo · {activePlan.month}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Envie as {activePlan.items.length} pautas direto para sua Agenda Semanal (Seg, Qua e Sex) com lembretes automáticos por e-mail — sem custo adicional.
                  </p>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <div className="space-y-1">
                    <label htmlFor="schedule-start" className="block text-[10px] font-medium text-muted-foreground">
                      Início (Semana 1)
                    </label>
                    <Input
                      id="schedule-start"
                      type="date"
                      value={scheduleStartDate}
                      onChange={(e) => setScheduleStartDate(e.target.value)}
                      className="h-8 w-36 bg-background text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="schedule-time" className="block text-[10px] font-medium text-muted-foreground">
                      Horário
                    </label>
                    <Input
                      id="schedule-time"
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="h-8 w-24 bg-background text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handleSendToSchedule()}
                    disabled={schedulingBatch}
                  >
                    {schedulingBatch ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <CalendarCheck2 className="size-3.5" aria-hidden="true" />
                    )}
                    {schedulingBatch ? "Agendando..." : "Enviar para Agenda"}
                  </Button>
                </div>
              </div>

              {scheduleError ? (
                <Alert variant="destructive">
                  <AlertDescription>{scheduleError}</AlertDescription>
                </Alert>
              ) : null}

              {scheduleNotice ? (
                <Alert className="border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 text-emerald-950 dark:text-emerald-100">
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                      {scheduleNotice}
                    </span>
                    <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                      <Link href="/schedule">
                        Abrir Agenda Semanal
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Link>
                    </Button>
                  </AlertDescription>
                </Alert>
              ) : null}

              {([1, 2, 3, 4] as const).map((week) => {
                const weekItems = activePlan.items.filter((it) => it.week === week);
                if (weekItems.length === 0) return null;
                return (
                  <div key={week} className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-foreground">Semana {week}</h3>
                    <div className="grid gap-3 md:grid-cols-3">
                      {weekItems.map((item, idx) => (
                        <div
                          key={`${week}-${idx}`}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <Badge variant="secondary" className="text-[10px]">
                                {item.funnelStage}
                              </Badge>
                              <Badge variant="outline" className="text-[10px]">
                                {item.formatLabel}
                              </Badge>
                            </div>
                            <p className="text-sm font-semibold leading-snug text-foreground">
                              {item.title}
                            </p>
                            <p className="text-xs italic text-muted-foreground">
                              &ldquo;{item.hook}&rdquo;
                            </p>
                          </div>
                          <Button asChild size="sm" variant="outline" className="w-full">
                            <Link
                              href={`/studio/new?brand=${encodeURIComponent(brandId)}&type=${encodeURIComponent(item.assetType)}&formatLabel=${encodeURIComponent(item.formatLabel)}&objective=${encodeURIComponent([`Tema do dia: "${item.title}"`, item.objective, item.hook ? `Gancho sugerido: "${item.hook}"` : ""].filter(Boolean).join(" — ").slice(0, 380))}`}
                            >
                              Criar agora
                              <ArrowRight className="size-3.5" aria-hidden="true" />
                            </Link>
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </TabsContent>

        {/* ABA 2: CAMPANHA 360° */}
        <TabsContent value="campaign360" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                1 ideia central → Campanha sincronizada em 5 canais
              </CardTitle>
              <CardDescription>
                Transforma uma oferta ou tema em um fio narrativo único com Carrossel, Roteiro, Post, Mensagem de WhatsApp e E-mail prontos — salvo automaticamente no seu histórico.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={campaignIdea}
                  onChange={(e) => setCampaignIdea(e.target.value)}
                  placeholder="Ex.: lançamento do pacote de avaliação preventiva com agenda de dezembro"
                  maxLength={300}
                />
                <Button
                  type="button"
                  onClick={() => void handleGenerateCampaign360()}
                  disabled={campaignLoading || campaignIdea.trim().length < 10}
                  className="shrink-0"
                >
                  {campaignLoading ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-4" aria-hidden="true" />
                  )}
                  {campaignLoading ? "Montando campanha..." : "Gerar Campanha 360° (5 cr)"}
                </Button>
              </div>
              {campaignError ? (
                <Alert variant="destructive">
                  <AlertDescription>{campaignError}</AlertDescription>
                </Alert>
              ) : null}

              {brandCampaigns.length > 0 ? (
                <div className="space-y-2 rounded-xl border border-border/70 bg-muted/20 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <History className="size-3.5 text-brand-signal" aria-hidden="true" />
                    Campanhas salvas ({brandCampaigns.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {brandCampaigns.map((camp) => {
                      const isActive = camp.id === activeCampaign?.id;
                      return (
                        <button
                          key={camp.id}
                          type="button"
                          onClick={() => {
                            setSelectedCampaignId(camp.id);
                            setCampaignScheduleNotice(null);
                            setCampaignScheduleError(null);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            isActive
                              ? "border-brand-signal bg-brand-signal/10 text-foreground"
                              : "border-border bg-background text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span className="max-w-[200px] truncate">{camp.result.themeTitle}</span>
                          <span className="text-muted-foreground">· {formatShortDate(camp.savedAt)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {activeCampaign ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-xl border border-orange-200 bg-orange-50/70 p-4 dark:border-orange-900/50 dark:bg-orange-950/30 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-signal">
                    Fio narrativo da semana · salvo em {formatShortDate(activeCampaign.savedAt)}
                  </p>
                  <p className="text-base font-semibold text-foreground">
                    {activeCampaign.result.themeTitle}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {activeCampaign.result.narrativeThread}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-end gap-2">
                  <div className="space-y-1">
                    <label htmlFor="camp-schedule-start" className="block text-[10px] font-medium text-muted-foreground">
                      Início da semana
                    </label>
                    <Input
                      id="camp-schedule-start"
                      type="date"
                      value={scheduleStartDate}
                      onChange={(e) => setScheduleStartDate(e.target.value)}
                      className="h-8 w-36 bg-background text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="camp-schedule-time" className="block text-[10px] font-medium text-muted-foreground">
                      Horário
                    </label>
                    <Input
                      id="camp-schedule-time"
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="h-8 w-24 bg-background text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handleSendCampaignToSchedule()}
                    disabled={campaignScheduling}
                  >
                    {campaignScheduling ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <CalendarCheck2 className="size-3.5" aria-hidden="true" />
                    )}
                    {campaignScheduling ? "Agendando..." : "Enviar para Agenda"}
                  </Button>
                </div>
              </div>

              {campaignScheduleError ? (
                <Alert variant="destructive">
                  <AlertDescription>{campaignScheduleError}</AlertDescription>
                </Alert>
              ) : null}

              {campaignScheduleNotice ? (
                <Alert className="border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 text-emerald-950 dark:text-emerald-100">
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                      {campaignScheduleNotice}
                    </span>
                    <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                      <Link href="/schedule">
                        Abrir Agenda Semanal
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Link>
                    </Button>
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="grid gap-3 md:grid-cols-3">
                {activeCampaign.result.pieces.map((piece, i) => (
                  <div
                    key={i}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
                  >
                    <div className="space-y-1.5">
                      <Badge variant="outline" className="text-[10px]">
                        {piece.channel}
                      </Badge>
                      <p className="text-sm font-semibold text-foreground">{piece.title}</p>
                      <p className="text-xs text-muted-foreground">{piece.angle}</p>
                    </div>
                    <Button asChild size="sm" className="w-full">
                      <Link
                        href={`/studio/new?brand=${encodeURIComponent(brandId)}&type=${encodeURIComponent(piece.assetType)}&formatLabel=${encodeURIComponent(piece.channel)}&objective=${encodeURIComponent([`Tema da peça: "${piece.title}"`, piece.objective, piece.angle ? `Ângulo: "${piece.angle}"` : ""].filter(Boolean).join(" — ").slice(0, 380))}`}
                      >
                        Criar no Estúdio
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
                    <CardTitle className="text-sm">Mensagem pronta · WhatsApp</CardTitle>
                    <CopyButton
                      value={activeCampaign.result.whatsappMessage}
                      label="Copiar"
                      size="sm"
                    />
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground">
                      {activeCampaign.result.whatsappMessage}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
                    <CardTitle className="text-sm">E-mail pronto · Base de clientes</CardTitle>
                    <CopyButton
                      value={`Assunto: ${activeCampaign.result.emailSubject}\n\n${activeCampaign.result.emailBody}`}
                      label="Copiar"
                      size="sm"
                    />
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <p className="font-semibold text-foreground">
                      Assunto: {activeCampaign.result.emailSubject}
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">
                      {activeCampaign.result.emailBody}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
