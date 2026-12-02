"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, History, Loader2, Radar, TrendingUp, XCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { GeoVisibilityReport } from "@/app/api/geo/visibility/route";
import type { SavedGeoSnapshot } from "@/lib/planner/history";

function formatShortDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

export function GeoVisibilityCard({
  brandId,
  brandName,
  defaultQueries,
  initialHistory = [],
}: {
  brandId: string;
  brandName: string;
  defaultQueries: [string, string, string];
  initialHistory?: SavedGeoSnapshot[];
}) {
  const [history, setHistory] = useState<SavedGeoSnapshot[]>(initialHistory);
  const [selectedId, setSelectedId] = useState<string | null>(initialHistory[0]?.id ?? null);

  const latestQueries = initialHistory[0]?.queries;
  const [q1, setQ1] = useState(latestQueries?.[0] || defaultQueries[0]);
  const [q2, setQ2] = useState(latestQueries?.[1] || defaultQueries[1]);
  const [q3, setQ3] = useState(latestQueries?.[2] || defaultQueries[2]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSnapshot =
    history.find((h) => h.id === selectedId) ?? history[0] ?? null;
  const report = activeSnapshot?.report ?? null;

  const previousSnapshot =
    history.length >= 2 ? history[1] : null;
  const scoreDelta =
    history[0] && previousSnapshot
      ? history[0].report.score - previousSnapshot.report.score
      : null;

  async function handleRunAudit() {
    const queries = [q1, q2, q3].map((q) => q.trim()).filter((q) => q.length >= 4);
    if (queries.length === 0) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/geo/visibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId, queries }),
      });
      const data = (await res.json()) as {
        id?: string | null;
        savedAt?: string;
        report?: GeoVisibilityReport;
        error?: string;
      };
      if (!res.ok || !data.report) {
        setError(data.error ?? "Não foi possível executar o radar de visibilidade.");
        return;
      }
      const nextSnap: SavedGeoSnapshot = {
        id: data.id ?? `local-${Date.now()}`,
        brandId,
        queries,
        report: data.report,
        savedAt: data.savedAt ?? new Date().toISOString(),
      };
      setHistory((prev) => [nextSnap, ...prev].slice(0, 12));
      setSelectedId(nextSnap.id);
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Radar className="size-4 text-brand-signal" aria-hidden="true" />
            Radar de Presença no Google e nas IAs (2 créditos)
          </CardTitle>
          <div className="flex items-center gap-2">
            {scoreDelta !== null ? (
              <Badge
                variant={scoreDelta >= 0 ? "success" : "warning"}
                className="gap-1 font-mono text-[11px]"
              >
                <TrendingUp className="size-3" aria-hidden="true" />
                {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts
              </Badge>
            ) : null}
            {report ? (
              <Badge variant={report.score >= 60 ? "success" : "warning"} className="font-mono text-xs">
                Presença: {report.score}/100
              </Badge>
            ) : null}
          </div>
        </div>
        <CardDescription>
          Descubra se {brandName} aparece entre as fontes citadas quando clientes pesquisam no Google e em IAs — cada medição fica salva no histórico para acompanhar sua evolução.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-3">
          <Input value={q1} onChange={(e) => setQ1(e.target.value)} placeholder="Pergunta 1 do cliente" />
          <Input value={q2} onChange={(e) => setQ2(e.target.value)} placeholder="Pergunta 2 do cliente" />
          <Input value={q3} onChange={(e) => setQ3(e.target.value)} placeholder="Pergunta 3 do cliente" />
        </div>

        <Button type="button" size="sm" onClick={() => void handleRunAudit()} disabled={loading}>
          {loading ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Radar className="size-3.5" aria-hidden="true" />
          )}
          {loading ? "Auditando buscas reais..." : "Medir visibilidade em IAs (2 cr)"}
        </Button>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {history.length > 0 ? (
          <div className="space-y-2 rounded-xl border border-border/80 bg-muted/15 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <History className="size-3.5 text-brand-signal" aria-hidden="true" />
              Histórico de medições ({history.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {history.map((snap) => {
                const isActive = snap.id === activeSnapshot?.id;
                return (
                  <button
                    key={snap.id}
                    type="button"
                    onClick={() => setSelectedId(snap.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      isActive
                        ? "border-brand-signal bg-brand-signal/10 text-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>{formatShortDate(snap.savedAt)}</span>
                    <span className="font-mono font-semibold text-foreground">{snap.report.score}/100</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {report ? (
          <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-foreground">{report.summary}</p>
              {activeSnapshot ? (
                <span className="text-[11px] text-muted-foreground">
                  Salvo em {formatShortDate(activeSnapshot.savedAt)}
                </span>
              ) : null}
            </div>
            <div className="space-y-2.5">
              {report.checks.map((check, i) => (
                <div
                  key={i}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      {check.brandFound ? (
                        <CheckCircle2 className="size-3.5 text-success" aria-hidden="true" />
                      ) : (
                        <XCircle className="size-3.5 text-warning" aria-hidden="true" />
                      )}
                      &ldquo;{check.query}&rdquo;
                    </p>
                    <p className="text-xs text-muted-foreground">{check.diagnosis}</p>
                    {check.topCitedDomains.length > 0 ? (
                      <p className="text-[11px] text-muted-foreground">
                        Fontes no topo: <span className="font-mono">{check.topCitedDomains.join(", ")}</span>
                      </p>
                    ) : null}
                  </div>
                  <Button asChild size="sm" variant="outline" className="shrink-0">
                    <Link
                      href={`/studio/new?brand=${encodeURIComponent(brandId)}&type=geo_article&objective=${encodeURIComponent(check.recommendedArticleObjective)}`}
                    >
                      Criar Artigo Google &amp; IAs
                      <ArrowRight className="size-3" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
