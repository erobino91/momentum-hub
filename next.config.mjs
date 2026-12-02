/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // O gerador de PDF do contrato roda no Node como está; empacotado pelo webpack ele quebra.
    serverComponentsExternalPackages: ["@react-pdf/renderer"],
    // O pdfkit lê as fontes padrão (Helvetica) do disco na hora de gerar, por caminho
    // montado em tempo de execução — o rastreio da Vercel não vê e deixa de fora, e o
    // PDF dá 500 só em produção. Há duas cópias do pdfkit; vão as duas.
    outputFileTracingIncludes: {
      "/agencia/contratos/[id]/pdf": ["./node_modules/**/pdfkit/js/standard-fonts/**"],
    },
  },
};

export default nextConfig;
