"use client";

/* eslint-disable @next/next/no-img-element -- as fotos já saem otimizadas de
   public/bio/villaburguer; o next/image gastaria a cota de otimização da Vercel à toa. */

import type { PropsSobMedida } from "./index";
import { LinkRastreado, useAgora } from "./kit";
import type { Agora } from "@/lib/bio/sob-medida/agora";
import { exo } from "./villaburguer-fontes";
import s from "./villaburguer.module.css";

/**
 * A bio da Villa Burguer (Olímpia), no design system da marca: creme, terracota
 * e grafite, Exo 2, faixa inclinada a -3°, selo da vó. Direção escolhida pelo
 * Luis em 11/12/2026: a estrutura da "Terracota cheio" (foto grande no topo,
 * carimbo de 10%, grade de pratos) com as cores da "Casa da vó" (fundo creme,
 * botão terracota, contornos grafite). Quadro:
 * https://claude.ai/artifact/YYK1XAQsWvPCyVZW9BRnrM
 *
 * Delivery paga as contas (415 pedidos no site contra 165 no salão, out/26):
 * pedir pelo site é o botão principal; o salão vai no cartão do fim.
 * Fidelidade (pontuação) fica fora por ora — deve virar cashback.
 *
 * Os destinos não chegam aqui: cada link é uma chave de
 * `src/lib/bio/sob-medida/villaburguer.ts`, e o servidor resolve no clique.
 */

/** Horário do CW, em minutos do dia (0 = domingo). Terça fecha. */
const HORARIO: Record<number, [number, number] | null> = {
  0: [18 * 60 + 30, 23 * 60],
  1: [18 * 60 + 30, 22 * 60 + 30],
  2: null,
  3: [18 * 60 + 30, 22 * 60 + 30],
  4: [18 * 60 + 30, 22 * 60 + 30],
  5: [18 * 60 + 30, 23 * 60],
  6: [18 * 60 + 30, 23 * 60],
};

/** Dias fechados fora da terça. */
const FECHADO = ["2026-12-31"];

/**
 * Dias de cardápio reduzido no CW (Ano Novo 2027: 4 burguers, batatas e
 * bebidas). Sem combo, sem sobremesa e sem os 10% da primeira compra: a bio não
 * pode prometer o que o site não vende.
 */
const CARDAPIO_REDUZIDO = ["2026-12-31", "2027-01-01"];

const NOMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const LONGOS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
/** A semana começa na segunda, como no cardápio. */
const ORDEM = [1, 2, 3, 4, 5, 6, 0];

function hora(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

/** O horário do dia que cai `n` dias depois de hoje; nulo se a casa fecha. */
function horarioEm({ data, dia }: Agora, n: number) {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return FECHADO.includes(d.toISOString().slice(0, 10)) ? null : HORARIO[(dia + n) % 7];
}

function status(agora: Agora): { aberto: boolean; texto: string } {
  const { data, dia, minutos } = agora;
  const folga = FECHADO.includes(data);
  const hoje = horarioEm(agora, 0);
  if (hoje && minutos < hoje[0]) return { aberto: false, texto: `Abre hoje às ${hora(hoje[0])}` };
  if (hoje && minutos < hoje[1]) return { aberto: true, texto: `Aberto agora · até ${hora(hoje[1])}` };
  let n = 1;
  while (!horarioEm(agora, n)) n++;
  const quando = n === 1 ? "amanhã" : NOMES[(dia + n) % 7];
  const abre = horarioEm(agora, n) as [number, number];
  return {
    aberto: false,
    texto: `${folga ? "Fechado hoje" : hoje ? "Fechado agora" : "Terça a casa descansa"} · volta ${quando} às ${hora(abre[0])}`,
  };
}

/** Legenda pela categoria real do CW; nome e id do item também do CW. */
const VITRINE = [
  { chave: "vitrine-batata", nome: "Batata Pancada", categoria: "Acompanhamentos", foto: "batata-pancada", largo: false },
  { chave: "vitrine-bolinho", nome: "Bolinho de Pernil", categoria: "Acompanhamentos", foto: "bolinho-pernil", largo: false },
  { chave: "vitrine-churros", nome: "Churros da Vó", categoria: "Sobremesas", foto: "churros", largo: true },
];

export function VillaBurguerBio({ slug, rotulos, agoraInicial }: PropsSobMedida) {
  const agora = useAgora(agoraInicial);
  const st = status(agora);
  const reduzido = CARDAPIO_REDUZIDO.includes(agora.data);
  const vitrine = reduzido ? VITRINE.filter((v) => v.chave === "vitrine-batata") : VITRINE;

  /** As props de rastreio de um link: o destino fica no servidor, aqui só a chave. */
  const link = (chave: string) => ({ slug, chave, rotulo: rotulos[chave] ?? chave });

  return (
    <div className={`${s.pagina} ${exo.variable}`}>
      <div className={s.coluna}>
        <header className={s.hero}>
          <img
            className={s.heroFoto}
            src="/bio/villaburguer/hero.jpg"
            width={1000}
            height={1500}
            fetchPriority="high"
            alt="Junão, o burguer da casa"
          />
          <img
            className={s.selo}
            src="/bio/villaburguer/selo.png"
            width={312}
            height={466}
            alt="Villa Burguer"
          />
        </header>

        <main>
          <section className={s.abertura}>
            <div className={s.faixa}>
              <h1 className={s.titulo}>Gostinho bom de tradição.</h1>
            </div>
            <p className={s.chamada}>Burguer com autoridade de vó, em Olímpia.</p>
          </section>

          <section className={s.acoes}>
            <p className={s.status} aria-live="polite">
              <span className={st.aberto ? `${s.ponto} ${s.pontoAberto}` : s.ponto} aria-hidden />
              {st.texto}
            </p>
            <LinkRastreado {...link("pedir")} className={s.botaoPrincipal}>
              <span className={s.botaoTextos}>
                {/* Fora do horário o site só mostra o cardápio: o botão diz isso. */}
                <span className={s.botaoTexto}>{st.aberto ? "Pedir agora" : "Ver o cardápio"}</span>
                <span className={s.botaoNota}>delivery e retirada · villaburguer.com</span>
              </span>
              <IconeSeta />
            </LinkRastreado>
            <div className={s.dupla}>
              <LinkRastreado {...link("whatsapp")} className={s.botaoContorno}>
                WhatsApp
              </LinkRastreado>
              <LinkRastreado {...link("como-chegar")} className={s.botaoContorno}>
                Como chegar
              </LinkRastreado>
            </div>
          </section>

          {reduzido ? null : (
            <>
              <section className={s.desconto}>
                <Carimbo />
                <p className={s.descontoTexto}>
                  É a primeira vez pelo site? Pedido acima de R$ 30 sai com <strong>10% OFF</strong>, no
                  delivery ou na retirada. Sem cupom.
                </p>
              </section>

              <LinkRastreado {...link("combos")} className={s.combo}>
                <img
                  className={s.comboFoto}
                  src="/bio/villaburguer/combo.jpg"
                  width={700}
                  height={1050}
                  loading="lazy"
                  alt="Combo com burguer, batata e refri"
                />
                <span className={s.comboCorpo}>
                  <span className={s.comboTextos}>
                    <span className={s.comboRotulo}>Combos individuais</span>
                    <span className={s.comboTitulo}>Burguer + batata + refri</span>
                    <span className={s.comboLink}>Ver os 9 combos</span>
                  </span>
                  <span className={s.preco}>
                    <span className={s.precoDe}>a partir de</span>
                    <span className={s.precoValor}>
                      <small>R$ </small>39,99
                    </span>
                  </span>
                </span>
              </LinkRastreado>
            </>
          )}

          <section className={s.vitrine}>
            <div className={s.faixaSecao}>
              <h2 className={s.subtitulo}>O difícil é pedir só um</h2>
            </div>
            <div className={s.grade}>
              {vitrine.map((v) => (
                <LinkRastreado
                  key={v.chave}
                  {...link(v.chave)}
                  className={v.largo || reduzido ? `${s.prato} ${s.pratoLargo}` : s.prato}
                >
                  <img
                    className={s.pratoFoto}
                    src={`/bio/villaburguer/${v.foto}.jpg`}
                    width={700}
                    height={1050}
                    loading="lazy"
                    alt=""
                  />
                  <span className={s.pratoNome}>{v.nome}</span>
                  <span className={s.pratoCategoria}>{v.categoria}</span>
                </LinkRastreado>
              ))}
            </div>
          </section>

          <section className={s.google}>
            <span className={s.googleNota}>4,8 no Google · 302 avaliações</span>
            <p className={s.citacao}>“O MELHOR lanche de Olímpia.”</p>
            <span className={s.autor}>Renata B.</span>
            <LinkRastreado {...link("avaliar")} className={s.linkAvaliar}>
              Deixar a sua avaliação
            </LinkRastreado>
          </section>

          <section className={s.loja}>
            <h2 className={s.lojaTitulo}>Vem pro Villa</h2>
            <p className={s.endereco}>
              R. Dr. Antônio Olímpio, 276 · Olímpia
              <br />
              Salão, delivery e retirada
            </p>
            <ul className={s.semana} aria-label="Horário">
              {ORDEM.map((i) => {
                const hoje = i === agora.dia;
                const h = horarioEm(agora, (i - agora.dia + 7) % 7);
                return (
                  <li key={i} className={hoje ? s.semanaHoje : undefined}>
                    <span>
                      {LONGOS[i]}
                      {hoje ? " · hoje" : ""}
                    </span>
                    <span>{h ? `${hora(h[0])} às ${hora(h[1])}` : "fechado"}</span>
                  </li>
                );
              })}
            </ul>
            <div className={s.lojaBotoes}>
              <LinkRastreado {...link("como-chegar")} className={s.botaoCheio}>
                Como chegar
              </LinkRastreado>
              <LinkRastreado {...link("whatsapp")} className={s.botaoClaro}>
                WhatsApp
              </LinkRastreado>
              <LinkRastreado {...link("instagram")} className={s.botaoClaro}>
                Instagram
              </LinkRastreado>
            </div>
          </section>

          <footer className={s.rodape}>
            <img
              className={s.rodapeIcone}
              src="/bio/villaburguer/icone.png"
              width={107}
              height={81}
              loading="lazy"
              alt=""
            />
            <span>@villaburguerolimpia</span>
            <span className={s.credito}>feito pela MMT</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

/** Carimbo de 10%: o anel com o texto girando em volta, inclinado como carimbo. */
function Carimbo() {
  return (
    <svg
      className={s.carimbo}
      viewBox="0 0 132 132"
      role="img"
      aria-label="10% de desconto no primeiro pedido pelo site"
    >
      <defs>
        <path id="villa-anel" d="M66 66 m-50 0 a50 50 0 1 1 100 0 a50 50 0 1 1 -100 0" />
      </defs>
      <circle cx="66" cy="66" r="64" fill="#bc4d2c" />
      <circle cx="66" cy="66" r="58" fill="none" stroke="#ede6d2" strokeWidth="2" strokeDasharray="4 3" />
      <text className={s.carimboAnel}>
        <textPath href="#villa-anel" textLength="312" lengthAdjust="spacingAndGlyphs">
          PRIMEIRO PEDIDO · NO SITE · PRIMEIRO PEDIDO · NO SITE ·
        </textPath>
      </text>
      <text x="66" y="70" textAnchor="middle" className={s.carimboNumero}>
        10%
      </text>
      <text x="66" y="88" textAnchor="middle" className={s.carimboOff}>
        OFF
      </text>
    </svg>
  );
}

function IconeSeta() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
