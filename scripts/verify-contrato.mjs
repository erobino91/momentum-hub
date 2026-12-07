/**
 * Verificação do contrato automático — validações do link do cliente e o texto
 * do valor no Anexo I. Não chama Receita, Assinafy nem o banco.
 *
 * Uso:  node scripts/verify-contrato.mjs
 */

import assert from "node:assert/strict";

const c = await import("../src/lib/contrato.ts");

// CNPJ/CPF: dígito verificador de verdade, não só tamanho.
assert.equal(c.cnpjValido("42281369000160"), true);
assert.equal(c.cnpjValido("42281369000193"), false); // o ditado errado de 02/12
assert.equal(c.cnpjValido("11111111111111"), false);
assert.equal(c.cpfValido("39053344705"), true);
assert.equal(c.cpfValido("39053344706"), false);
assert.equal(c.cpfValido("00000000000"), false);

assert.equal(c.whatsappValido("11971303058"), true);
assert.equal(c.whatsappValido("5511971303058"), true);
assert.equal(c.whatsappValido("971303058"), false);

// Valor escalonado como sai no contrato.
assert.equal(c.descreverValores([{ valor: 900, meses: null }]), "R$ 900,00");
assert.equal(
  c.descreverValores([{ valor: 800, meses: 3 }, { valor: 1500, meses: null }]),
  "R$ 800,00 do 1º ao 3º mês; R$ 1.500,00 a partir do 4º mês",
);
assert.equal(
  c.descreverValores([{ valor: 0.5, meses: 1 }, { valor: 2, meses: null }]),
  "R$ 0,50 no 1º mês; R$ 2,00 a partir do 2º mês",
);

assert.equal(c.erroFaixas([{ valor: 900, meses: null }]), null);
assert.ok(c.erroFaixas([{ valor: 800, meses: null }, { valor: 1500, meses: null }]));
assert.ok(c.erroFaixas([{ valor: 0, meses: null }]));
assert.ok(c.erroFaixas([]));

assert.equal(
  c.linhaServico("marketplaces", "iFood, 99Food"),
  "Gestão de marketplaces de delivery (iFood, 99Food): otimização do cardápio, preços, combos e promoções da plataforma, análise de desempenho.",
);
assert.equal(c.linhaServico("nao-existe"), null);

// Aditivo vem marcado com os serviços de hoje.
assert.deepEqual(
  c.servicosMarcados([c.linhaServico("meta"), c.linhaServico("marketplaces", "iFood, 99Food"), "Linha que não é do catálogo"]),
  { meta: "", marketplaces: "iFood, 99Food" },
);
assert.deepEqual(c.servicosMarcados(["Planejamento de ofertas e calendário promocional: mensal."]), { ofertas: "" }); // texto antigo

// Contrato assinado → empresa: slug e valores datados.
assert.equal(c.slugDe("Gironda's Burger"), "girondas-burger");
assert.equal(c.slugDe("Pão & Cia — São José"), "pao-cia-sao-jose");
assert.equal(c.slugDe("!!!"), "cliente");
// Início 15/12/2026, R$800 por 3 meses: dez, jan, fev a 800; março em diante 1.500.
assert.deepEqual(c.valoresDatados("2026-12-15", [{ valor: 800, meses: 3 }, { valor: 1500, meses: null }]), [
  { valor: 800, vigente_desde: "2026-12-01" },
  { valor: 1500, vigente_desde: "2027-03-01" },
]);
assert.deepEqual(c.valoresDatados("2027-01-31", [{ valor: 900, meses: null }]), [{ valor: 900, vigente_desde: "2027-01-01" }]);

// Webhook do Assinafy: assinatura Standard Webhooks e o que cada evento muda.
const { createHmac } = await import("node:crypto");
const a = await import("../src/lib/assinafy.ts");
const segredo = "whsec_" + Buffer.from("segredo-de-teste-32-bytes-000000").toString("base64");
const corpo = JSON.stringify({ event: "document_ready", object: { id: "doc1", type: "Document" } });
const assinar = (id, ts, b) =>
  "v1," + createHmac("sha256", Buffer.from(segredo.slice(6), "base64")).update(`${id}.${ts}.${b}`).digest("base64");
const ts = "1790000000";
const cab = { id: "msg1", timestamp: ts, assinatura: assinar("msg1", ts, corpo) };
assert.equal(a.webhookValido(corpo, cab, segredo, 1790000010), true);
assert.equal(a.webhookValido(corpo, { ...cab, assinatura: "v1,errado v1," + cab.assinatura.slice(3) }, segredo, 1790000010), true); // rotação: vale qualquer uma
assert.equal(a.webhookValido(corpo + " ", cab, segredo, 1790000010), false); // corpo alterado
assert.equal(a.webhookValido(corpo, cab, segredo, 1790000400), false); // replay: 400 s depois
assert.equal(a.webhookValido(corpo, { ...cab, assinatura: null }, segredo, 1790000010), false);
assert.equal(a.webhookValido(corpo, cab, "", 1790000010), false); // sem segredo configurado

assert.deepEqual(a.lerEventoAssinafy(JSON.parse(corpo)), { tipo: "assinado", documentId: "doc1" });
assert.deepEqual(
  a.lerEventoAssinafy({ event: "signer_rejected_document", object: { id: "doc1", type: "Document" } }),
  { tipo: "recusado", documentId: "doc1" },
);
assert.equal(a.lerEventoAssinafy({ event: "signer_viewed_document", object: { id: "doc1", type: "Document" } }), null);
assert.equal(a.lerEventoAssinafy({ event: "document_ready", object: { id: "s1", type: "Signer" } }), null);
assert.equal(a.lerEventoAssinafy(null), null);

// Onboarding no ClickUp: texto do modelo sem o aviso, datas e mapa de serviços.
const cu = await import("../src/lib/clickup.ts");
const NL = String.fromCharCode(10);
const modeloTxt = ["> **Modelo — não duplicar.** x", "> segue", "", "**A regra:** y", "> citação no meio fica"].join(NL);
assert.equal(cu.semAvisoDeModelo(modeloTxt), ["**A regra:** y", "> citação no meio fica"].join(NL));
assert.equal(cu.semAvisoDeModelo("sem aviso"), "sem aviso");
assert.equal(new Date(cu.diaEmMs("2026-12-07", 90)).toISOString().slice(0, 10), "2027-03-07");
for (const s of c.SERVICOS) if (s.chave !== "relatorio") assert.ok(cu.SUBTASK_DO_SERVICO[s.chave], `serviço ${s.chave} sem subtask no onboarding`);

console.log("verify:contrato ok");
