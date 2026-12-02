import Link from "next/link";
import { KitefyLogo } from "@/components/brand/kitefy-logo";

export interface LegalSection {
  title: string;
  paragraphs: string[];
}

export function LegalDocument({
  title,
  updatedAt,
  intro,
  sections,
}: {
  title: string;
  updatedAt: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <div data-surface="kitefy-light" className="min-h-dvh bg-background">
      <header className="border-b border-brand-border bg-brand-canvas">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-5">
          <Link href="/" aria-label="Kitefy — página inicial">
            <KitefyLogo height={40} />
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-brand-navy underline-offset-4 hover:underline"
          >
            ← Voltar
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-5 sm:py-14">
        <h1 className="text-balance text-3xl font-semibold tracking-tight text-brand-navy sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">Última atualização: {updatedAt}</p>
        <p className="mt-5 text-pretty text-base leading-relaxed text-brand-navy-soft">{intro}</p>

        <nav
          aria-label="Sumário"
          className="mt-8 rounded-xl border border-brand-border bg-brand-canvas/60 p-4 sm:p-5"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-signal-text">
            Sumário
          </p>
          <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {sections.map((section, idx) => (
              <li key={section.title}>
                <a
                  href={`#secao-${idx + 1}`}
                  className="text-brand-navy-soft underline-offset-4 hover:text-brand-navy hover:underline"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-9">
          {sections.map((section, idx) => (
            <section
              key={section.title}
              id={`secao-${idx + 1}`}
              aria-labelledby={`titulo-secao-${idx + 1}`}
              className="scroll-mt-6"
            >
              <h2
                id={`titulo-secao-${idx + 1}`}
                className="text-lg font-semibold tracking-tight text-brand-navy sm:text-xl"
              >
                {section.title}
              </h2>
              <div className="mt-3 space-y-2.5">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="text-pretty text-sm leading-relaxed text-brand-navy-soft sm:text-[0.9375rem]">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap gap-4 border-t border-brand-border pt-6 text-sm">
          <Link href="/termos" className="text-brand-navy underline underline-offset-4">
            Termos de Uso
          </Link>
          <Link href="/privacidade" className="text-brand-navy underline underline-offset-4">
            Política de Privacidade
          </Link>
          <Link href="/pricing" className="text-brand-navy underline underline-offset-4">
            Planos e créditos
          </Link>
        </div>
      </main>
    </div>
  );
}
