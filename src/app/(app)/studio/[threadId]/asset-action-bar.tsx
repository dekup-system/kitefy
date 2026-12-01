"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Copy, Download, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { duplicateAssetAction, markAssetPostedAction } from "@/lib/studio/actions";
import type { AssetType } from "@/types/domain";

export function AssetActionBar({
  assetId,
  threadId,
  brandId,
  assetType,
  objective,
  productInput,
  isVisual,
  isExported,
  hasJsonLd,
  creditsCost,
}: {
  assetId: string;
  threadId: string;
  brandId: string;
  assetType: AssetType;
  objective: string;
  productInput: string;
  isVisual: boolean;
  isExported: boolean;
  hasJsonLd: boolean;
  creditsCost: number;
}) {
  const router = useRouter();
  const [duplicating, startDuplicate] = useTransition();
  const [publishing, startPublish] = useTransition();
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);

  function handleDuplicate() {
    startDuplicate(async () => {
      const fd = new FormData();
      fd.set("assetId", assetId);
      await duplicateAssetAction(fd);
    });
  }

  function handlePublish() {
    startPublish(async () => {
      const fd = new FormData();
      fd.set("assetId", assetId);
      fd.set("threadId", threadId);
      await markAssetPostedAction(fd);
      router.refresh();
    });
  }

  async function handleRegenerate() {
    const ok = window.confirm(
      `Gerar uma nova versão inédita deste conteúdo usando ${creditsCost} crédito(s)?`,
    );
    if (!ok) return;

    setRegenerating(true);
    setRegenError(null);
    try {
      const res = await fetch("/api/studio/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId,
          assetType,
          objective: objective.slice(0, 280),
          productInput: productInput.slice(0, 280) || "Oferta principal",
          researchEnabled: assetType === "geo_article",
          visualFormat: "4:5",
          visualStyle: "auto",
        }),
      });
      const data = (await res.json()) as { threadId?: string; error?: string };
      if (!res.ok || !data.threadId) {
        setRegenError(data.error ?? "Não foi possível regenerar agora.");
        return;
      }
      router.push(`/studio/${data.threadId}`);
    } catch {
      setRegenError("Falha de conexão ao regenerar.");
    } finally {
      setRegenerating(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {isVisual ? (
          <Button asChild size="sm">
            <a href="#editor-visual">
              <Download className="size-3.5" aria-hidden="true" />
              Editar e baixar PNG
            </a>
          </Button>
        ) : (
          <Button asChild size="sm">
            <a
              href={`/api/assets/${assetId}/export?format=${assetType === "geo_article" ? "html" : "md"}`}
            >
              <Download className="size-3.5" aria-hidden="true" />
              {assetType === "geo_article" ? "Baixar Artigo (.HTML)" : "Baixar arquivo (.MD)"}
            </a>
          </Button>
        )}

        {hasJsonLd ? (
          <Button asChild variant="outline" size="sm">
            <a href={`/api/assets/${assetId}/export?format=jsonld`}>
              <Download className="size-3.5" aria-hidden="true" />
              Schema (.JSON-LD)
            </a>
          </Button>
        ) : null}

        <Button asChild variant="outline" size="sm">
          <Link
            href={`/studio/new?brand=${encodeURIComponent(brandId)}&type=${encodeURIComponent(assetType)}&objective=${encodeURIComponent(objective)}`}
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            Gerar variação
          </Link>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={duplicating}
          onClick={handleDuplicate}
        >
          {duplicating ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          Duplicar
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={regenerating}
          onClick={() => void handleRegenerate()}
        >
          {regenerating ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="size-3.5" aria-hidden="true" />
          )}
          {regenerating ? "Regenerando..." : "Regenerar"}
        </Button>

        {!isExported ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={publishing}
            onClick={handlePublish}
          >
            {publishing ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
            )}
            Publicar
          </Button>
        ) : null}
      </div>

      {regenError ? <p className="text-xs text-destructive">{regenError}</p> : null}
    </div>
  );
}
