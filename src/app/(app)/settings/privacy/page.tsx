import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Download, Fingerprint, ShieldCheck } from "lucide-react";
import { EraseForms } from "./erase-forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionContext, createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Privacidade e dados" };

const INVENTORY = [
  { item: "Perfil da marca", detail: "nome, site, logomarca, cores, público, tom de voz, ofertas e fatos" },
  { item: "Base de conhecimento", detail: "trechos dos seus materiais e dos posts que performaram bem" },
  { item: "Conteúdos criados", detail: "carrosséis, roteiros, artigos, campanhas, planejamentos e legendas" },
  { item: "Resultados", detail: "métricas que você informa, importa por planilha ou envia pelo GA4" },
  { item: "Créditos", detail: "extrato de usos e estornos (mantido anonimizado após exclusão)" },
  { item: "Histórico de geração", detail: "etapas internas de cada criação, apagadas junto com o conteúdo" },
];

export default async function PrivacyPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");

  const supabase = await createSupabaseServerClient();
  const brands = await supabase
    .from("brand_profiles")
    .select("id, brand_name")
    .eq("tenant_id", session.tenantId)
    .order("created_at");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Privacidade e seus dados"
        description="Veja o que guardamos, baixe uma cópia completa ou exclua seus dados quando quiser (LGPD, art. 18)."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Download className="size-4" aria-hidden="true" />
            Baixar uma cópia dos meus dados
          </CardTitle>
          <CardDescription>
            Arquivo completo com marcas, conteúdos, resultados, extrato de créditos e assinatura.
            Guarde-o antes de excluir qualquer coisa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <a href="/api/privacy/export" download>
              Baixar meus dados
            </a>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Fingerprint className="size-4" aria-hidden="true" />
            O que armazenamos
          </CardTitle>
          <CardDescription>
            Guardamos só o necessário: nada de biometria, nada de senha de rede social, nada de voz.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="space-y-2">
            {INVENTORY.map((row) => (
              <div key={row.item} className="flex flex-col gap-0.5 border-b border-border pb-2 last:border-0 sm:flex-row sm:justify-between">
                <dt className="text-sm font-medium">{row.item}</dt>
                <dd className="text-sm text-muted-foreground sm:text-right">{row.detail}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Garantias do produto
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            Não coletamos imagem facial nem amostra de voz, e não criamos avatares ou vozes sintéticas.
          </p>
          <p>
            Não pedimos login nem senha de Instagram, TikTok, LinkedIn, X ou YouTube.
          </p>
          <p>
            Seus dados não são usados para treinar modelos de IA. Cada conta é isolada das demais
            no banco de dados.
          </p>
        </CardContent>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-sm">Excluir dados</CardTitle>
          <CardDescription>
            Exclusão definitiva. Antes de executar, a exportação acima é a sua cópia de segurança.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EraseForms
            brands={(brands.data ?? []) as { id: string; brand_name: string }[]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
