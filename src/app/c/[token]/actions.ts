"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clienteSecreto } from "@/lib/supabase/secreto";
import { enviarParaAssinatura } from "@/lib/contrato-envio";
import {
  buscarCnpj,
  cnpjValido,
  cpfValido,
  soDigitos,
  whatsappValido,
} from "@/lib/contrato";

/**
 * O link do cliente. Sem sessão: tudo passa pelo client secreto e toda escrita
 * filtra por token **e** por `aguardando_cliente` — depois de confirmado, o link
 * não muda mais nada.
 */

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "").trim();

function voltar(token: string, erro?: string): never {
  // Sem isto o navegador reaproveita a página antiga do cache do roteador e o
  // passo seguinte não aparece.
  revalidatePath(`/c/${token}`);
  redirect(`/c/${encodeURIComponent(token)}${erro ? `?erro=${encodeURIComponent(erro)}` : ""}`);
}

async function gravar(token: string, campos: Record<string, unknown>) {
  const { error } = await clienteSecreto()
    .from("contratos")
    .update(campos)
    .eq("token", token)
    .eq("status", "aguardando_cliente");
  if (error) voltar(token, "Não conseguimos salvar agora. Tente de novo em instantes.");
}

export async function buscarEmpresa(f: FormData) {
  const token = texto(f, "token");
  const cnpj = soDigitos(texto(f, "cnpj"));
  if (!cnpjValido(cnpj)) voltar(token, "Esse CNPJ não é válido. Confira os números.");

  const receita = await buscarCnpj(cnpj);
  if (!receita) voltar(token, "Não achamos esse CNPJ na Receita agora. Confira ou tente de novo em instantes.");
  if (!receita.ativa) voltar(token, "Esse CNPJ não está ativo na Receita.");

  await gravar(token, {
    cnpj,
    razao_social: receita.razao_social,
    nome_fantasia: receita.nome_fantasia,
    endereco: receita.endereco,
  });
  voltar(token);
}

export async function trocarEmpresa(f: FormData) {
  const token = texto(f, "token");
  await gravar(token, { cnpj: null, razao_social: null, nome_fantasia: null, endereco: null });
  voltar(token);
}

export async function confirmarDados(f: FormData) {
  const token = texto(f, "token");
  const nome = texto(f, "representante_nome");
  const cpf = soDigitos(texto(f, "representante_cpf"));
  const whatsapp = soDigitos(texto(f, "whatsapp"));
  const email = texto(f, "email").toLowerCase();
  const endereco = texto(f, "endereco").replace(/\s+/g, " ");

  // A Receita às vezes não tem rua nem número (MEI); o cliente completa.
  if (!/\d/.test(endereco.replace(/CEP[\s\d-]*/i, "")) || endereco.length < 15)
    voltar(token, "Complete o endereço da empresa com rua e número.");
  if (nome.split(/\s+/).length < 2) voltar(token, "Informe o nome completo de quem assina.");
  if (!cpfValido(cpf)) voltar(token, "Esse CPF não é válido. Confira os números.");
  if (!whatsappValido(whatsapp)) voltar(token, "Informe o WhatsApp com DDD.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) voltar(token, "Esse e-mail não parece certo.");

  const { data: atual } = await clienteSecreto()
    .from("contratos")
    .select("id, cnpj")
    .eq("token", token)
    .maybeSingle();
  if (!atual?.cnpj) voltar(token, "Busque o CNPJ da empresa primeiro.");

  await gravar(token, {
    endereco,
    representante_nome: nome,
    representante_cpf: cpf,
    whatsapp,
    email,
    status: "preenchido",
    preenchido_em: new Date().toISOString(),
  });
  // Falhou o envio? O cliente não precisa saber: a agência vê o erro e reenvia.
  await enviarParaAssinatura(atual.id).catch(() => null);
  voltar(token);
}
