import type { EditorFontFamily, VectorShapeKind } from "@/components/studio/carousel-editor/types";

/**
 * Motor de Direção de Arte & Design por Nicho (custo US$ 0,00).
 *
 * Estuda o perfil do nicho/produto/público da marca (mesmo em contas novas com
 * poucos dados cadastrados) e cruza psicologia das cores, tipografia editorial,
 * ritmo de composição, motivos vetoriais e direção fotográfica para que cada
 * carrossel tenha identidade própria — nunca um template genérico padrão.
 */

export type NicheDesignId =
  | "health_wellness"
  | "food_gastronomy"
  | "luxury_fashion_beauty"
  | "b2b_consulting_legal"
  | "tech_saas_digital"
  | "architecture_realestate"
  | "education_mentoring"
  | "fitness_sports"
  | "pet_vet"
  | "retail_local_craft";

export interface NicheArtDirection {
  id: NicheDesignId;
  label: string;
  /** Paleta editorial sugerida quando a marca ainda está com cores padrão. */
  defaultDarkSurface: string;
  defaultLightSurface: string;
  defaultAccent: string;
  /** Superfície clara harmonizada mesmo quando a marca tem cores próprias. */
  lightSurfaceTint: string;
  /** Tipografia curada por papel editorial. */
  titleFont: EditorFontFamily;
  bodyFont: EditorFontFamily;
  tagFont: EditorFontFamily;
  quoteFont: EditorFontFamily;
  /** Alinhamento preferencial na capa e nos slides de destaque. */
  coverAlign: "left" | "center";
  /** Motivos vetoriais coerentes com a estética do nicho. */
  primaryVector: VectorShapeKind;
  secondaryVector: VectorShapeKind;
  /** Diretriz de fotografia e direção de arte injetada no agente de IA. */
  photographyMood: string;
  toneNuance: string;
}

const PROFILES: Record<NicheDesignId, NicheArtDirection> = {
  health_wellness: {
    id: "health_wellness",
    label: "Saúde, Clínicas & Bem-Estar",
    defaultDarkSurface: "#142B29",
    defaultLightSurface: "#F7F5F0",
    defaultAccent: "#C97A57",
    lightSurfaceTint: "#F7F6F2",
    titleFont: "serif",
    bodyFont: "sans",
    tagFont: "mono",
    quoteFont: "serif",
    coverAlign: "left",
    primaryVector: "corner_arc",
    secondaryVector: "glow_orb",
    photographyMood:
      "Luz natural suave, ambientes clínicos acolhedores e minimalistas, tons neutros orgânicos (linho, sálvia, areia), foco em bem-estar humano real sem exageros artificiais.",
    toneNuance: "Acolhedor, científico com clareza humana, ético e tranquilizador.",
  },
  food_gastronomy: {
    id: "food_gastronomy",
    label: "Gastronomia, Food & Hospitalidade",
    defaultDarkSurface: "#231712",
    defaultLightSurface: "#FBF6EE",
    defaultAccent: "#D95D24",
    lightSurfaceTint: "#FBF6EE",
    titleFont: "serif",
    bodyFont: "sans",
    tagFont: "mono",
    quoteFont: "handwriting",
    coverAlign: "left",
    primaryVector: "glow_orb",
    secondaryVector: "editorial_frame",
    photographyMood:
      "Fotografia gastronômica editorial com iluminação quente lateral, texturas artesanais (madeira, cerâmica, vapor suave), apetite visual autêntico.",
    toneNuance: "Sensorial, convidativo, próximo e caloroso.",
  },
  luxury_fashion_beauty: {
    id: "luxury_fashion_beauty",
    label: "Moda, Beleza & Alto Padrão",
    defaultDarkSurface: "#1A1619",
    defaultLightSurface: "#FAF7F4",
    defaultAccent: "#B8895A",
    lightSurfaceTint: "#FAF7F4",
    titleFont: "serif",
    bodyFont: "sans",
    tagFont: "mono",
    quoteFont: "serif",
    coverAlign: "center",
    primaryVector: "editorial_frame",
    secondaryVector: "corner_arc",
    photographyMood:
      "Editorial de revista de moda (estética Kinfolk/Vogue), contraste refinado, sombras suaves de estúdio, texturas nobres e espaço negativo generoso.",
    toneNuance: "Sofisticado, confiante, conciso e aspiracional sem arrogância.",
  },
  b2b_consulting_legal: {
    id: "b2b_consulting_legal",
    label: "Consultoria, Jurídico & Finanças B2B",
    defaultDarkSurface: "#101B2D",
    defaultLightSurface: "#F5F7FA",
    defaultAccent: "#C5933E",
    lightSurfaceTint: "#F4F6F9",
    titleFont: "serif",
    bodyFont: "sans",
    tagFont: "mono",
    quoteFont: "serif",
    coverAlign: "left",
    primaryVector: "editorial_frame",
    secondaryVector: "dot_grid",
    photographyMood:
      "Fotografia corporativa contemporânea (arquitetura limpa, luz direcional sóbria, ambientes executivos modernos sem clichês de banco de imagem).",
    toneNuance: "Analítico, seguro, objetivo e orientado a clareza de decisão.",
  },
  tech_saas_digital: {
    id: "tech_saas_digital",
    label: "Tecnologia, SaaS & Inovação",
    defaultDarkSurface: "#0F172A",
    defaultLightSurface: "#F4F7FB",
    defaultAccent: "#4F46E5",
    lightSurfaceTint: "#F5F7FC",
    titleFont: "display",
    bodyFont: "sans",
    tagFont: "mono",
    quoteFont: "sans",
    coverAlign: "left",
    primaryVector: "dot_grid",
    secondaryVector: "glow_orb",
    photographyMood:
      "Estética moderna limpa (luz fria controlada, superfícies minimalistas, profundidade sutil, composição geométrica precisa sem neon caricato).",
    toneNuance: "Direto, pragmático, orientado a ganho de tempo e evidência.",
  },
  architecture_realestate: {
    id: "architecture_realestate",
    label: "Arquitetura, Interiores & Imobiliário",
    defaultDarkSurface: "#1F1D1A",
    defaultLightSurface: "#F6F3EE",
    defaultAccent: "#A67C52",
    lightSurfaceTint: "#F6F3EE",
    titleFont: "serif",
    bodyFont: "sans",
    tagFont: "mono",
    quoteFont: "serif",
    coverAlign: "left",
    primaryVector: "editorial_frame",
    secondaryVector: "accent_bar",
    photographyMood:
      "Fotografia arquitetônica de luz natural dourada, linhas limpas, materiais naturais (pedra, madeira, concreto aparente), enquadramento amplo e calmo.",
    toneNuance: "Curatorial, elegante, visual e focado em qualidade de vida e patrimônio.",
  },
  education_mentoring: {
    id: "education_mentoring",
    label: "Educação, Mentoria & Conhecimento",
    defaultDarkSurface: "#171A36",
    defaultLightSurface: "#FBF9F5",
    defaultAccent: "#E85D2A",
    lightSurfaceTint: "#FAF8F4",
    titleFont: "serif",
    bodyFont: "sans",
    tagFont: "mono",
    quoteFont: "handwriting",
    coverAlign: "left",
    primaryVector: "dot_grid",
    secondaryVector: "quote_mark",
    photographyMood:
      "Luz natural de estúdio editorial, cadernos/ambientes de criação reais, atmosfera de clareza mental e evolução prática.",
    toneNuance: "Didático, inspirador com pé no chão, estruturado e provocativo na medida certa.",
  },
  fitness_sports: {
    id: "fitness_sports",
    label: "Fitness, Esportes & Performance",
    defaultDarkSurface: "#121318",
    defaultLightSurface: "#F6F6F8",
    defaultAccent: "#F04E23",
    lightSurfaceTint: "#F5F6F8",
    titleFont: "display",
    bodyFont: "sans",
    tagFont: "mono",
    quoteFont: "display",
    coverAlign: "left",
    primaryVector: "diagonal_band",
    secondaryVector: "accent_bar",
    photographyMood:
      "Fotografia dinâmica de alto contraste, luz recortada de movimento real, energia autêntica e foco em constância e superação.",
    toneNuance: "Energético, direto, disciplinado e motivador sem clichês vazios.",
  },
  pet_vet: {
    id: "pet_vet",
    label: "Pet, Veterinária & Cuidado Animal",
    defaultDarkSurface: "#163038",
    defaultLightSurface: "#FDF8F2",
    defaultAccent: "#E87A48",
    lightSurfaceTint: "#FDF8F2",
    titleFont: "sans",
    bodyFont: "sans",
    tagFont: "mono",
    quoteFont: "handwriting",
    coverAlign: "left",
    primaryVector: "corner_arc",
    secondaryVector: "glow_orb",
    photographyMood:
      "Luz natural vibrante e acolhedora, expressões espontâneas de afeto e cuidado com pets, tons suaves e limpos.",
    toneNuance: "Carinhoso, confiável, prático e cheio de empatia com tutores.",
  },
  retail_local_craft: {
    id: "retail_local_craft",
    label: "Varejo, Serviços & Marca Autoral",
    defaultDarkSurface: "#1B1B27",
    defaultLightSurface: "#F8F7F4",
    defaultAccent: "#D94F1E",
    lightSurfaceTint: "#F8F7F4",
    titleFont: "sans",
    bodyFont: "sans",
    tagFont: "mono",
    quoteFont: "serif",
    coverAlign: "left",
    primaryVector: "accent_bar",
    secondaryVector: "corner_arc",
    photographyMood:
      "Fotografia comercial editorial limpa com produto em destaque, luz natural equilibrada, fundo limpo e realismo tátil.",
    toneNuance: "Claro, confiável, próximo e focado no benefício real para o cliente.",
  },
};

const NICHE_PATTERNS: { id: NicheDesignId; regex: RegExp }[] = [
  {
    id: "health_wellness",
    regex:
      /\b(cl[ií]nica|m[eé]dic[oa]|odonto|dentista|est[eé]tica|dermato|fisioterap|psic[oó]log|nutri[çc]|sa[uú]de|terapia|pilates|hospital|exame|tratamento|paciente|bem[- ]estar)\b/i,
  },
  {
    id: "food_gastronomy",
    regex:
      /\b(restaurante|caf[eé]|cafeteria|padaria|confeitaria|doceria|hamburguer|pizza|pizzaria|gastronomia|culin[aá]ria|chef|a[çc]a[ií]|delivery|card[aá]pio|bolo|bistr[oô]|bar\b|cervejaria|vinho)\b/i,
  },
  {
    id: "luxury_fashion_beauty",
    regex:
      /\b(moda|roupa|boutique|joia|semijoia|cosm[eé]tic|skincare|maquiagem|sal[aã]o|cabelo|barbearia|unha|manicure|perfume|luxo|atelier|estilista|beleza|lash|sobrancelha)\b/i,
  },
  {
    id: "b2b_consulting_legal",
    regex:
      /\b(advocacia|advogad[oa]|jur[ií]dic|contabil|contador|finan[çc]|investimento|consultoria|seguro|corretora|b2b|empresarial|tribut[aá]ri|rh\b|gest[aã]o financeira|holding)\b/i,
  },
  {
    id: "tech_saas_digital",
    regex:
      /\b(software|saas|tecnologia|sistema|aplicativo|app\b|ag[eê]ncia|marketing digital|tr[aá]fego|automa[çc][aã]o|intelig[eê]ncia artificial|startup|dev\b|cloud|dados|ti\b|erp|crm)\b/i,
  },
  {
    id: "architecture_realestate",
    regex:
      /\b(arquitet|interiores|im[oó]ve|imobili[aá]ri|corretor de im|construtora|engenharia civil|reforma|m[oó]veis planejados|decora[çc][aã]o|paisagismo|apartamento|loteamento)\b/i,
  },
  {
    id: "education_mentoring",
    regex:
      /\b(curso|mentoria|escola|idioma|ingl[eê]s|faculdade|treinamento|palestra|coaching|professor|ensino|aula|educa[çc][aã]o|workshop|infoproduto|livro)\b/i,
  },
  {
    id: "fitness_sports",
    regex:
      /\b(academia|personal trainer|crossfit|corrida|esporte|muscula[çc][aã]o|suplemento|treino|atleta|emagrecimento|funcional|luta|jiu[- ]jitsu|nata[çc][aã]o)\b/i,
  },
  {
    id: "pet_vet",
    regex:
      /\b(pet\s?shop|veterin[aá]ri|banho e tosa|cachorro|gato|pet\b|ra[çc][aã]o|adestramento|creche pet|hospedagem pet)\b/i,
  },
];

const DEFAULT_PRIMARY_COLORS = new Set(["#181331", "#0f172a", "#111827", "#000000", ""]);
const DEFAULT_ACCENT_COLORS = new Set(["#fd3e01", "#ea580c", ""]);

export function resolveNicheArtDirection(contextText: string): NicheArtDirection {
  const haystack = contextText.trim();
  if (haystack.length > 0) {
    for (const entry of NICHE_PATTERNS) {
      if (entry.regex.test(haystack)) {
        return PROFILES[entry.id];
      }
    }
  }
  return PROFILES.retail_local_craft;
}

/**
 * Harmoniza a paleta da marca com o perfil de direção de arte do nicho.
 * - Se a conta é nova e ainda usa cores padrão da plataforma, aplica a paleta
 *   editorial estudada para o nicho.
 * - Se a marca já configurou cores próprias, preserva 100% sua identidade e
 *   fornece uma superfície clara harmonizada para máximo contraste e elegância.
 */
export function resolveEditorialPalette(input: {
  brandPrimary?: string;
  brandAccent?: string;
  niche: NicheArtDirection;
}): {
  primary: string;
  accent: string;
  lightSurface: string;
} {
  const rawPrimary = (input.brandPrimary ?? "").trim().toLowerCase();
  const rawAccent = (input.brandAccent ?? "").trim().toLowerCase();

  const usesDefaultPrimary = DEFAULT_PRIMARY_COLORS.has(rawPrimary);
  const usesDefaultAccent = DEFAULT_ACCENT_COLORS.has(rawAccent);

  const primary =
    usesDefaultPrimary && usesDefaultAccent
      ? input.niche.defaultDarkSurface
      : input.brandPrimary?.trim() || input.niche.defaultDarkSurface;

  const accent =
    usesDefaultPrimary && usesDefaultAccent
      ? input.niche.defaultAccent
      : input.brandAccent?.trim() || input.niche.defaultAccent;

  const lightSurface =
    usesDefaultPrimary && usesDefaultAccent
      ? input.niche.defaultLightSurface
      : input.niche.lightSurfaceTint;

  return { primary, accent, lightSurface };
}
