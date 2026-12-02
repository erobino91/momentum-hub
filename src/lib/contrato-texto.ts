/**
 * O texto do contrato MMT, travado no hub.
 *
 * Fonte editável: o documento "Contrato MMT" no Claude Docs
 * (claude.ai/artifact/5uB6myYM7JoPdHDnJnmus4). Mudou lá → muda aqui, e só aqui:
 * o PDF de todo contrato novo sai deste arquivo. Contrato já assinado não muda.
 *
 * Sem imports `@/`: o script de verificação importa direto no Node.
 */

export const CONTRATADA = {
  razao: "42.281.369 LUIS HENRIQUE TOMAZINI FOSSALUSSA",
  fantasia: "Momentum Digital",
  cnpj: "42.281.369/0001-60",
  endereco: "Rua Silva Jardim, 535, Patrimônio de São João Batista, Olímpia/SP, CEP 15400-041",
  representante: "Luis Henrique Tomazini Fossalussa",
  /** Onde chega o convite do Assinafy para a MMT assinar. */
  email: "financeiro@mmtdigital.com.br",
};

/** Parágrafo com rótulo em negrito na frente ("Parágrafo primeiro –"), ou lista numerada. */
export type Bloco = { rotulo?: string; texto: string } | { lista: string[] };
export type Clausula = { titulo: string; blocos: Bloco[] };

export const CLAUSULAS: Clausula[] = [
  {
    titulo: "Cláusula 1ª – Do objeto",
    blocos: [
      { texto: "A CONTRATADA prestará ao CLIENTE os serviços de marketing digital listados no Anexo I, valendo-se da melhor técnica e dos princípios da boa-fé e da probidade." },
      { rotulo: "Parágrafo primeiro –", texto: "Os serviços são de meio. A CONTRATADA se obriga a executá-los com diligência, mas não garante volume de vendas, faturamento, número de pedidos, retorno sobre investimento ou qualquer outro resultado, que dependem também de fatores fora do seu controle (produto, preço, atendimento, operação do CLIENTE e regras das plataformas)." },
      { rotulo: "Parágrafo segundo –", texto: "Serviços que não constem do Anexo I não estão incluídos e, se solicitados, serão orçados à parte." },
      { rotulo: "Parágrafo terceiro –", texto: "Os serviços são prestados sem exclusividade, podendo a CONTRATADA atender terceiros, desde que não haja conflito de interesses com o CLIENTE." },
    ],
  },
  {
    titulo: "Cláusula 2ª – Da remuneração",
    blocos: [
      { texto: "Pelos serviços, o CLIENTE pagará à CONTRATADA o valor mensal, no vencimento e na forma definidos no Anexo I, mediante cobrança (PIX, boleto ou cartão) emitida pela CONTRATADA." },
      { rotulo: "Parágrafo primeiro –", texto: "O valor remunera exclusivamente os serviços da CONTRATADA. Investimento em mídia, taxas e comissões das plataformas, ferramentas e demais custos de terceiros são de responsabilidade do CLIENTE e pagos por ele diretamente a esses terceiros." },
      { rotulo: "Parágrafo segundo –", texto: "A CONTRATADA informará ao CLIENTE, com antecedência, qualquer custo adicional necessário à execução dos serviços. O não pagamento desses custos pelo CLIENTE poderá impedir a execução, sem responsabilidade da CONTRATADA." },
      { rotulo: "Parágrafo terceiro –", texto: "Este contrato não gera vínculo empregatício entre as partes nem entre o CLIENTE e os colaboradores da CONTRATADA." },
    ],
  },
  {
    titulo: "Cláusula 3ª – Do reajuste",
    blocos: [
      { texto: "Ao fim de cada período de vigência (Cláusula 4ª), e no mínimo uma vez por ano, o valor mensal poderá ser reajustado ou renegociado pelas partes, considerando o tempo de contrato, o escopo e a variação de custos." },
      { rotulo: "Parágrafo primeiro –", texto: "A CONTRATADA comunicará o novo valor por escrito com pelo menos 20 (vinte) dias de antecedência do fim do período, para que o CLIENTE possa decidir pela continuidade dentro do prazo do aviso da Cláusula 4ª." },
      { rotulo: "Parágrafo segundo –", texto: "Valores já definidos no Anexo I para períodos futuros (valores escalonados) valem automaticamente nas datas ali previstas, sem nova comunicação." },
    ],
  },
  {
    titulo: "Cláusula 4ª – Do prazo, da renovação e do aviso de saída",
    blocos: [
      { texto: "O contrato tem o prazo inicial definido no Anexo I, contado da data de início ali indicada. Ao fim de cada período, renova-se automaticamente por período igual, salvo aviso de não renovação." },
      { rotulo: "Parágrafo primeiro –", texto: "A parte que não quiser renovar deve avisar a outra por escrito com pelo menos 15 (quinze) dias de antecedência do fim do período em curso." },
      { rotulo: "Parágrafo segundo –", texto: "Se o CLIENTE avisar depois desse prazo, o contrato se encerra ao fim do mês seguinte, e o CLIENTE pagará integralmente a mensalidade desse mês, durante o qual a CONTRATADA seguirá à disposição para prestar os serviços. Nesse caso não se aplica a multa da Cláusula 5ª." },
    ],
  },
  {
    titulo: "Cláusula 5ª – Da saída antes do fim do período",
    blocos: [
      { texto: "O CLIENTE que encerrar o contrato antes do fim do período em curso, fora da hipótese do parágrafo segundo da Cláusula 4ª, pagará à CONTRATADA multa no valor definido no Anexo I, além das mensalidades já vencidas." },
      { rotulo: "Parágrafo único –", texto: "Não há multa quando o encerramento decorrer de descumprimento deste contrato pela CONTRATADA." },
    ],
  },
  {
    titulo: "Cláusula 6ª – Da suspensão por falta de pagamento",
    blocos: [
      { texto: "Com mensalidade em atraso há mais de 10 (dez) dias, a CONTRATADA poderá, após aviso por escrito, suspender os serviços até a regularização, sem que isso suspenda as mensalidades seguintes nem configure descumprimento seu." },
      { rotulo: "Parágrafo único –", texto: "Atraso superior a 30 (trinta) dias permite à CONTRATADA encerrar o contrato por inadimplência, sendo devidos os valores em aberto e a multa da Cláusula 5ª." },
    ],
  },
  {
    titulo: "Cláusula 7ª – Das contas, acessos e verba",
    blocos: [
      { texto: "Contas de anúncio, páginas e perfis, pixels, contas de marketplaces (iFood, 99Food, Keeta e similares), cardápios digitais e ferramentas de CRM são de titularidade do CLIENTE, que deve mantê-los em seu nome e com meio de pagamento próprio. A CONTRATADA atua neles como parceira ou administradora." },
      { rotulo: "Parágrafo primeiro –", texto: "Ao fim do contrato, a CONTRATADA removerá seus acessos em até 10 (dez) dias, e o CLIENTE poderá manter as campanhas, configurações e materiais produzidos durante a vigência, desde que os serviços estejam quitados." },
      { rotulo: "Parágrafo segundo –", texto: "A CONTRATADA não responde por bloqueios, restrições, quedas ou mudanças de regra das plataformas, nem por cobranças feitas por elas ao CLIENTE." },
    ],
  },
  {
    titulo: "Cláusula 8ª – Das responsabilidades das partes",
    blocos: [
      { texto: "Cabe à CONTRATADA:" },
      { lista: [
        "Executar os serviços do Anexo I com a melhor técnica.",
        "Manter sigilo sobre senhas, dados e informações do CLIENTE, durante e após o contrato.",
        "Informar previamente custos adicionais necessários à execução.",
        "Enviar relatório mensal dos serviços, quando previsto no Anexo I.",
      ] },
      { texto: "Cabe ao CLIENTE:" },
      { lista: [
        "Fornecer os acessos, informações (preços, cardápio, horários, estoque) e materiais (fotos, vídeos, logotipo) necessários à execução.",
        "Aprovar ou ajustar ofertas, preços e peças enviados pela CONTRATADA em até 2 (dois) dias úteis; sem resposta nesse prazo, a execução pode ser adiada sem responsabilidade da CONTRATADA.",
        "Honrar ofertas, preços e condições que aprovou e que foram publicados.",
        "Não alterar campanhas, cardápios ou configurações geridos pela CONTRATADA sem avisá-la, respondendo pelos efeitos dessas alterações.",
        "Pagar a remuneração na forma combinada.",
      ] },
    ],
  },
  {
    titulo: "Cláusula 9ª – Da proteção de dados (LGPD)",
    blocos: [
      { texto: "Quanto aos dados pessoais dos consumidores do CLIENTE (nome, telefone, e-mail, histórico de pedidos e similares), o CLIENTE é o controlador e a CONTRATADA é operadora, nos termos da Lei nº 13.709/2018." },
      { rotulo: "Parágrafo primeiro –", texto: "A CONTRATADA tratará esses dados apenas para executar os serviços deste contrato, conforme as instruções do CLIENTE, sem compartilhá-los com terceiros alheios à execução." },
      { rotulo: "Parágrafo segundo –", texto: "Cabe ao CLIENTE garantir a base legal para o uso dos dados em ações de marketing, inclusive o consentimento dos consumidores quando exigido." },
      { rotulo: "Parágrafo terceiro –", texto: "Ao fim do contrato, a CONTRATADA excluirá as cópias desses dados sob sua guarda, salvo obrigação legal de mantê-las." },
    ],
  },
  {
    titulo: "Cláusula 10ª – Do uso como case",
    blocos: [
      { texto: "O CLIENTE autoriza a CONTRATADA a citar seu nome e marca e a divulgar peças produzidas e resultados dos serviços (em percentuais ou números agregados) em portfólio, site, redes sociais e apresentações comerciais." },
      { rotulo: "Parágrafo único –", texto: "A autorização pode ser revogada a qualquer tempo por escrito, sem efeito sobre o que já tiver sido publicado." },
    ],
  },
  {
    titulo: "Cláusula 11ª – Das disposições gerais",
    blocos: [
      { texto: "Se alguma cláusula for considerada nula ou inaplicável, as demais seguem válidas." },
      { rotulo: "Parágrafo primeiro –", texto: "Este contrato e seus anexos representam o acordo completo entre as partes e substituem propostas, mensagens e conversas anteriores, escritas ou verbais, sobre o mesmo objeto. Alterações só valem por escrito." },
      { rotulo: "Parágrafo segundo –", texto: "Valem como comunicação por escrito as mensagens enviadas ao WhatsApp ou ao e-mail indicados no Anexo I." },
      { rotulo: "Parágrafo terceiro –", texto: "O contrato obriga as partes e seus sucessores. As partes declaram que tiveram tempo e condições para avaliar todas as cláusulas, livres de coação ou lesão (art. 157 do Código Civil)." },
      { rotulo: "Parágrafo quarto –", texto: "As partes reconhecem como válida a assinatura deste contrato por meio eletrônico (art. 10, § 2º, da MP nº 2.200-2/2001 e Lei nº 14.063/2020)." },
    ],
  },
  {
    titulo: "Cláusula 12ª – Do foro",
    blocos: [
      { texto: "Fica eleito o foro da Comarca de Olímpia/SP para resolver qualquer questão deste contrato, com renúncia a qualquer outro, por mais privilegiado que seja." },
    ],
  },
];

export const ASSINATURA =
  "Por estarem de acordo, as partes assinam este contrato eletronicamente, por plataforma de assinatura eletrônica que confere a integridade do documento, dispensadas as testemunhas (art. 784, § 4º, do Código de Processo Civil).";
