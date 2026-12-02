import type { Metadata } from "next";
import { LegalDocument, type LegalSection } from "@/components/legal/legal-document";
import { CREDIT_TOPUP_PACKS, PLANS, formatBRL } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description:
    "Condições de uso da Kitefy: planos, créditos, estorno automático, cancelamento sem fidelidade, responsabilidade editorial, imagens geradas por IA e propriedade do conteúdo.",
  alternates: { canonical: "https://www.kitefy.com.br/termos" },
};

const start = PLANS.essential;
const lift = PLANS.pro;
const flow = PLANS.agency;
const extra50 = CREDIT_TOPUP_PACKS.extra_50;
const extra100 = CREDIT_TOPUP_PACKS.extra_100;

const SECTIONS: LegalSection[] = [
  {
    title: "1. Aceite e quem somos",
    paragraphs: [
      "Estes Termos regem o uso da plataforma Kitefy (www.kitefy.com.br), desenvolvida e operada pela M3D Multidev. Ao criar uma conta, entrar com Google ou contratar um plano, você declara ter lido e concordado com estes Termos e com a Política de Privacidade.",
      "A Kitefy é destinada a pessoas maiores de 18 anos e a empresas, profissionais liberais e agências que atuam no Brasil. Quem aceita em nome de uma empresa declara ter poderes para isso.",
    ],
  },
  {
    title: "2. O que a Kitefy oferece",
    paragraphs: [
      "Um estúdio de marketing orgânico assistido por inteligência artificial que, a partir das informações da sua marca, gera: posts únicos, carrosséis editoriais e ilustrados, roteiros para Reels/TikTok/Stories, sequências para WhatsApp, artigos para Google e assistentes de IA, textos de página de vendas, planejamento editorial de 30 dias, Campanha 360°, capas A/B, Brand Book em PDF, análise de concorrentes, estudo de público (com dados públicos do IBGE) e radar de visibilidade em buscadores e IAs.",
      "Os conteúdos são entregues para edição no editor visual em camadas, cópia de texto e download (PNG, HTML e pacotes de arquivos). Recursos, formatos e limites podem evoluir; mudanças relevantes serão comunicadas na plataforma.",
    ],
  },
  {
    title: "3. O que a Kitefy não faz",
    paragraphs: [
      "Não publicamos automaticamente nas suas redes sociais e não pedimos login, senha ou tokens de Instagram, Facebook, TikTok, LinkedIn, X ou YouTube. A publicação é feita por você.",
      "Não criamos avatares digitais, vozes sintéticas, clonagem de voz ou vídeos com rosto de pessoas reais.",
      "Não garantimos resultados comerciais, número de seguidores, vendas, posição em buscadores ou citação por assistentes de IA. Esses resultados dependem de fatores fora do nosso controle.",
    ],
  },
  {
    title: "4. Conta e segurança de acesso",
    paragraphs: [
      "Você pode entrar com e-mail e senha, link mágico por e-mail ou conta Google. Mantenha suas credenciais em sigilo: atividades realizadas na sua conta são de sua responsabilidade.",
      "Cada conta pode cadastrar o número de marcas permitido pelo plano. As informações das marcas devem ser verdadeiras e você deve ter direito de usar logomarcas, nomes e materiais enviados.",
    ],
  },
  {
    title: "5. Planos, créditos e pacotes extras",
    paragraphs: [
      `Planos mensais vigentes: ${start.name} — ${formatBRL(start.priceCents)}/mês, ${start.monthlyCredits} créditos e ${start.maxBrands} marca; ${lift.name} — ${formatBRL(lift.priceCents)}/mês, ${lift.monthlyCredits} créditos e até ${lift.maxBrands} marcas; ${flow.name} — ${formatBRL(flow.priceCents)}/mês, ${flow.monthlyCredits} créditos e até ${flow.maxBrands} marcas.`,
      `Pacotes avulsos via Pix: +${extra50.credits} créditos por ${formatBRL(extra50.priceCents)} e +${extra100.credits} créditos por ${formatBRL(extra100.priceCents)}.`,
      "Cada formato consome créditos conforme a tabela publicada em www.kitefy.com.br/pricing no momento da geração. Os créditos são reservados no início da geração; se houver falha técnica que impeça a entrega, eles voltam automaticamente ao seu saldo.",
      "Trocar a direção de arte de um carrossel já gerado, editar textos no editor e baixar arquivos não consome créditos. Créditos não são convertidos em dinheiro, não são transferíveis entre contas e não têm valor fora da plataforma.",
    ],
  },
  {
    title: "6. Pagamento, renovação e cancelamento",
    paragraphs: [
      "A cobrança é feita em reais pelo Mercado Pago. Seus dados de cartão são informados diretamente no ambiente do Mercado Pago e não passam pela Kitefy. Os créditos são liberados após a confirmação do pagamento.",
      "A assinatura renova automaticamente a cada mês até que você cancele. O cancelamento pode ser feito a qualquer momento em Configurações, sem multa ou fidelidade, e interrompe as cobranças futuras. Os créditos do ciclo já pago continuam disponíveis até o fim desse ciclo.",
      "Direito de arrependimento: na primeira contratação, você pode desistir em até 7 dias (art. 49 do Código de Defesa do Consumidor) solicitando pelo canal de contato; o valor será devolvido, descontados os créditos já utilizados. Fora dessa hipótese, não há reembolso proporcional de mensalidades já pagas.",
      "Preços podem ser reajustados com aviso prévio mínimo de 30 dias; o novo valor só vale a partir do ciclo seguinte ao aviso.",
    ],
  },
  {
    title: "7. Conteúdo gerado por IA e responsabilidade editorial",
    paragraphs: [
      "Os textos e imagens são produzidos por modelos de inteligência artificial com base no contexto que você fornece. Eles podem conter imprecisões. Revise todo conteúdo antes de publicar.",
      "A plataforma aplica um filtro automático inspirado nas regras do CONAR para evitar promessas absolutas, garantias de resultado e outros riscos, mas esse filtro é um apoio e não substitui parecer jurídico, nem as normas dos conselhos profissionais (como CFM, CFO, CRP, OAB e afins). A responsabilidade pelo que for publicado é sua.",
      "Imagens ilustrativas geradas por IA não retratam pessoas, lugares ou resultados reais. Quando a regra do seu setor ou da plataforma de publicação exigir, sinalize que a imagem foi criada com IA.",
    ],
  },
  {
    title: "8. Uso aceitável",
    paragraphs: [
      "É proibido usar a Kitefy para: promessas enganosas de cura, ganho financeiro ou resultado garantido; conteúdo discriminatório, violento, sexual envolvendo menores ou que incentive crimes; desinformação; violação de marcas, direitos autorais ou imagem de terceiros; spam; tentativa de burlar limites, créditos ou a segurança da plataforma.",
      "Podemos suspender gerações ou contas que violem estas regras, com aviso quando possível.",
    ],
  },
  {
    title: "9. Propriedade intelectual",
    paragraphs: [
      "O conteúdo gerado a partir da sua marca é seu: você pode usá-lo, editar e publicar livremente, inclusive para fins comerciais. Você também continua dono das logomarcas, textos e materiais que enviar, e nos autoriza a processá-los apenas para prestar o serviço.",
      "O software, a marca Kitefy, os modelos de direção de arte, as instruções internas dos agentes e a biblioteca de conhecimento de marketing pertencem à M3D Multidev. Componentes de código aberto seguem suas próprias licenças (MIT, Apache-2.0, ISC, MPL-2.0 e SIL OFL).",
    ],
  },
  {
    title: "10. Leitura de sites e fontes públicas",
    paragraphs: [
      "Quando você informa o endereço do seu site ou de concorrentes, a plataforma lê somente páginas públicas, respeitando o arquivo robots.txt, sem executar scripts e sem acessar áreas restritas. Você declara que tem interesse legítimo nessa análise.",
      "Dados demográficos vêm de APIs públicas do IBGE e buscas usam ferramentas de pesquisa do Google; esses dados podem ter atrasos ou limitações próprias das fontes.",
    ],
  },
  {
    title: "11. Disponibilidade e limitação de responsabilidade",
    paragraphs: [
      "Trabalhamos para manter a plataforma estável, mas ela depende de provedores de hospedagem, banco de dados, pagamento e modelos de IA de terceiros, que podem ter instabilidades. Manutenções programadas serão avisadas quando possível.",
      "Na máxima extensão permitida em lei, nossa responsabilidade total fica limitada ao valor pago por você nos 3 meses anteriores ao evento, sem prejuízo dos direitos garantidos pelo Código de Defesa do Consumidor.",
    ],
  },
  {
    title: "12. Privacidade e LGPD",
    paragraphs: [
      "O tratamento de dados pessoais segue a Política de Privacidade e a Lei 13.709/2018 (LGPD). Você pode baixar todos os seus dados e excluir marcas ou a conta inteira a qualquer momento em Configurações → Privacidade.",
    ],
  },
  {
    title: "13. Encerramento da conta",
    paragraphs: [
      "Você pode excluir sua conta quando quiser. A exclusão remove marcas, conteúdos, arquivos e histórico, mantendo apenas registros fiscais anonimizados exigidos por lei.",
      "Podemos encerrar contas inativas por mais de 12 meses sem assinatura ativa, com aviso prévio por e-mail de 30 dias.",
    ],
  },
  {
    title: "14. Alterações destes Termos",
    paragraphs: [
      "Podemos atualizar estes Termos para refletir novos recursos ou exigências legais. Mudanças relevantes serão avisadas por e-mail ou na plataforma com antecedência mínima de 15 dias. Continuar usando a Kitefy após esse prazo significa concordar com a nova versão.",
    ],
  },
  {
    title: "15. Contato e foro",
    paragraphs: [
      "Dúvidas, cancelamentos ou solicitações: contato@kitefy.com.br.",
      "Aplica-se a legislação brasileira. Para consumidores, fica eleito o foro do domicílio do cliente; nos demais casos, o foro da sede da M3D Multidev.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalDocument
      title="Termos de Uso"
      updatedAt="2 de dezembro de 2026"
      intro="Escrevemos estes Termos em linguagem direta. Eles explicam o que a Kitefy faz, como funcionam créditos e pagamentos, quais são suas responsabilidades e as nossas."
      sections={SECTIONS}
    />
  );
}
