/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // O gerador de PDF do contrato roda no Node como está; empacotado pelo webpack ele quebra.
    serverComponentsExternalPackages: ["@react-pdf/renderer"],
    // O pdfkit lê as fontes padrão (Helvetica) do disco na hora de gerar, por caminho
    // montado em tempo de execução — o rastreio da Vercel não vê e deixa de fora, e o
    // PDF dá 500 só em produção. Há duas cópias do pdfkit; vão as duas.
    // Toda rota que gera o PDF: a prévia, o link do cliente (confirmar envia) e a
    // lista da agência (botão de reenvio) e o aditivo (criar envia).
    outputFileTracingIncludes: {
      "/agencia/contratos/[id]/pdf": ["./node_modules/**/pdfkit/js/standard-fonts/**"],
      "/agencia/contratos": ["./node_modules/**/pdfkit/js/standard-fonts/**"],
      "/agencia/contratos/[id]/aditivo": ["./node_modules/**/pdfkit/js/standard-fonts/**"],
      "/c/[token]": ["./node_modules/**/pdfkit/js/standard-fonts/**"],
    },
  },
};

export default nextConfig;
