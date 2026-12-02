import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "./onboarding-form";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionContext } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Configurar marca",
  description: "Configure sua marca em menos de 90 segundos.",
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSessionContext();
  if (!session) redirect("/login");

  const params = await searchParams;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader
        title="Apresente sua marca em 90 segundos"
        description="Cole o endereço do seu site, perfil do Instagram ou descreva o que você faz. A Kitefy identifica seu tom de voz, cores, ofertas principais e público-alvo automaticamente."
      />

      {params.error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          Faltou alguma informação para configurar sua marca. Revise o campo abaixo e tente novamente.
        </p>
      ) : null}

      <OnboardingForm />

      <div className="rounded-lg border border-border bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
        <strong className="font-medium text-foreground">Privacidade garantida:</strong> nunca
        pedimos login ou senha de Instagram, TikTok, LinkedIn ou YouTube, e seus conteúdos ficam
        prontos para editar em camadas e baixar quando quiser.
      </div>
    </div>
  );
}
