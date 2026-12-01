import { describe, expect, it } from "vitest";
import { composeEditorialSlidesWithDesignAgent } from "@/lib/visual/design-agent";
import { resolveNicheArtDirection } from "@/lib/visual/niche-design-intelligence";
import type { CarouselPayload } from "@/types/domain";

describe("Motor de Direção de Arte por Nicho & Design Agent anti-sobreposição", () => {
  it("seleciona perfis editoriais distintos por nicho (paleta, tipografia e vetores)", () => {
    const clinic = resolveNicheArtDirection("Clínica dermatológica estética pele saudável");
    const food = resolveNicheArtDirection("Hamburgueria artesanal e cafeteria gastronômica");
    const tech = resolveNicheArtDirection("Software SaaS de automação com inteligência artificial");
    const fitness = resolveNicheArtDirection("Academia e personal trainer de musculação");

    expect(clinic.id).toBe("health_wellness");
    expect(food.id).toBe("food_gastronomy");
    expect(tech.id).toBe("tech_saas_digital");
    expect(fitness.id).toBe("fitness_sports");

    // Cada nicho deve gerar paletas e tipografias realmente distintas
    expect(clinic.defaultDarkSurface).not.toBe(food.defaultDarkSurface);
    expect(clinic.titleFont).toBe("serif");
    expect(tech.titleFont).toBe("display");
    expect(fitness.primaryVector).toBe("diagonal_band");
  });

  it("enquadra a logomarca com segurança dentro dos limites e garante zero sobreposição de textos mesmo em textos longos", () => {
    const draft: CarouselPayload = {
      kind: "hybrid_carousel",
      slides: [
        {
          index: 1,
          layout: "cover",
          title: "Por que a maioria dos tratamentos estéticos falha quando ignora o diagnóstico completo da pele",
          body: "Antes de escolher qualquer procedimento, entenda os três critérios clínicos que evitam desperdício de tempo e resultados artificiais.",
        },
        {
          index: 2,
          layout: "point",
          title: "O erro silencioso que faz pacientes trocarem de clínica todo ano sem ver evolução real",
          body: "Protocolos padronizados ignoram histórico, rotina de exposição solar e sensibilidade individual. Um plano sob medida muda o jogo já nas primeiras semanas.",
        },
        {
          index: 3,
          layout: "cta",
          title: "Agende sua avaliação diagnóstica personalizada",
          body: "Converse com nossa equipe e receba um plano claro para os próximos 90 dias.",
        },
      ],
      caption: { seo: "Legenda teste", hashtags: ["#saude", "#estetica"] },
      design_notes: ["Notas editoriais"],
    };

    const slides = composeEditorialSlidesWithDesignAgent({
      draft,
      rawBgUrls: ["https://example.com/bg1.png", null, null],
      brandName: "Clínica Lumina",
      brandLogoUrl: "https://example.com/logo.png",
      // Conta nova usando cores padrão da plataforma -> deve herdar direção de arte do nicho
      brandPrimary: "#181331",
      brandAccent: "#FD3E01",
      brandNicheContext: "Clínica dermatológica e estética avançada",
    });

    expect(slides).toHaveLength(3);
    // Conta nova herda paleta editorial do nicho de saúde (não fica presa no padrão #181331)
    expect(slides[0]?.backgroundColor).toBe("#142B29");

    for (const slide of slides) {
      // Logomarca sempre estritamente dentro da margem segura do slide
      expect(slide.logo).not.toBeNull();
      if (slide.logo) {
        expect(slide.logo.x).toBeGreaterThanOrEqual(2);
        expect(slide.logo.x + slide.logo.width).toBeLessThanOrEqual(96);
        expect(slide.logo.y).toBeGreaterThanOrEqual(2);
        expect(slide.logo.y).toBeLessThanOrEqual(87);
      }

      // Ordem vertical estrita sem sobreposição entre tag -> título -> corpo
      const tag = slide.blocks.find((b) => b.id.endsWith("_tag"))!;
      const title = slide.blocks.find((b) => b.id.endsWith("_title"))!;
      const body = slide.blocks.find((b) => b.id.endsWith("_body"))!;

      expect(tag.y).toBeLessThan(title.y);
      expect(title.y).toBeLessThan(body.y);
      expect(body.y).toBeLessThan(89);
    }
  });
});
