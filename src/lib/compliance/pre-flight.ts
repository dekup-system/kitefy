/**
 * Análise preventiva de diretrizes publicitárias (CONAR) ANTES da geração.
 *
 * Em vez de gerar primeiro e corrigir depois, identifica sensibilidades do
 * segmento e do objetivo para orientar o modelo criativo desde a primeira palavra.
 */

export interface PreFlightConarInput {
  objective: string;
  productInput: string;
  brandName?: string;
  icpDescription?: string | null;
}

const SECTOR_CHECKS: { regex: RegExp; sector: string; guidance: string }[] = [
  {
    regex: /\b(saude|saúde|clinica|clínica|medic|médic|estetic|estétic|emagrec|pele|odonto|psicolog|terapia|nutri)\b/i,
    sector: "Saúde / Estética",
    guidance:
      "Setor sensível (Saúde/Estética — Anexo G/H CONAR): descreva método, cuidado e critérios técnicos; jamais prometa cura, resultado garantido ou prazo exato de melhora.",
  },
  {
    regex: /\b(financ|invest|lucro|renda|credito|crédito|emprestimo|empréstimo|cripto|acoes|ações|bolsa|tribut|contabil)\b/i,
    sector: "Finanças / Negócios",
    guidance:
      "Setor sensível (Finanças/Negócios — CONAR): foque em processo, gestão e previsibilidade; evite promessas de retorno financeiro fixo, ganho garantido ou enriquecimento rápido.",
  },
  {
    regex: /\b(advogad|juridic|jurídic|direito|processo|causa|oab)\b/i,
    sector: "Jurídico",
    guidance:
      "Setor regulado (Jurídico — OAB/CONAR): mantenha tom informativo e educativo, sem promessa de êxito processual nem mercantilização.",
  },
];

export function buildPreGenerationConarDirective(input: PreFlightConarInput): string {
  const combined = `${input.objective} ${input.productInput} ${input.brandName ?? ""} ${input.icpDescription ?? ""}`;
  const sectorRules = SECTOR_CHECKS.filter((rule) => rule.regex.test(combined)).map(
    (rule) => rule.guidance,
  );

  const baseRules = [
    "CONAR preventivo ativo desde a concepção: use benefícios reais e específicos em vez de promessas absolutas ('garantido', '100%', 'sem risco', 'milagroso').",
    "Evite superlativos absolutos sem prova ('o melhor', 'líder absoluto', 'único do mercado') e urgência artificial ('só hoje', 'últimas vagas' sem condição real).",
    "Números e percentuais só entram se vierem dos fatos verificáveis da marca ou de fonte declarada na pesquisa.",
  ];

  return [...baseRules, ...sectorRules].join(" ");
}
