"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Printer, Quote, Sparkles, Wand2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import type { SocialProofResult } from "@/app/api/brand/social-proof/route";

export function PrintBrandBookButton() {
  return (
    <Button
      type="button"
      size="sm"
      onClick={() => window.print()}
      className="print:hidden"
    >
      <Printer className="size-3.5" aria-hidden="true" />
      Imprimir / Salvar PDF
    </Button>
  );
}

export function BrandVoiceRewriterCard({
  brandId,
  brandName,
}: {
  brandId: string;
  brandName: string;
}) {
  const [channel, setChannel] = useState<"whatsapp" | "email" | "bio" | "proposta" | "legenda">("whatsapp");
  const [rawText, setRawText] = useState("");
  const [rewritten, setRewritten] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRewrite() {
    if (rawText.trim().length < 10) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/brand/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId, channel, rawText }),
      });
      const data = (await res.json()) as { rewritten?: string; error?: string };
      if (!res.ok || !data.rewritten) {
        setError(data.error ?? "Não foi possível reescrever agora.");
        return;
      }
      setRewritten(data.rewritten);
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="print:hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Wand2 className="size-4 text-brand-signal" aria-hidden="true" />
          Revisor na Voz da Marca (1 crédito)
        </CardTitle>
        <CardDescription>
          Cole qualquer mensagem de WhatsApp, e-mail, bio ou proposta comercial para adaptar à voz exata da {brandName} com diretrizes CONAR.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "whatsapp", label: "WhatsApp" },
              { id: "email", label: "E-mail" },
              { id: "bio", label: "Bio / Perfil" },
              { id: "proposta", label: "Proposta" },
              { id: "legenda", label: "Legenda" },
            ] as const
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setChannel(c.id)}
              aria-pressed={channel === c.id}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                channel === c.id
                  ? "border-brand-signal bg-brand-signal/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <textarea
          rows={4}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="Cole aqui o texto que você escreveu e quer deixar no padrão da sua marca..."
          className="w-full rounded-lg border border-input bg-background p-3 text-sm text-foreground"
        />

        <Button
          type="button"
          onClick={() => void handleRewrite()}
          disabled={loading || rawText.trim().length < 10}
          size="sm"
        >
          {loading ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="size-3.5" aria-hidden="true" />
          )}
          {loading ? "Ajustando texto..." : "Reescrever na voz da marca (1 cr)"}
        </Button>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {rewritten ? (
          <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">Texto pronto</span>
              <CopyButton value={rewritten} label="Copiar texto" size="sm" />
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{rewritten}</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function SocialProofEngineCard({
  brandId,
  brandName,
}: {
  brandId: string;
  brandName: string;
}) {
  const [reviewsText, setReviewsText] = useState("");
  const [result, setResult] = useState<SocialProofResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleAnalyze() {
    if (reviewsText.trim().length < 20) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/brand/social-proof", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId, reviewsText }),
      });
      const data = (await res.json()) as { result?: SocialProofResult; error?: string };
      if (!res.ok || !data.result) {
        setError(data.error ?? "Não foi possível analisar os depoimentos.");
        return;
      }
      setResult(data.result);
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="print:hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Quote className="size-4 text-brand-signal" aria-hidden="true" />
          Motor de Prova Social Real (1 crédito)
        </CardTitle>
        <CardDescription>
          Cole avaliações reais do Google ou elogios de clientes no WhatsApp. A Kitefy extrai a voz real do cliente e transforma em argumentos de venda e pautas prontas para {brandName}.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <textarea
          rows={4}
          value={reviewsText}
          onChange={(e) => setReviewsText(e.target.value)}
          placeholder="Cole aqui 2 a 10 avaliações reais do Google Meu Negócio ou mensagens de clientes satisfeitos..."
          className="w-full rounded-lg border border-input bg-background p-3 text-sm text-foreground"
        />

        <Button
          type="button"
          onClick={() => void handleAnalyze()}
          disabled={loading || reviewsText.trim().length < 20}
          size="sm"
        >
          {loading ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="size-3.5" aria-hidden="true" />
          )}
          {loading ? "Extraindo prova social..." : "Transformar avaliações em conteúdo (1 cr)"}
        </Button>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {result ? (
          <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Voz real dos clientes (VoC)
                </p>
                <ul className="space-y-1 text-xs text-foreground">
                  {result.realVocQuotes.map((q, i) => (
                    <li key={i} className="rounded bg-card px-2.5 py-1.5 border border-border/70">
                      &ldquo;{q}&rdquo;
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Diferenciais confirmados
                </p>
                <ul className="list-disc space-y-1 pl-4 text-xs text-foreground">
                  {result.realDifferentials.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-1.5 rounded-lg border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Bloco pronto de Prova Social (Site / Página / WhatsApp)
                </span>
                <CopyButton value={result.landingProofBlock} label="Copiar bloco" size="sm" />
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{result.landingProofBlock}</p>
            </div>

            {result.storyIdeas.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Criar conteúdo a partir dessas avaliações
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {result.storyIdeas.map((idea, i) => (
                    <Link
                      key={i}
                      href={`/studio/new?brand=${encodeURIComponent(brandId)}&type=${encodeURIComponent(idea.assetType)}&objective=${encodeURIComponent(idea.objective)}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-orange-200 bg-orange-50/70 p-3 text-xs font-medium text-foreground transition-colors hover:bg-orange-100/80 dark:border-orange-900/60 dark:bg-orange-950/30"
                    >
                      <span>{idea.title}</span>
                      <ArrowRight className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
