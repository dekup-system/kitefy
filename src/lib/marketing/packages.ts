import { CREDIT_COSTS, PLANS, formatBRL } from "@/lib/pricing";
import type { PlanTier } from "@/types/domain";

/**
 * Pacotes comerciais da Kitefy.
 *
 * Os três pacotes são a tradução comercial dos planos de cobrança já existentes
 * (`PLANS`): preço, créditos e limite de marcas vêm de uma única fonte, então a
 * landing nunca promete algo que o checkout não entrega.
 */
export type PackageId = "start" | "lift" | "flow";

export interface KitefyPackage {
  id: PackageId;
  tier: PlanTier;
  name: string;
  kicker: string;
  promise: string;
  priceLabel: string;
  cadence: string;
  credits: number;
  brands: number;
  deliverables: string[];
  badge: string;
  badgeStyle: "start" | "signal" | "flow";
  ctaLabel: string;
  ctaStyle: "outline" | "primary" | "navy";
  highlighted: boolean;
}

const TIER_BY_PACKAGE: Record<PackageId, PlanTier> = {
  start: "essential",
  lift: "pro",
  flow: "agency",
};

function build(id: PackageId, base: Omit<KitefyPackage, "tier" | "priceLabel" | "credits" | "brands" | "cadence">): KitefyPackage {
  const tier = TIER_BY_PACKAGE[id];
  const plan = PLANS[tier];

  return {
    ...base,
    tier,
    priceLabel: formatBRL(plan.priceCents),
    cadence: "por mês",
    credits: plan.monthlyCredits,
    brands: plan.maxBrands,
  };
}

export const KITEFY_PACKAGES: KitefyPackage[] = [
  build("start", {
    id: "start",
    name: "Kitefy Start",
    kicker: "Presença consistente",
    promise: "Saia do zero com identidade própria, planejador mensal e carrosséis editáveis em camadas.",
    deliverables: [
      `${CREDIT_COSTS.short_script_kit} crédito por roteiro Reels/TikTok ou carrossel editorial (7 a 10 slides)`,
      "Ficha Viva da Marca extraída do seu site ou Instagram em 90 segundos",
      "Editor em camadas com 5 direções de arte gratuitas e download em PNG",
      "Planejador de 30 dias, Brand Book em PDF e revisão publicitária CONAR",
    ],
    badge: "Ideal para 1 negócio",
    badgeStyle: "start",
    ctaLabel: "Começar no Start",
    ctaStyle: "outline",
    highlighted: false,
  }),
  build("lift", {
    id: "lift",
    name: "Kitefy Lift",
    kicker: "Tração, autoridade & IA visual",
    promise: "Cresça mais rápido com carrosséis ilustrados por IA, radar de concorrentes e artigos para o Google.",
    deliverables: [
      "Tudo do Start, com até 3 marcas, Campanha 360° e Capas A/B",
      "Carrosséis ilustrados com fotos IA dedicadas e diagramação exclusiva",
      "Artigos completos otimizados para Google, ChatGPT e Perplexity",
      "Radar de Concorrentes + integração com Google Analytics 4 e planilhas CSV",
    ],
    badge: "Mais escolhido",
    badgeStyle: "signal",
    ctaLabel: "Destravar meu crescimento",
    ctaStyle: "primary",
    highlighted: true,
  }),
  build("flow", {
    id: "flow",
    name: "Kitefy Flow",
    kicker: "Escala & múltiplas marcas",
    promise: "Operação completa para agências, consultores e grupos com várias frentes de negócio.",
    deliverables: [
      "Tudo do Lift, com até 10 marcas e 800 créditos renovados todo mês",
      "Estudo demográfico com Censo IBGE + foco cirúrgico por persona",
      "Páginas de vendas completas, Agenda semanal e links de aprovação",
      "Prioridade de processamento para artigos longos e campanhas completas",
    ],
    badge: "Escala multi-marca",
    badgeStyle: "flow",
    ctaLabel: "Escalar com o Flow",
    ctaStyle: "navy",
    highlighted: false,
  }),
];

export function packageById(id: PackageId): KitefyPackage {
  const found = KITEFY_PACKAGES.find((item) => item.id === id);
  if (!found) throw new Error(`Pacote desconhecido: ${id}`);
  return found;
}
