import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, ShieldCheck, Zap } from "lucide-react";
import { LoginForm } from "./login-form";
import { KitefyLogo } from "@/components/brand/kitefy-logo";
import { getSessionContext } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Acesse o estúdio orgânico e GEO da sua marca.",
};

const HIGHLIGHTS = [
  { icon: Zap, text: "20 créditos de teste liberados na hora e marca configurada em 90 segundos." },
  { icon: CheckCircle2, text: "Carrosséis editáveis em camadas, roteiros, campanhas de 30 dias e artigos para Google e IAs." },
  { icon: ShieldCheck, text: "Revisão publicitária (CONAR) automática, sem pedir a senha das suas redes sociais." },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; mode?: string }>;
}) {
  const session = await getSessionContext().catch(() => null);
  if (session) redirect("/app");

  const params = await searchParams;
  const initialTab = params.mode === "signup" ? "signup" : "signin";
  const error = params.error ? decodeURIComponent(params.error) : undefined;
  const next = params.next ?? "/app";

  return (
    <div data-surface="kitefy-light" className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden flex-col justify-between border-r border-border bg-muted/30 p-12 lg:flex">
        <Link href="/" aria-label="Kitefy — página inicial">
          <KitefyLogo height={54} />
        </Link>

        <div className="max-w-md space-y-8">
          <div className="space-y-3">
            <h1 className="text-balance text-3xl font-semibold tracking-tight">
              O estúdio de conteúdo orgânico que aprende com o seu resultado.
            </h1>
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
              Você traz a marca e a oferta. O estúdio devolve roteiros graváveis, carrosséis prontos e
              artigos que motores de busca e assistentes de IA conseguem citar.
            </p>
          </div>

          <ul className="space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item.text} className="flex items-start gap-3 text-sm text-muted-foreground">
                <item.icon className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden="true" />
                {item.text}
              </li>
            ))}
          </ul>
        </div>

        <div />
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2 text-center lg:text-left">
            <Link href="/" aria-label="Kitefy — página inicial" className="inline-flex lg:hidden">
              <KitefyLogo height={54} />
            </Link>
            <h2 className="text-2xl font-semibold tracking-tight">Entrar no estúdio</h2>
            <p className="text-sm text-muted-foreground">
              Informe seu e-mail e senha para acessar sua conta.
            </p>
          </div>

          <LoginForm next={next} oauthError={error} initialTab={initialTab} />

          <p className="text-center text-xs text-muted-foreground">
            Ainda não conhece?{" "}
            <Link href="/pricing" className="inline-flex items-center gap-1 underline underline-offset-4">
              Ver planos <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
