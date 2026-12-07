/**
 * Contrato automático — o que é regra, sem tela.
 *
 * Sem imports `@/`: `verify-contrato.mjs` importa este arquivo direto no Node.
 */

/** Itens do Anexo I. A ordem aqui é a ordem no contrato. */
export const SERVICOS = [
  {
    chave: "meta",
    titulo: "Gestão de anúncios no Meta (Facebook e Instagram)",
    texto: "planejamento, criação e gestão das campanhas, análise de desempenho.",
  },
  {
    chave: "google",
    titulo: "Gestão de anúncios no Google",
    texto: "planejamento, gestão das campanhas e análise de desempenho.",
  },
  {
    chave: "marketplaces",
    titulo: "Gestão de marketplaces de delivery",
    texto: "otimização do cardápio, preços, combos e promoções da plataforma, análise de desempenho.",
    detalhe: "Quais (iFood, 99Food, Keeta)",
  },
  {
    chave: "cardapio",
    titulo: "Gestão do cardápio próprio / canal de pedidos",
    texto: "estrutura do cardápio, cupons e ofertas.",
    detalhe: "Plataforma",
  },
  {
    chave: "crm",
    titulo: "CRM e relacionamento",
    texto: "segmentação da base e campanhas de WhatsApp, SMS e e-mail.",
    detalhe: "Ferramenta",
  },
  {
    chave: "gmn",
    titulo: "Gestão do Google Meu Negócio",
    texto: "perfil, fotos, avaliações e postagens.",
  },
  {
    chave: "ofertas",
    titulo: "Conteúdo e ofertas",
    texto: "perfil, postagens, planejamento de ofertas e calendário promocional mensal.",
    // Como saía nos contratos até 07/12/2026 — o aditivo precisa reconhecer.
    antigo: "Planejamento de ofertas e calendário promocional",
  },
  {
    chave: "relatorio",
    titulo: "Relatório mensal de resultados",
    texto: "pelo portal da CONTRATADA.",
  },
] as const;

/** A linha do serviço como sai no contrato: "Título (detalhe): texto". */
export function linhaServico(chave: string, detalhe?: string | null) {
  const s = SERVICOS.find((x) => x.chave === chave);
  if (!s) return null;
  const d = detalhe?.trim();
  return `${s.titulo}${d ? ` (${d})` : ""}: ${s.texto}`;
}

/**
 * O caminho de volta de `linhaServico`: as linhas gravadas num contrato viram
 * {chave: detalhe} para o formulário do aditivo vir marcado como está hoje.
 */
export function servicosMarcados(linhas: string[]) {
  const marcados: Record<string, string> = {};
  for (const l of linhas) {
    const titulos = (x: (typeof SERVICOS)[number]) => ["antigo" in x ? x.antigo : null, x.titulo].filter(Boolean) as string[];
    const s = SERVICOS.find((x) => titulos(x).some((t) => l.startsWith(`${t}:`) || l.startsWith(`${t} (`)));
    if (!s) continue;
    const titulo = titulos(s).find((t) => l.startsWith(t))!;
    const m = l.slice(titulo.length).match(/^ \((.*)\):/);
    marcados[s.chave] = m ? m[1] : "";
  }
  return marcados;
}

export type Faixa = { valor: number; meses: number | null };

/**
 * Faixas válidas: valor > 0, toda faixa menos a última com meses ≥ 1, a última
 * sem fim. Devolve o erro em português ou null.
 */
export function erroFaixas(faixas: Faixa[]) {
  if (!faixas.length) return "Informe o valor mensal.";
  for (let i = 0; i < faixas.length; i++) {
    const f = faixas[i];
    if (!(f.valor > 0)) return "Valor precisa ser maior que zero.";
    const ultima = i === faixas.length - 1;
    if (ultima && f.meses !== null) return "A última faixa vale dali em diante.";
    if (!ultima && !(Number.isInteger(f.meses) && (f.meses as number) >= 1))
      return "Informe por quantos meses vale o valor inicial.";
  }
  return null;
}

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** "R$ 800,00 do 1º ao 3º mês; R$ 1.500,00 a partir do 4º mês" ou "R$ 900,00". */
export function descreverValores(faixas: Faixa[]) {
  if (faixas.length === 1) return reais(faixas[0].valor);
  let mes = 1;
  return faixas
    .map((f) => {
      const de = mes;
      if (f.meses === null) return `${reais(f.valor)} a partir do ${de}º mês`;
      mes += f.meses;
      const ate = mes - 1;
      return de === ate
        ? `${reais(f.valor)} no ${de}º mês`
        : `${reais(f.valor)} do ${de}º ao ${ate}º mês`;
    })
    .join("; ");
}

export function slugDe(nome: string) {
  return (
    nome
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "cliente"
  );
}

/**
 * Faixas do Anexo I → linhas de `billing_values`. A cobrança do mês pega o valor
 * vigente no vencimento; cada faixa vale a partir do dia 1 do seu primeiro mês
 * (mês 1 = mês do início), então o 4º mês cai no valor cheio qualquer que seja o
 * dia de vencimento.
 */
export function valoresDatados(inicio: string, faixas: Faixa[]) {
  const [ano, mes] = inicio.split("-").map(Number);
  let desloc = 0;
  return faixas.map((f) => {
    const d = new Date(Date.UTC(ano, mes - 1 + desloc, 1)).toISOString().slice(0, 10);
    desloc += f.meses ?? 0;
    return { valor: f.valor, vigente_desde: d };
  });
}

export const soDigitos = (s: string) => s.replace(/\D/g, "");

function dv(base: string, pesoInicial: number, volta: boolean) {
  let soma = 0;
  let peso = pesoInicial;
  for (const d of base) {
    soma += Number(d) * peso--;
    if (volta && peso < 2) peso = 9;
  }
  const r = soma % 11;
  return r < 2 ? 0 : 11 - r;
}

export function cnpjValido(c: string) {
  if (!/^\d{14}$/.test(c) || /^(\d)\1+$/.test(c)) return false;
  return (
    dv(c.slice(0, 12), 5, true) === Number(c[12]) &&
    dv(c.slice(0, 13), 6, true) === Number(c[13])
  );
}

export function cpfValido(c: string) {
  if (!/^\d{11}$/.test(c) || /^(\d)\1+$/.test(c)) return false;
  return (
    dv(c.slice(0, 9), 10, false) === Number(c[9]) &&
    dv(c.slice(0, 10), 11, false) === Number(c[10])
  );
}

/** WhatsApp brasileiro: DDD + número (10 ou 11 dígitos), com ou sem 55 na frente. */
export function whatsappValido(w: string) {
  const d = w.startsWith("55") && w.length >= 12 ? w.slice(2) : w;
  return /^[1-9]{2}9?\d{8}$/.test(d);
}

export type DadosReceita = {
  razao_social: string;
  nome_fantasia: string | null;
  endereco: string;
  ativa: boolean;
};

/** Dados públicos da Receita pela BrasilAPI. null = não achou ou a API caiu. */
export async function buscarCnpj(cnpj: string): Promise<DadosReceita | null> {
  const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, {
    headers: { "User-Agent": "momentum-hub" },
    cache: "no-store",
  }).catch(() => null);
  if (!r?.ok) return null;
  const j = await r.json();
  const cep = String(j.cep ?? "").replace(/^(\d{5})(\d{3})$/, "$1-$2");
  const endereco = [
    [j.descricao_tipo_de_logradouro, j.logradouro].filter(Boolean).join(" "),
    j.numero,
    j.complemento,
    j.bairro,
    j.municipio && j.uf ? `${j.municipio}/${j.uf}` : j.municipio,
    cep ? `CEP ${cep}` : null,
  ]
    .map((x) => (typeof x === "string" ? x.trim() : x))
    .filter(Boolean)
    .join(", ");
  return {
    razao_social: j.razao_social,
    nome_fantasia: j.nome_fantasia || null,
    endereco,
    ativa: j.descricao_situacao_cadastral === "ATIVA",
  };
}
