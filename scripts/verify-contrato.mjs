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

console.log("verify:contrato ok");
