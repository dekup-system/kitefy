"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { KitefyLogo } from "@/components/brand/kitefy-logo";

const NAV_LINKS = [
  { href: "#conteudos", label: "Formatos" },
  { href: "#diferenciais", label: "Diferenciais" },
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#pacotes", label: "Planos" },
  { href: "#duvidas", label: "Dúvidas" },
] as const;

export function HomeNav() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-brand-border/80 bg-brand-canvas/95 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-5">
        <Link href="/" aria-label="Kitefy — página inicial" className="shrink-0">
          <KitefyLogo height={44} priority />
        </Link>

        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-7 text-sm font-medium text-brand-navy-soft lg:flex"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-brand-navy"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <Link
            href="/login"
            className="hidden rounded-md px-3 py-1.5 text-sm font-medium text-brand-navy transition-colors hover:text-brand-signal-text sm:inline-flex"
          >
            Entrar
          </Link>
          <Link href="/login?mode=signup" className="kitefy-cta-compact whitespace-nowrap">
            <span className="sm:hidden">Criar conta</span>
            <span className="hidden sm:inline">Começar agora</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="home-mobile-menu"
            aria-label={mobileOpen ? "Fechar menu" : "Abrir menu de navegação"}
            className="inline-flex size-10 items-center justify-center rounded-lg border border-brand-border bg-white text-brand-navy transition-colors hover:bg-brand-subtle lg:hidden"
          >
            {mobileOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          id="home-mobile-menu"
          aria-label="Menu móvel"
          className="border-t border-brand-border bg-white px-4 py-4 shadow-lg lg:hidden"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-brand-navy transition-colors hover:bg-brand-canvas"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-brand-border pt-3 sm:hidden">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-brand-border bg-brand-canvas text-sm font-semibold text-brand-navy"
              >
                Entrar
              </Link>
              <Link
                href="/login?mode=signup"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-brand-signal text-sm font-semibold text-white"
              >
                Criar conta
              </Link>
            </div>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
