"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarRange, Layers, Loader2, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MonthlyPlanItem } from "@/app/api/planner/monthly/route";
import type { Campaign360Result } from "@/app/api/planner/campaign360/route";

interface BrandLite {
  id: string;
  brand_name: string;
}

export function PlannerClient({ brands }: { brands: BrandLite[] }) {
  const [brandId, setBrandId] = useState(brands[0]?.id ?? "");
  const [monthFocus, setMonthFocus] = useState("");
  const [monthlyLoading, setMonthlyLoading] = useState(false);
  const [monthlyError, setMonthlyError] = useState<string | null>(null);
  const [monthlyMonth, setMonthlyMonth] = useState<string | null>(null);
  const [monthlyItems, setMonthlyItems] = useState<MonthlyPlanItem[]>([]);

  const [campaignIdea, setCampaignIdea] = useState("");
  const [campaignLoading, setCampaignLoading] = useState(false);
  const [campaignError, setCampaignError] = useState<string | null>(null);
  const [campaignResult, setCampaignResult] = useState<Campaign360Result | null>(null);

  const activeBrand = brands.find((b) => b.id === brandId) ?? brands[0];

  async function handleGenerateMonthly() {
    setMonthlyLoading(true);
    setMonthlyError(null);
    try {
      const res = await fetch("/api/planner/monthly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId, monthFocus: monthFocus.trim() || undefined }),
      });
      const data = (await res.json()) as {
        month?: string;
        items?: MonthlyPlanItem[];
        error?: string;
      };
      if (!res.ok || !data.items) {
        setMonthlyError(data.error ?? "Não foi possível gerar o plano de 30 dias.");
        return;
      }
      setMonthlyMonth(data.month ?? "Próximos 30 dias");
      setMonthlyItems(data.items);
    } catch {
      setMonthlyError("Falha de conexão. Tente novamente.");
    } finally {
      setMonthlyLoading(false);
    }
  }

  async function handleGenerateCampaign360() {
    if (campaignIdea.trim().length < 10) return;
    setCampaignLoading(true);
    setCampaignError(null);
    try {
      const res = await fetch("/api/planner/campaign360", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId, campaignIdea: campaignIdea.trim() }),
      });
      const data = (await res.json()) as { result?: Campaign360Result; error?: string };
      if (!res.ok || !data.result) {
        setCampaignError(data.error ?? "Não foi possível montar a campanha 360°.");
        return;
      }
      setCampaignResult(data.result);
    } catch {
      setCampaignError("Falha de conexão. Tente novamente.");
    } finally {
      setCampaignLoading(false);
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
              onClick={() => setBrandId(b.id)}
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
            Plano Editorial 30 Dias (2 cr)
          </TabsTrigger>
          <TabsTrigger value="campaign360" className="gap-1.5">
            <Layers className="size-3.5" aria-hidden="true" />
            Campanha 360° da Semana (2 cr)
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
                Balanceado automaticamente pelo funil de consciência (Atração, Storytelling, Objeções e Oferta) — clique em qualquer pauta para abrir no Estúdio.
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
                  {monthlyLoading ? "Montando 30 dias..." : "Gerar plano de 30 dias (2 cr)"}
                </Button>
              </div>
              {monthlyError ? (
                <Alert variant="destructive">
                  <AlertDescription>{monthlyError}</AlertDescription>
                </Alert>
              ) : null}
            </CardContent>
          </Card>

          {monthlyItems.length > 0 ? (
            <div className="space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Calendário sugerido · {monthlyMonth}
              </p>
              {([1, 2, 3, 4] as const).map((week) => {
                const weekItems = monthlyItems.filter((it) => it.week === week);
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
                              href={`/studio/new?brand=${encodeURIComponent(brandId)}&type=${encodeURIComponent(item.assetType)}&objective=${encodeURIComponent(item.objective)}`}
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
                Transforma uma oferta ou tema em um fio narrativo único com Carrossel, Roteiro, Post, Mensagem de WhatsApp e E-mail prontos.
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
                  {campaignLoading ? "Montando campanha..." : "Gerar Campanha 360° (2 cr)"}
                </Button>
              </div>
              {campaignError ? (
                <Alert variant="destructive">
                  <AlertDescription>{campaignError}</AlertDescription>
                </Alert>
              ) : null}
            </CardContent>
          </Card>

          {campaignResult ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4 dark:border-orange-900/50 dark:bg-orange-950/30">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-signal">
                  Fio narrativo da semana
                </p>
                <p className="mt-1 text-base font-semibold text-foreground">
                  {campaignResult.themeTitle}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {campaignResult.narrativeThread}
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {campaignResult.pieces.map((piece, i) => (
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
                        href={`/studio/new?brand=${encodeURIComponent(brandId)}&type=${encodeURIComponent(piece.assetType)}&objective=${encodeURIComponent(piece.objective)}`}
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
                    <CopyButton value={campaignResult.whatsappMessage} label="Copiar" size="sm" />
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground">
                      {campaignResult.whatsappMessage}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
                    <CardTitle className="text-sm">E-mail pronto · Base de clientes</CardTitle>
                    <CopyButton
                      value={`Assunto: ${campaignResult.emailSubject}\n\n${campaignResult.emailBody}`}
                      label="Copiar"
                      size="sm"
                    />
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <p className="font-semibold text-foreground">
                      Assunto: {campaignResult.emailSubject}
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">
                      {campaignResult.emailBody}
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
