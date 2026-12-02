/** @type {import('next').NextConfig} */
const nextConfig = {
  // O gerador de PDF do contrato roda no Node como está; empacotado pelo webpack ele quebra.
  experimental: { serverComponentsExternalPackages: ["@react-pdf/renderer"] },
};

export default nextConfig;
