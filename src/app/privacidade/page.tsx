import type { Metadata } from "next";
import { LegalDocument, type LegalSection } from "@/components/legal/legal-document";

export const metadata: Metadata = {
  title: "Política de Privacidade (LGPD)",
  description:
    "Como a Kitefy coleta, usa, compartilha e protege dados pessoais e de marca, em conformidade com a LGPD. Sem acesso às suas redes sociais e sem uso dos seus dados para treinar modelos.",
  alternates: { canonical: "https://www.kitefy.com.br/privacidade" },
};

const SECTIONS: LegalSection[] = [
  {
    title: "1. Quem é o controlador",
    paragraphs: [
      "A Kitefy é operada pela M3D Multidev, controladora dos dados pessoais tratados na plataforma. Contato do encarregado (DPO): suporte@m3dmultidev.com.br.",
    ],
  },
  {
    title: "2. Dados que coletamos",
    paragraphs: [
      "Conta: nome, e-mail, senha (armazenada apenas de forma criptografada pelo provedor de autenticação) e, se você entrar com Google, nome, e-mail e foto de perfil fornecidos pelo Google. Não recebemos acesso a Gmail, Drive ou outros serviços.",
      "Marca: nome, site ou perfil público, logomarca, cores, fontes, público-alvo, tom de voz, proposta de valor, ofertas, objeções, frases típicas de clientes que você informar, fatos do negócio, personas e regiões de atuação.",
      "Conteúdo: objetivos que você digita, textos, imagens e carrosséis gerados, edições feitas no editor, planejamentos, campanhas, agenda e análises de concorrentes.",
      "Desempenho: métricas que você informa manualmente, importa por planilha CSV ou envia pela integração com Google Analytics 4 (impressões, visualizações, salvamentos, cliques).",
      "Pagamento: identificadores de assinatura e transações do Mercado Pago, plano e valor. Não armazenamos número de cartão.",
      "Dados técnicos: endereço IP, navegador e registros de acesso necessários para segurança e prevenção de fraude.",
    ],
  },
  {
    title: "3. Dados que não coletamos",
    paragraphs: [
      "Não pedimos nem guardamos login, senha ou tokens das suas redes sociais.",
      "Não coletamos biometria facial ou de voz e não oferecemos avatar, clonagem de voz ou vídeo com rosto de pessoas reais.",
      "Não usamos seus dados nem seus conteúdos para treinar modelos de inteligência artificial próprios ou de terceiros.",
      "Pedimos que você não insira dados sensíveis de clientes (por exemplo, informações de saúde de pacientes identificáveis) nos campos da marca.",
    ],
  },
  {
    title: "4. Para que usamos os dados e bases legais",
    paragraphs: [
      "Execução de contrato (LGPD art. 7º, V): criar sua conta, entender sua marca, gerar e salvar conteúdos, aplicar o filtro publicitário, processar pagamentos e liberar créditos.",
      "Legítimo interesse (art. 7º, IX): segurança, prevenção a fraude, melhoria do produto com dados agregados, aprendizado das aberturas que funcionam melhor na sua própria conta e envio do lembrete semanal quando sua marca fica sem conteúdo novo — você pode pedir para não receber.",
      "Obrigação legal (art. 7º, II): guarda de registros fiscais e de acesso pelo prazo legal.",
      "Consentimento (art. 7º, I): comunicações de marketing, quando aplicável, revogável a qualquer momento.",
    ],
  },
  {
    title: "5. Inteligência artificial",
    paragraphs: [
      "Para gerar conteúdo, enviamos aos provedores de IA apenas o contexto necessário: informações da marca, objetivo da geração e trechos relevantes do seu histórico. As integrações são configuradas sem uso dos dados para treinamento dos modelos, conforme os termos comerciais de cada provedor.",
      "Também criamos representações matemáticas (vetores) dos materiais da marca para que a plataforma encontre o contexto certo em cada geração. Esses vetores ficam isolados na sua conta.",
      "Decisões automatizadas: a escolha de ângulos e estilos é automática, mas nenhum conteúdo é publicado sem sua revisão, e nenhuma decisão com efeito jurídico sobre você é tomada só por algoritmo.",
    ],
  },
  {
    title: "6. Com quem compartilhamos (operadores)",
    paragraphs: [
      "Supabase — banco de dados, autenticação e armazenamento privado de arquivos.",
      "Vercel — hospedagem da aplicação.",
      "Provedores de IA de texto e imagem — DeepSeek, Google (Gemini e Imagen) e SiliconFlow, conforme o recurso utilizado.",
      "Serper / Google — pesquisas de busca, enviando apenas o texto da consulta.",
      "Mercado Pago — processamento de pagamentos.",
      "Resend — envio de e-mails transacionais (confirmação, acesso e lembretes).",
      "IBGE — consultas a APIs públicas de dados demográficos, sem envio de dados pessoais.",
      "Alguns operadores mantêm servidores fora do Brasil. Nesses casos, a transferência internacional ocorre com base em cláusulas contratuais e garantias de proteção compatíveis com a LGPD (art. 33). Não vendemos dados pessoais.",
    ],
  },
  {
    title: "7. Cookies",
    paragraphs: [
      "Usamos apenas cookies essenciais para manter você conectado com segurança e lembrar preferências básicas. Não usamos cookies de publicidade de terceiros.",
    ],
  },
  {
    title: "8. Por quanto tempo guardamos",
    paragraphs: [
      "Dados da conta, marcas e conteúdos ficam guardados enquanto sua conta estiver ativa ou até você excluí-los.",
      "Ao excluir uma marca ou a conta, removemos conteúdos, arquivos, vetores e o histórico de geração. Registros fiscais e de pagamento são mantidos de forma anonimizada pelo prazo legal, sem vínculo com você.",
      "Registros de acesso são mantidos por 6 meses, conforme o Marco Civil da Internet.",
    ],
  },
  {
    title: "9. Seus direitos (LGPD art. 18)",
    paragraphs: [
      "Confirmação e acesso: baixe uma cópia completa dos seus dados em Configurações → Privacidade.",
      "Correção: edite conta, marca, tom de voz e informações diretamente na plataforma.",
      "Eliminação: exclua uma marca ou a conta inteira em Configurações → Privacidade.",
      "Portabilidade, informação sobre compartilhamento, revogação de consentimento e oposição: solicite pelo e-mail suporte@m3dmultidev.com.br. Respondemos em até 15 dias.",
      "Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).",
    ],
  },
  {
    title: "10. Como protegemos",
    paragraphs: [
      "Cada conta é isolada no banco de dados por regras de segurança em nível de linha: um cliente não consegue ver dados de outro.",
      "Arquivos e logomarcas ficam em armazenamento privado e são acessados por links temporários.",
      "Chaves de acesso ficam somente nos servidores; pagamentos são confirmados com verificação de assinatura digital antes de liberar créditos.",
      "Em caso de incidente de segurança com risco relevante, comunicaremos os titulares afetados e a ANPD nos prazos legais.",
    ],
  },
  {
    title: "11. Crianças e adolescentes",
    paragraphs: [
      "A Kitefy não é destinada a menores de 18 anos e não coleta intencionalmente dados de crianças ou adolescentes.",
    ],
  },
  {
    title: "12. Alterações desta Política",
    paragraphs: [
      "Podemos atualizar esta Política para refletir novos recursos, operadores ou exigências legais. Mudanças relevantes serão comunicadas por e-mail ou na plataforma.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalDocument
      title="Política de Privacidade"
      updatedAt="2 de dezembro de 2026"
      intro="Sua marca é seu ativo mais valioso. Aqui explicamos, sem letras miúdas, quais dados usamos, por quê, com quem compartilhamos e como você controla tudo — em conformidade com a Lei 13.709/2018 (LGPD)."
      sections={SECTIONS}
    />
  );
}
