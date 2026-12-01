"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2, Radar, XCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { GeoVisibilityReport } from "@/app/api/geo/visibility/route";

export function GeoVisibilityCard({
  brandId,
  brandName,
  defaultQueries,
}: {
  brandId: string;
  brandName: string;
  defaultQueries: [string, string, string];
}) {
  const [q1, setQ1] = useState(defaultQueries[0]);
  const [q2, setQ2] = useState(defaultQueries[1]);
  const [q3, setQ3] = useState(defaultQueries[2]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<GeoVisibilityReport | null>(null);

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
      const data = (await res.json()) as { report?: GeoVisibilityReport; error?: string };
      if (!res.ok || !data.report) {
        setError(data.error ?? "Não foi possível executar o radar de visibilidade.");
        return;
      }
      setReport(data.report);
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
            Radar de Visibilidade em IAs · GEO Score (2 créditos)
          </CardTitle>
          {report ? (
            <Badge variant={report.score >= 60 ? "success" : "warning"} className="font-mono text-xs">
              GEO Score: {report.score}/100
            </Badge>
          ) : null}
        </div>
        <CardDescription>
          Descubra se {brandName} aparece entre as fontes citadas quando clientes pesquisam no Google e em IAs — e crie Artigos GEO para conquistar a recomendação.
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

        {report ? (
          <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
            <p className="text-sm font-medium text-foreground">{report.summary}</p>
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
                      Criar Artigo GEO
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
