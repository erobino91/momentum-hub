import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { ASSINATURA, CLAUSULAS, CONTRATADA, type Bloco } from "./contrato-texto";
import { descreverValores, type Faixa } from "./contrato";

/**
 * O contrato preenchido em PDF: texto fixo de `contrato-texto.ts` + Anexo I com o
 * que a agência combinou e o que o cliente preencheu. Só servidor.
 *
 * Fonte Helvetica embutida no leitor de PDF (sem arquivo de fonte): cobre
 * acentos, ç, º, ª e §.
 */

// A hifenização padrão é do inglês e quebra "Digital" em "Dig-ital".
Font.registerHyphenationCallback((palavra) => [palavra]);

export type ContratoPdf = {
  servicos: string[];
  inicio: string;
  prazo_meses: number;
  dia_vencimento: number;
  forma_pagamento: string;
  valores: Faixa[];
  multa: string;
  condicoes: string | null;
  cnpj: string | null;
  razao_social: string | null;
  nome_fantasia: string | null;
  endereco: string | null;
  representante_nome: string | null;
  representante_cpf: string | null;
  whatsapp: string | null;
  email: string | null;
};

const VAZIO = "________________";
const FORMA: Record<string, string> = {
  pix: "PIX",
  boleto: "Boleto",
  cartao: "Cartão",
};
const dataBR = (iso: string) => iso.split("-").reverse().join("/");
const cnpjBR = (c: string) => c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
const cpfBR = (c: string) => c.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
const foneBR = (w: string) => {
  const d = w.startsWith("55") && w.length >= 12 ? w.slice(2) : w;
  return d.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
};
const meses = (n: number) => `${n} (${n === 1 ? "um" : extenso(n)}) ${n === 1 ? "mês" : "meses"}`;
function extenso(n: number) {
  const u = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze"];
  return u[n] ?? String(n);
}

const s = StyleSheet.create({
  pagina: { paddingTop: 56, paddingBottom: 64, paddingHorizontal: 60, fontFamily: "Helvetica", fontSize: 10, lineHeight: 1.45, color: "#111" },
  titulo: { fontFamily: "Helvetica-Bold", fontSize: 13, textAlign: "center", marginBottom: 18 },
  clausula: { fontFamily: "Helvetica-Bold", fontSize: 10.5, marginTop: 12, marginBottom: 4 },
  p: { marginBottom: 6, textAlign: "justify" },
  b: { fontFamily: "Helvetica-Bold" },
  item: { flexDirection: "row", marginBottom: 3, paddingLeft: 8 },
  num: { width: 16 },
  linhaItem: { flex: 1, textAlign: "justify" },
  tabela: { borderTopWidth: 0.5, borderLeftWidth: 0.5, borderColor: "#999", marginBottom: 10 },
  linha: { flexDirection: "row" },
  celRotulo: { width: "38%", padding: 5, borderRightWidth: 0.5, borderBottomWidth: 0.5, borderColor: "#999", backgroundColor: "#f2f2f2", fontFamily: "Helvetica-Bold" },
  celValor: { width: "62%", padding: 5, borderRightWidth: 0.5, borderBottomWidth: 0.5, borderColor: "#999" },
  subtitulo: { fontFamily: "Helvetica-Bold", fontSize: 10.5, marginTop: 10, marginBottom: 6 },
  assinatura: { marginTop: 22 },
  rodape: { position: "absolute", bottom: 28, left: 60, right: 60, fontSize: 8, color: "#777", flexDirection: "row", justifyContent: "space-between" },
});

function Paragrafo({ bloco }: { bloco: Bloco }) {
  if ("lista" in bloco)
    return (
      <View style={{ marginBottom: 6 }}>
        {bloco.lista.map((t, i) => (
          <View key={i} style={s.item} wrap={false}>
            <Text style={s.num}>{i + 1}.</Text>
            <Text style={s.linhaItem}>{t}</Text>
          </View>
        ))}
      </View>
    );
  return (
    <Text style={s.p}>
      {bloco.rotulo ? <Text style={s.b}>{bloco.rotulo} </Text> : null}
      {bloco.texto}
    </Text>
  );
}

function Tabela({ linhas }: { linhas: [string, string][] }) {
  return (
    <View style={s.tabela}>
      {linhas.map(([r, v]) => (
        <View key={r} style={s.linha} wrap={false}>
          <Text style={s.celRotulo}>{r}</Text>
          <Text style={s.celValor}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

function Rodape() {
  return (
    <View style={s.rodape} fixed>
      <Text>Contrato de Prestação de Serviços de Marketing Digital — {CONTRATADA.fantasia}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber}/${totalPages}`} />
    </View>
  );
}

export function DocumentoContrato({ c }: { c: ContratoPdf }) {
  const razao = c.razao_social ?? VAZIO;
  return (
    <Document title="Contrato de Prestação de Serviços de Marketing Digital" author={CONTRATADA.fantasia} language="pt-BR">
      <Page size="A4" style={s.pagina}>
        <Text style={s.titulo}>CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE MARKETING DIGITAL</Text>

        <Text style={s.p}>
          Pelo presente instrumento particular, de um lado <Text style={s.b}>{razao}</Text>, inscrita no CNPJ sob
          o nº <Text style={s.b}>{c.cnpj ? cnpjBR(c.cnpj) : VAZIO}</Text>, com sede em {c.endereco ?? VAZIO},
          neste ato representada por {c.representante_nome ?? VAZIO}, CPF nº{" "}
          {c.representante_cpf ? cpfBR(c.representante_cpf) : VAZIO}, doravante denominada{" "}
          <Text style={s.b}>CLIENTE</Text>;
        </Text>
        <Text style={s.p}>
          E, de outro lado, <Text style={s.b}>{CONTRATADA.razao}</Text> (nome fantasia{" "}
          <Text style={s.b}>{CONTRATADA.fantasia}</Text>), inscrita no CNPJ sob o nº{" "}
          <Text style={s.b}>{CONTRATADA.cnpj}</Text>, com sede na {CONTRATADA.endereco}, doravante denominada{" "}
          <Text style={s.b}>CONTRATADA</Text>;
        </Text>
        <Text style={s.p}>
          Têm entre si justo e contratado o que segue. O <Text style={s.b}>Anexo I</Text> é parte integrante deste
          contrato e, no que tratar de forma diferente, prevalece sobre as cláusulas abaixo.
        </Text>

        {CLAUSULAS.map((cl) => (
          <View key={cl.titulo}>
            <Text style={s.clausula} minPresenceAhead={40}>
              {cl.titulo.toUpperCase()}
            </Text>
            {cl.blocos.map((b, i) => (
              <Paragrafo key={i} bloco={b} />
            ))}
          </View>
        ))}

        <View style={s.assinatura} wrap={false}>
          <Text style={s.p}>{ASSINATURA}</Text>
          <Text style={s.p}>Olímpia/SP, na data da última assinatura eletrônica.</Text>
          <Text style={[s.p, { marginTop: 8 }]}>
            <Text style={s.b}>CLIENTE:</Text> {razao}, por {c.representante_nome ?? VAZIO}
          </Text>
          <Text style={s.p}>
            <Text style={s.b}>CONTRATADA:</Text> {CONTRATADA.razao}, por {CONTRATADA.representante}
          </Text>
        </View>
        <Rodape />
      </Page>

      <Page size="A4" style={s.pagina}>
        <Text style={s.titulo}>ANEXO I – CONDIÇÕES DO CLIENTE</Text>

        <Text style={s.subtitulo}>Dados do CLIENTE</Text>
        <Tabela
          linhas={[
            ["Razão social", razao],
            ["Nome fantasia", c.nome_fantasia ?? "—"],
            ["CNPJ", c.cnpj ? cnpjBR(c.cnpj) : VAZIO],
            ["Endereço", c.endereco ?? VAZIO],
            ["Representante legal", c.representante_nome ? `${c.representante_nome}, CPF ${cpfBR(c.representante_cpf ?? "")}` : VAZIO],
            ["WhatsApp para comunicações", c.whatsapp ? foneBR(c.whatsapp) : VAZIO],
            ["E-mail para comunicações", c.email ?? VAZIO],
          ]}
        />

        <Text style={s.subtitulo}>Serviços incluídos</Text>
        <Text style={s.p}>Só os serviços listados abaixo fazem parte deste contrato.</Text>
        <Paragrafo bloco={{ lista: c.servicos }} />

        <Text style={s.subtitulo}>Condições comerciais</Text>
        <Tabela
          linhas={[
            ["Início dos serviços", dataBR(c.inicio)],
            ["Prazo de cada período (Cláusula 4ª)", meses(c.prazo_meses)],
            ["Valor mensal", descreverValores(c.valores)],
            ["Dia de vencimento", `Todo dia ${c.dia_vencimento}`],
            ["Forma de pagamento", `${FORMA[c.forma_pagamento] ?? c.forma_pagamento}, pela cobrança enviada pela CONTRATADA`],
            ["Multa por saída antes do fim do período (Cláusula 5ª)", c.multa],
            ["Condições especiais", c.condicoes?.trim() || "Nenhuma"],
          ]}
        />
        <Rodape />
      </Page>
    </Document>
  );
}

export function gerarPdfContrato(c: ContratoPdf) {
  return renderToBuffer(<DocumentoContrato c={c} />);
}
