import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { KitefyIcon } from "@/components/brand/kitefy-logo";
import { PackageCard } from "@/components/marketing/package-card";
import { KITEFY_PACKAGES } from "@/lib/marketing/packages";

const FAQS = [
  {
    q: "Preciso conectar login e senha do meu Instagram ou redes sociais?",
    a: "Não. A Kitefy nunca solicita acesso nem guarda tokens das suas redes sociais. Você cria, edita, baixa as imagens em PNG de alta definição e copia a legenda pronta em 1 clique para publicar com total segurança.",
  },
  {
    q: "Os carrosséis vêm como imagem travada ou consigo editar depois?",
    a: "Vêm em camadas reais direto no navegador. Você altera qualquer frase, destaca palavras, move ou redimensiona sua logomarca, testa 3 capas diferentes e alterna entre 5 direções de arte editoriais sem gastar créditos.",
  },
  {
    q: "Serve para saúde, estética, odontologia, advocacia e finanças?",
    a: "Sim. Toda geração passa por um filtro automático baseado nas diretrizes do CONAR, evitando promessas milagrosas, garantias irreais ou termos sensíveis antes mesmo de o conteúdo chegar para sua revisão.",
  },
  {
    q: "O que acontece se houver falha técnica ou se meus créditos acabarem no mês?",
    a: "Se qualquer erro técnico impedir a entrega, 100% dos créditos são devolvidos automaticamente ao seu saldo na mesma hora. E se precisar produzir mais antes da renovação, você pode adicionar pacotes avulsos (+50 ou +100 créditos via Pix).",
  },
  {
    q: "Tem contrato de fidelidade ou multa de cancelamento?",
    a: "Zero fidelidade. Você cancela ou altera seu plano a qualquer momento em Configurações, sem burocracia, mantendo o saldo já pago disponível até o fim do período vigente.",
  },
] as const;

export function PricingAndCta() {
  return (
    <>
      {/* 06 — PREÇOS */}
      <section
        id="pacotes"
        aria-labelledby="pacotes-title"
        className="scroll-mt-20 border-b border-brand-border bg-brand-canvas"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-5 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-signal-text">
              Investimento transparente
            </p>
            <h2
              id="pacotes-title"
              className="mt-2.5 text-balance text-2xl font-semibold tracking-[-0.025em] text-brand-navy sm:text-4xl"
            >
              Menos que um único post avulso de agência. O mês inteiro resolvido.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-brand-navy-soft sm:text-base">
              Sem taxa de setup e sem fidelidade. Troque de plano ou adicione créditos avulsos via Pix
              sempre que sua demanda crescer.
            </p>
          </div>

          <div className="mt-10 grid items-stretch gap-6 sm:mt-12 lg:grid-cols-3">
            {KITEFY_PACKAGES.map((pkg) => (
              <div key={pkg.id} className={pkg.highlighted ? "lg:-mt-3 lg:mb-3" : undefined}>
                <PackageCard pkg={pkg} ctaHref="/login?mode=signup" />
              </div>
            ))}
          </div>

          <p className="mt-6 text-center text-xs text-brand-navy-soft">
            Quer ver a tabela detalhada de consumo por formato?{" "}
            <Link href="/pricing" className="font-semibold text-brand-navy underline underline-offset-4 hover:text-brand-signal-text">
              Ver tabela completa de créditos
            </Link>
          </p>
        </div>
      </section>

      {/* 07 — PERGUNTAS FREQUENTES */}
      <section
        id="duvidas"
        aria-labelledby="duvidas-title"
        className="scroll-mt-20 border-b border-brand-border bg-white"
      >
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-5 sm:py-22">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-signal-text">
              Tire suas dúvidas
            </p>
            <h2
              id="duvidas-title"
              className="mt-2.5 text-balance text-2xl font-semibold tracking-[-0.025em] text-brand-navy sm:text-4xl"
            >
              Perguntas frequentes antes de começar
            </h2>
          </div>

          <div className="mt-8 divide-y divide-brand-border rounded-2xl border border-brand-border bg-brand-canvas/40 px-5 sm:mt-10 sm:px-7">
            {FAQS.map((faq) => (
              <details key={faq.q} className="group py-4 sm:py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-brand-navy sm:text-base">
                  <span>{faq.q}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-brand-border bg-white text-xs font-bold text-brand-navy transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2.5 pr-6 text-pretty text-sm leading-relaxed text-brand-navy-soft">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 08 — CTA FINAL */}
      <section aria-labelledby="cta-final-title" className="bg-brand-navy">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-5 sm:py-24">
          <h2
            id="cta-final-title"
            className="text-balance text-2xl font-semibold tracking-[-0.025em] text-white sm:text-5xl"
          >
            Dê voz, design e consistência profissional para sua marca hoje.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
            Cadastre sua marca em 90 segundos e transforme ideias soltas em carrosséis, roteiros,
            campanhas mensais e artigos prontos para atrair clientes.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/login?mode=signup" className="kitefy-cta w-full sm:w-auto">
              Criar minha conta agora
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Rodapé enxuto com assinatura M3D Multidev */}
      <footer className="border-t border-brand-border bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-4 py-8 text-xs text-[var(--brand-text-muted-strong)] sm:flex-row sm:px-5">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <div className="flex items-center gap-2">
              <KitefyIcon size={20} />
              <span className="font-medium text-brand-navy">Kitefy</span>
              <span>· Marketing orgânico com padrão de agência.</span>
            </div>
            <span className="hidden text-brand-border sm:inline">|</span>
            <a
              href="https://www.m3dmultidev.com.br"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-brand-border/80 bg-brand-canvas/60 px-2.5 py-1 transition-colors hover:border-brand-navy/30 hover:bg-brand-canvas"
              aria-label="Desenvolvido por M3D Multidev"
            >
              <span className="text-[11px] text-[var(--brand-text-muted-strong)]">Desenvolvido por</span>
              <Image
                src="/m3d-multidev-logo.png"
                alt="M3D Multidev"
                width={84}
                height={22}
                className="h-5 w-auto object-contain"
              />
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/pricing" className="hover:text-brand-navy">
              Planos e Créditos
            </Link>
            <Link href="/privacidade" className="hover:text-brand-navy">
              Privacidade (LGPD)
            </Link>
            <Link href="/termos" className="hover:text-brand-navy">
              Termos de Uso
            </Link>
            <Link href="/login" className="font-medium text-brand-navy hover:text-brand-signal-text">
              Entrar
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
