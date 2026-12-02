"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck2,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  confirmPlannerSlotScheduleAction,
  type PendingScheduleSlotMeta,
} from "@/lib/schedule/actions";
import {
  duplicateAssetAction,
  markAssetPostedAction,
  resetEditedSlidesAction,
} from "@/lib/studio/actions";
import type { AssetType } from "@/types/domain";

function formatScheduledBr(scheduledFor?: string): string {
  if (!scheduledFor || !scheduledFor.includes("T")) return "";
  const [datePart = "", timePart = ""] = scheduledFor.split("T");
  const dateBr = datePart.split("-").reverse().join("/");
  return `${dateBr} às ${timePart.slice(0, 5)}`;
}

export function AssetActionBar({
  assetId,
  threadId,
  brandId,
  assetType,
  objective,
  productInput,
  isVisual,
  isExported,
  creditsCost,
  pendingScheduleSlot,
}: {
  assetId: string;
  threadId: string;
  brandId: string;
  assetType: AssetType;
  objective: string;
  productInput: string;
  isVisual: boolean;
  isExported: boolean;
  creditsCost: number;
  pendingScheduleSlot?: PendingScheduleSlotMeta | null;
}) {
  const router = useRouter();
  const [duplicating, startDuplicate] = useTransition();
  const [publishing, startPublish] = useTransition();
  const [restoring, startRestore] = useTransition();
  const [confirmingSchedule, startConfirmSchedule] = useTransition();
  const [scheduleConfirmed, setScheduleConfirmed] = useState(
    Boolean(pendingScheduleSlot?.confirmedAt),
  );
  const [generatingVariation, setGeneratingVariation] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  function handleConfirmSchedule() {
    setActionError(null);
    startConfirmSchedule(async () => {
      const fd = new FormData();
      fd.set("assetId", assetId);
      fd.set("threadId", threadId);
      const res = await confirmPlannerSlotScheduleAction(fd);
      if (!res.ok) {
        setActionError(res.error ?? "Não foi possível salvar na agenda.");
        return;
      }
      setScheduleConfirmed(true);
      router.refresh();
    });
  }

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
          objective: objective.slice(0, 420),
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

  const slotTimeLabel = formatScheduledBr(pendingScheduleSlot?.scheduledFor);

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {pendingScheduleSlot ? (
          scheduleConfirmed ? (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
            >
              <Link href={brandId ? `/schedule?brand=${encodeURIComponent(brandId)}` : "/schedule"}>
                <CheckCircle2 className="size-3.5 text-emerald-600" aria-hidden="true" />
                Salvo na agenda ({slotTimeLabel})
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={confirmingSchedule}
              onClick={handleConfirmSchedule}
              title={
                slotTimeLabel
                  ? `Confirmar este conteúdo na Agenda em ${slotTimeLabel}`
                  : "Confirmar este conteúdo na data e horário da Agenda"
              }
              className="bg-brand-signal font-semibold text-white shadow-xs hover:bg-brand-signal/90"
            >
              {confirmingSchedule ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CalendarCheck2 className="size-3.5" aria-hidden="true" />
              )}
              Salvar na agenda
            </Button>
          )
        ) : null}

        {isVisual ? (
          <Button asChild size="sm" variant={pendingScheduleSlot && !scheduleConfirmed ? "outline" : "default"}>
            <a href="#editor-visual">
              <Download className="size-3.5" aria-hidden="true" />
              Editar e baixar PNG
            </a>
          </Button>
        ) : (
          <Button asChild size="sm" variant={pendingScheduleSlot && !scheduleConfirmed ? "outline" : "default"}>
            <a
              href={`/api/assets/${assetId}/export?format=${assetType === "geo_article" ? "html" : "md"}`}
            >
              <Download className="size-3.5" aria-hidden="true" />
              {assetType === "geo_article" ? "Baixar Artigo (.HTML)" : "Baixar texto"}
            </a>
          </Button>
        )}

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
