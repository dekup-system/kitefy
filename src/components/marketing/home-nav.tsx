import Link from "next/link";
import { KitefyLogo } from "@/components/brand/kitefy-logo";

export function HomeNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-brand-border/80 bg-brand-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" aria-label="Kitefy — página inicial" className="shrink-0">
          <KitefyLogo height={48} priority />
        </Link>

        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-8 text-sm font-medium text-brand-navy-soft md:flex"
        >
          <a href="#conteudos" className="transition-colors hover:text-brand-navy">
            Conteúdos
          </a>
          <a href="#como-funciona" className="transition-colors hover:text-brand-navy">
            Como funciona
          </a>
          <a href="#pacotes" className="transition-colors hover:text-brand-navy">
            Preços
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium text-brand-navy transition-colors hover:text-brand-signal-text"
          >
            Entrar
          </Link>
          <Link href="#pacotes" className="kitefy-cta-compact whitespace-nowrap">
            <span className="sm:hidden">Começar</span>
            <span className="hidden sm:inline">Começar agora</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
