import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetSessionContext = vi.fn();
const mockCreateSupabaseServerClient = vi.fn();
const mockCreateSupabaseAdminClient = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  getSessionContext: (...args: unknown[]) => mockGetSessionContext(...args),
  createSupabaseServerClient: (...args: unknown[]) => mockCreateSupabaseServerClient(...args),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: (...args: unknown[]) => mockCreateSupabaseAdminClient(...args),
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

// Força modo mock para não disparar chamadas LLM/Serper externas nos testes unitários.
process.env.KITEFY_MOCK_AI = "1";
const { resetEnvCache } = await import("@/lib/env");
resetEnvCache();

const monthlyRoute = await import("@/app/api/planner/monthly/route");
const campaign360Route = await import("@/app/api/planner/campaign360/route");
const scheduleBatchRoute = await import("@/app/api/planner/schedule-batch/route");
const geoVisibilityRoute = await import("@/app/api/geo/visibility/route");
const hookCoversRoute = await import("@/app/api/studio/hook-covers/route");
const brandRewriteRoute = await import("@/app/api/brand/rewrite/route");
const socialProofRoute = await import("@/app/api/brand/social-proof/route");

const TENANT_ID = "11111111-1111-4111-8111-111111111111";
const BRAND_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333333";

function jsonReq(path: string, body: unknown): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function makeSupabaseStub(options?: {
  brandFound?: boolean;
  insertError?: { message: string } | null;
}) {
  const insertedKnowledge: Record<string, unknown>[] = [];
  const insertedAssets: Record<string, unknown>[] = [];
  const brandFound = options?.brandFound ?? true;

  const client = {
    from: (table: string) => {
      if (table === "brand_profiles") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: brandFound
                    ? {
                        id: BRAND_ID,
                        brand_name: "Clínica Aurora",
                        website_url: "https://clinicaaurora.com.br",
                        icp_description: "Mulheres de 30 a 50 anos buscando dermatologia preventiva",
                        tone_of_voice: { style: "claro e acolhedor" },
                        entity_facts: [{ claim: "Atendimento humanizado em SP" }],
                      }
                    : null,
                  error: null,
                }),
              }),
            }),
          }),
        };
      }
      if (table === "knowledge_chunks") {
        return {
          insert: (row: Record<string, unknown>) => {
            insertedKnowledge.push(row);
            return {
              select: () => ({
                maybeSingle: async () => ({
                  data: { id: "44444444-4444-4444-8444-444444444444" },
                  error: null,
                }),
              }),
            };
          },
        };
      }
      if (table === "campaigns_and_assets") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: "55555555-5555-4555-8555-555555555555",
                    brand_id: BRAND_ID,
                    brand_profiles: { brand_name: "Clínica Aurora" },
                  },
                  error: null,
                }),
              }),
            }),
          }),
          insert: async (rows: Record<string, unknown>[]) => {
            insertedAssets.push(...rows);
            return { error: options?.insertError ?? null };
          },
        };
      }
      throw new Error(`Unexpected table in test stub: ${table}`);
    },
  };

  return { client, insertedKnowledge, insertedAssets };
}

function makeAdminStub(rpcError: { message: string } | null = null) {
  const rpcCalls: { fn: string; params: Record<string, unknown> }[] = [];
  const admin = {
    rpc: async (fn: string, params: Record<string, unknown>) => {
      rpcCalls.push({ fn, params });
      return { data: null, error: rpcError };
    },
  };
  return { admin, rpcCalls };
}

describe("Novas rotas de crescimento (Waves 1–3 + Persistência)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSessionContext.mockResolvedValue({
      tenantId: TENANT_ID,
      isPlatformAdmin: false,
      user: { id: USER_ID, email: "cliente@aurora.com.br" },
    });
  });

  describe("Proteção de autenticação (401 sem sessão)", () => {
    beforeEach(() => {
      mockGetSessionContext.mockResolvedValue(null);
    });

    it("recusa todas as 7 rotas novas com 401 quando não autenticado", async () => {
      const responses = await Promise.all([
        monthlyRoute.POST(jsonReq("/api/planner/monthly", { brandId: BRAND_ID })),
        campaign360Route.POST(
          jsonReq("/api/planner/campaign360", { brandId: BRAND_ID, campaignIdea: "Campanha de inverno para clientes" }),
        ),
        scheduleBatchRoute.POST(
          jsonReq("/api/planner/schedule-batch", { brandId: BRAND_ID, items: [] }),
        ),
        geoVisibilityRoute.POST(
          jsonReq("/api/geo/visibility", { brandId: BRAND_ID, queries: ["melhor clínica em SP"] }),
        ),
        hookCoversRoute.POST(
          jsonReq("/api/studio/hook-covers", { title: "Como evitar erros no skincare" }),
        ),
        brandRewriteRoute.POST(
          jsonReq("/api/brand/rewrite", { brandId: BRAND_ID, text: "Texto para reescrever no tom da marca" }),
        ),
        socialProofRoute.POST(
          jsonReq("/api/brand/social-proof", {
            brandId: BRAND_ID,
            testimonial: "Adorei o atendimento, resolveu minha dor em 2 semanas!",
          }),
        ),
      ]);

      for (const res of responses) {
        expect(res.status).toBe(401);
      }
    });
  });

  describe("Validação de entrada (422) e créditos insuficientes (402)", () => {
    it("retorna 422 para payload inválido no Planejador, Campanha 360° e Schedule Batch", async () => {
      const r1 = await monthlyRoute.POST(jsonReq("/api/planner/monthly", { brandId: "nao-e-uuid" }));
      const r2 = await campaign360Route.POST(
        jsonReq("/api/planner/campaign360", { brandId: BRAND_ID, campaignIdea: "curto" }),
      );
      const r3 = await scheduleBatchRoute.POST(
        jsonReq("/api/planner/schedule-batch", {
          brandId: BRAND_ID,
          preferredTime: "99:99",
          items: [],
        }),
      );

      expect(r1.status).toBe(422);
      expect(r2.status).toBe(422);
      expect(r3.status).toBe(422);
    });

    it("retorna 402 e não gera nem salva quando faltam créditos no Planejador 30 Dias", async () => {
      const { client, insertedKnowledge } = makeSupabaseStub();
      const { admin, rpcCalls } = makeAdminStub({ message: "insufficient_credits" });
      mockCreateSupabaseServerClient.mockResolvedValue(client);
      mockCreateSupabaseAdminClient.mockReturnValue(admin);

      const res = await monthlyRoute.POST(jsonReq("/api/planner/monthly", { brandId: BRAND_ID }));
      expect(res.status).toBe(402);
      expect(rpcCalls).toHaveLength(1);
      expect(rpcCalls[0]?.params.p_delta).toBe(-2);
      expect(insertedKnowledge).toHaveLength(0);
    });
  });

  describe("Fluxo completo + persistência automática com RLS", () => {
    it("POST /api/planner/monthly debita 2 cr, gera plano e persiste em knowledge_chunks", async () => {
      const { client, insertedKnowledge } = makeSupabaseStub();
      const { admin, rpcCalls } = makeAdminStub();
      mockCreateSupabaseServerClient.mockResolvedValue(client);
      mockCreateSupabaseAdminClient.mockReturnValue(admin);

      const res = await monthlyRoute.POST(
        jsonReq("/api/planner/monthly", { brandId: BRAND_ID, monthFocus: "Atrair novos pacientes" }),
      );
      const data = (await res.json()) as {
        id: string | null;
        savedAt: string;
        items: unknown[];
        creditsCharged: number;
      };

      expect(res.status).toBe(200);
      expect(data.creditsCharged).toBe(2);
      expect(data.items.length).toBeGreaterThanOrEqual(6);
      expect(data.id).toBeTruthy();
      expect(rpcCalls[0]?.params.p_delta).toBe(-2);
      expect(insertedKnowledge).toHaveLength(1);
      expect(insertedKnowledge[0]?.tenant_id).toBe(TENANT_ID);
      expect(insertedKnowledge[0]?.brand_id).toBe(BRAND_ID);
      expect(insertedKnowledge[0]?.source_type).toBe("serp_insight");
      expect((insertedKnowledge[0]?.metadata as { kind?: string })?.kind).toBe("editorial_plan_30d");
    });

    it("POST /api/planner/campaign360 debita 2 cr e salva histórico da campanha", async () => {
      const { client, insertedKnowledge } = makeSupabaseStub();
      const { admin, rpcCalls } = makeAdminStub();
      mockCreateSupabaseServerClient.mockResolvedValue(client);
      mockCreateSupabaseAdminClient.mockReturnValue(admin);

      const res = await campaign360Route.POST(
        jsonReq("/api/planner/campaign360", {
          brandId: BRAND_ID,
          campaignIdea: "Semana da pele saudável com avaliação preventiva",
        }),
      );
      const data = (await res.json()) as {
        id: string | null;
        result: { pieces: unknown[]; whatsappMessage: string };
        creditsCharged: number;
      };

      expect(res.status).toBe(200);
      expect(data.creditsCharged).toBe(2);
      expect(data.result.pieces).toHaveLength(3);
      expect(data.result.whatsappMessage).toContain("Clínica Aurora");
      expect(rpcCalls[0]?.params.p_delta).toBe(-2);
      expect((insertedKnowledge[0]?.metadata as { kind?: string })?.kind).toBe("campaign_360");
    });

    it("POST /api/geo/visibility debita 2 cr e salva snapshot de GEO Score com performance_score", async () => {
      const { client, insertedKnowledge } = makeSupabaseStub();
      const { admin, rpcCalls } = makeAdminStub();
      mockCreateSupabaseServerClient.mockResolvedValue(client);
      mockCreateSupabaseAdminClient.mockReturnValue(admin);

      const res = await geoVisibilityRoute.POST(
        jsonReq("/api/geo/visibility", {
          brandId: BRAND_ID,
          queries: ["melhor clínica dermatológica em SP", "como escolher dermatologista"],
        }),
      );
      const data = (await res.json()) as {
        id: string | null;
        report: { score: number; checks: unknown[] };
        creditsCharged: number;
      };

      expect(res.status).toBe(200);
      expect(data.creditsCharged).toBe(2);
      expect(data.report.score).toBeGreaterThanOrEqual(0);
      expect(data.report.score).toBeLessThanOrEqual(100);
      expect(data.report.checks).toHaveLength(2);
      expect(rpcCalls[0]?.params.p_delta).toBe(-2);
      expect((insertedKnowledge[0]?.metadata as { kind?: string })?.kind).toBe(
        "geo_visibility_snapshot",
      );
      expect(typeof insertedKnowledge[0]?.performance_score).toBe("number");
    });

    it("POST /api/studio/hook-covers debita 1 cr e devolve 3 capas comportamentais A/B", async () => {
      const { client } = makeSupabaseStub();
      const { admin, rpcCalls } = makeAdminStub();
      mockCreateSupabaseServerClient.mockResolvedValue(client);
      mockCreateSupabaseAdminClient.mockReturnValue(admin);

      const res = await hookCoversRoute.POST(
        jsonReq("/api/studio/hook-covers", {
          assetId: "55555555-5555-4555-8555-555555555555",
          currentTitle: "3 sinais de que sua rotina trava resultados",
          currentBody: "Veja como destravar com passos simples.",
        }),
      );
      const data = (await res.json()) as {
        variants: { bias: string; author: string; title: string; body: string }[];
        creditsCharged: number;
      };

      expect(res.status).toBe(200);
      expect(data.creditsCharged).toBe(1);
      expect(data.variants).toHaveLength(3);
      expect(rpcCalls[0]?.params.p_delta).toBe(-1);
    });

    it("POST /api/planner/schedule-batch agenda pautas em Seg/Qua/Sex sem cobrar créditos", async () => {
      const { client, insertedAssets } = makeSupabaseStub();
      mockCreateSupabaseServerClient.mockResolvedValue(client);

      const res = await scheduleBatchRoute.POST(
        jsonReq("/api/planner/schedule-batch", {
          brandId: BRAND_ID,
          startDate: "2026-12-07",
          preferredTime: "10:00",
          items: [
            {
              week: 1,
              funnelStage: "Atração",
              assetType: "typo_carousel",
              formatLabel: "Carrossel",
              title: "Pauta 1",
              hook: "Gancho 1",
              objective: "Objetivo 1",
            },
            {
              week: 1,
              funnelStage: "Storytelling",
              assetType: "short_script_kit",
              formatLabel: "Roteiro",
              title: "Pauta 2",
              hook: "Gancho 2",
              objective: "Objetivo 2",
            },
            {
              week: 1,
              funnelStage: "Oferta",
              assetType: "single_creative",
              formatLabel: "Post",
              title: "Pauta 3",
              hook: "Gancho 3",
              objective: "Objetivo 3",
            },
          ],
        }),
      );
      const data = (await res.json()) as { scheduledCount: number; startDate: string };

      expect(res.status).toBe(200);
      expect(data.scheduledCount).toBe(3);
      expect(insertedAssets).toHaveLength(3);
      expect(mockRevalidatePath).toHaveBeenCalledWith("/schedule");

      const dates = insertedAssets.map(
        (row) =>
          ((row.content_payload as { _schedule?: { scheduledFor?: string } })?._schedule
            ?.scheduledFor ?? ""),
      );
      expect(dates).toEqual(["2026-12-07T10:00", "2026-12-09T10:00", "2026-12-11T10:00"]);
      for (const row of insertedAssets) {
        expect(String(row.thread_id)).toMatch(/^planner-slot-/);
        expect(row.credits_charged).toBe(0);
      }
    });
  });
});
