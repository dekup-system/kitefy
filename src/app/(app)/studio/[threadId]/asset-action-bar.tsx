"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Copy, Download, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  duplicateAssetAction,
  markAssetPostedAction,
  resetEditedSlidesAction,
} from "@/lib/studio/actions";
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
  const [restoring, startRestore] = useTransition();
  const [generatingVariation, setGeneratingVariation] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  function handleDuplicate() {
    setActionError(null);
    startDuplicate(async () => {
      const fd = new FormData();
      fd.set("assetId", assetId);
      await duplicateAssetAction(fd);
    });
  }

  function handlePublish() {
    setActionError(null);
    startPublish(async () => {
      const fd = new FormData();
      fd.set("assetId", assetId);
      fd.set("threadId", threadId);
      await markAssetPostedAction(fd);
      router.refresh();
    });
  }

  function handleRestoreOriginal() {
    const ok = window.confirm(
      "Desfazer todas as alterações feitas nos slides e voltar exatamente ao conteúdo original gerado? (Sem custo de créditos)",
    );
    if (!ok) return;

    setActionError(null);
    startRestore(async () => {
      const fd = new FormData();
      fd.set("assetId", assetId);
      fd.set("threadId", threadId);
      const res = await resetEditedSlidesAction(fd);
      if (!res.ok) {
        setActionError(res.error ?? "Não foi possível restaurar o original.");
        return;
      }
      window.location.reload();
    });
  }

  async function handleGenerateVariation() {
    const ok = window.confirm(
      `Gerar uma nova variação com todo o conteúdo reformulado no mesmo formato?\n\nEsta ação consome ${creditsCost} crédito${creditsCost > 1 ? "s" : ""} da sua conta.`,
    );
    if (!ok) return;

    setGeneratingVariation(true);
    setActionError(null);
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
        setActionError(data.error ?? "Não foi possível gerar a variação agora.");
        return;
      }
      router.push(`/studio/${data.threadId}`);
    } catch {
      setActionError("Falha de conexão ao gerar variação.");
    } finally {
      setGeneratingVariation(false);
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

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={generatingVariation}
          onClick={() => void handleGenerateVariation()}
          title={`Cria um novo conteúdo reformulado no mesmo formato (${creditsCost} cr)`}
        >
          {generatingVariation ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="size-3.5" aria-hidden="true" />
          )}
          {generatingVariation ? "Gerando variação..." : "Gerar variação"}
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

        {isVisual ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={restoring}
            onClick={handleRestoreOriginal}
            title="Desfaz todas as edições e volta ao estado original sem cobrar créditos"
          >
            {restoring ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RotateCcw className="size-3.5" aria-hidden="true" />
            )}
            Restaurar original
          </Button>
        ) : null}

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

      {actionError ? <p className="text-xs text-destructive">{actionError}</p> : null}
    </div>
  );
}
