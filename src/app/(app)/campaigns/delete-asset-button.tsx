"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { deleteAssetAction } from "@/lib/studio/actions";

export function DeleteAssetButton({ assetId, title }: { assetId: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("assetId", assetId);
      await deleteAssetAction(fd);
      setConfirming(false);
    });
  }

  if (confirming) {
    return (
      <div className="inline-flex items-center gap-1 rounded-md border border-destructive/40 bg-destructive/10 px-1.5 py-0.5 text-[11px]">
        <button
          type="button"
          disabled={pending}
          onClick={handleConfirm}
          className="inline-flex items-center gap-1 font-semibold text-destructive hover:underline"
        >
          {pending ? <Loader2 className="size-3 animate-spin" aria-hidden="true" /> : null}
          Excluir
        </button>
        <span className="text-muted-foreground">·</span>
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirming(false)}
          className="text-muted-foreground hover:text-foreground"
        >
          Não
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={`Excluir ${title}`}
      title="Excluir conteúdo"
      className="inline-flex size-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive"
    >
      <Trash2 className="size-3.5" aria-hidden="true" />
    </button>
  );
}
