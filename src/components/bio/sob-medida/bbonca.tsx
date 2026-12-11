"use client";

/* eslint-disable @next/next/no-img-element -- as fotos já saem otimizadas de
   public/bio/bbonca; o next/image gastaria a cota de otimização da Vercel à toa. */

import type { ReactNode } from "react";

import type { PropsSobMedida } from "./index";
import { LinkRastreado, useAgora } from "./kit";
import { archivo, barlow, caveat } from "./bbonca-fontes";
import s from "./bbonca.module.css";

/**
 * A bio da BB Onça Burguer's (São José do Rio Preto), no manual da marca:
 * laranja chapado, rugido em Barlow Condensed itálico, sussurro em Caveat
 * dentro da cápsula oval, cupom serrilhado e selo preto. Nada do Linktree
 * antigo além da lista do que precisava ter.
 *
 * Pedir pelo site é o botão principal; reservar e como chegar vêm logo abaixo,
 * ainda na primeira tela. O "hoje é dia" troca pelo dia da semana: segunda tem
 * 20% OFF nos lanches pelo site, quinta tem almoço, domingo é o Domingo Laranja
 * (confirmadas pelo Luis em 11/12/2026).
 *
 * Feriado pode tirar a promoção do dia (segunda feriado = sem 20%). O Luis avisa
 * caso a caso e a exceção entra aqui, com data.
 *
 * Os destinos não chegam aqui: cada link é uma chave de
 * `src/lib/bio/sob-medida/bbonca.ts`, e o servidor resolve no clique.
 */

const NOITE_ABRE = 18 * 60 + 30;
const NOITE_FECHA = 23 * 60;
const ALMOCO_ABRE = 11 * 60;
const ALMOCO_FECHA = 14 * 60;
const DOMINGO = 0;
const SEGUNDA = 1;
const QUINTA = 4;

const DIAS = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
];

/** Horário do CW: todo dia 18h30–23h; quinta também 11h–14h. */
function status(dia: number, minutos: number): { aberto: boolean; texto: string } {
  const quinta = dia === QUINTA;
  if (quinta && minutos >= ALMOCO_ABRE && minutos < ALMOCO_FECHA) {
    return { aberto: true, texto: "Aberto agora · almoço até 14h" };
  }
  if (minutos >= NOITE_ABRE && minutos < NOITE_FECHA) {
    return { aberto: true, texto: "Aberto agora · até 23h" };
  }
  if (quinta && minutos < ALMOCO_ABRE) return { aberto: false, texto: "Fechado agora · abre às 11h" };
  if (minutos < NOITE_ABRE) return { aberto: false, texto: "Fechado agora · abre às 18h30" };
  const amanhaQuinta = (dia + 1) % 7 === QUINTA;
  return {
    aberto: false,
    texto: amanhaQuinta ? "Fechado agora · abre amanhã às 11h" : "Fechado agora · abre amanhã às 18h30",
  };
}

/** Os mais pedidos no delivery (Goomer, 27/09–25/11), com o nome e a foto do CW. */
const VITRINE = [
  { chave: "vitrine-mufasa", nome: "Seu Mufasa", nota: "Catupiry empanado e bacon", foto: "mufasa" },
  { chave: "vitrine-rei", nome: "Combo do REI", nota: "2 Mufasa, 2 batatas, 2 refris", foto: "combo-rei" },
  { chave: "vitrine-salada", nome: "BB Salada", nota: "O X Salada da toca", foto: "bb-salada" },
  { chave: "vitrine-dona-onca", nome: "Dona Onça", nota: "O X Tudo da toca", foto: "dona-onca" },
  { chave: "vitrine-ursula", nome: "Dona Úrsula", nota: "Molho 4 queijos e bacon", foto: "dona-ursula" },
  { chave: "vitrine-smash", nome: "Smash Martin 2.0", nota: "2 smash e cheddar", foto: "smash" },
];

type Cartao = "segunda" | "almoco" | "domingo" | "noite";

/**
 * O que o "Hoje é dia" mostra. Depois das 23h a toca já fechou: fala de amanhã.
 * Na quinta, o almoço sai do cartão às 14h e entra a noite.
 */
function cartaoDoMomento(dia: number, minutos: number) {
  const amanha = minutos >= NOITE_FECHA;
  const foco = amanha ? (dia + 1) % 7 : dia;
  const cartao: Cartao =
    foco === SEGUNDA
      ? "segunda"
      : foco === DOMINGO
        ? "domingo"
        : foco === QUINTA && (amanha || minutos < ALMOCO_FECHA)
        ? "almoco"
        : "noite";
  return { foco, amanha, cartao };
}

export function BbOncaBio({ slug, rotulos, agoraInicial }: PropsSobMedida) {
  const agora = useAgora(agoraInicial);
  const st = status(agora.dia, agora.minutos);
  const { foco, amanha, cartao } = cartaoDoMomento(agora.dia, agora.minutos);
  const quando = amanha ? "Amanhã" : "Hoje";

  /** As props de rastreio de um link: o destino fica no servidor, aqui só a chave. */
  const link = (chave: string) => ({ slug, chave, rotulo: rotulos[chave] ?? chave });

  return (
    <div className={`${s.pagina} ${barlow.variable} ${caveat.variable} ${archivo.variable}`}>
      <div className={s.coluna}>
        <header className={s.hero}>
          <img
            className={s.heroFoto}
            src="/bio/bbonca/hero.jpg"
            width={1000}
            height={1334}
            fetchPriority="high"
            alt="Seu Mufasa na mão, com a placa da BB Onça ao fundo"
          />
          <Selo />
        </header>

        <main>
          <section className={s.folha}>
            <Palmeira className={s.palmeira} />
            <img
              className={s.logo}
              src="/bio/bbonca/logo-pb.png"
              width={600}
              height={511}
              alt="BB Onça Burguer's"
            />
            <p className={s.oval}>Bem-vindos à selva,</p>
            <h1 className={s.titulo}>Famintos!</h1>
            <p className={s.chamada}>A mais premiada hamburgueria de Rio Preto.</p>
            <p className={s.status} aria-live="polite">
              <span className={st.aberto ? `${s.ponto} ${s.pontoAberto}` : s.ponto} aria-hidden />
              {st.texto}
            </p>

            <nav className={s.acoes} aria-label="Pedir, reservar e chegar">
              <LinkRastreado {...link("pedir")} className={s.botaoPrincipal}>
                <IconeSacola />
                {/* Fora do horário o site só mostra o cardápio: o botão diz isso. */}
                <span className={s.botaoTexto}>{st.aberto ? "Pedir agora" : "Ver o cardápio"}</span>
                <span className={s.botaoNota}>delivery ou retirada</span>
              </LinkRastreado>
              <div className={s.dupla}>
                <LinkRastreado {...link("reservar")} className={s.botaoContorno}>
                  <IconeCalendario />
                  Reservar mesa
                </LinkRastreado>
                <LinkRastreado {...link("como-chegar")} className={s.botaoContorno}>
                  <IconePino />
                  Como chegar
                </LinkRastreado>
              </div>
            </nav>
          </section>

          <section className={s.hoje}>
            <p className={s.ovalEscuro}>{quando} é dia</p>
            <h2 className={s.hojeDia}>{DIAS[foco]}</h2>

            {cartao === "segunda" ? (
              <div className={s.cartao}>
                <img
                  className={s.cartaoFotoAlta}
                  style={{ objectPosition: "50% 100%" }}
                  src="/bio/bbonca/hoje-segunda.jpg"
                  width={700}
                  height={934}
                  loading="lazy"
                  alt="Burguer com bacon e batata frita"
                />
                <div className={s.cupom}>
                  <span className={s.cupomRotulo}>{amanha ? "Só amanhã" : "Somente hoje"}</span>
                  <span className={s.cupomNumero}>
                    20%<small>OFF</small>
                  </span>
                  <span className={s.cupomTexto}>em qualquer burguer, pedindo pelo site</span>
                </div>
                <p className={s.miudo}>
                  Pedidos das 18h30 às 23h. Combos, porções, bebidas e o Caramelo ficam fora.
                </p>
                {amanha ? null : (
                  <LinkRastreado {...link("pedir-segunda")} className={s.pilula}>
                    Pedir com 20% OFF
                  </LinkRastreado>
                )}
              </div>
            ) : null}

            {cartao === "almoco" ? (
              <div className={s.cartao}>
                <img
                  className={s.cartaoFoto}
                  style={{ objectPosition: "72% 62%" }}
                  src="/bio/bbonca/hoje-quinta.jpg"
                  width={700}
                  height={1244}
                  loading="lazy"
                  alt="Burguer com bacon e cheddar na mesa da toca"
                />
                <p className={s.ovalCartao}>Bora almoçar?</p>
                <h3 className={s.cartaoTitulo}>{quando} tem almoço na toca</h3>
                <p className={s.cartaoTexto}>
                  Das <strong>11h às 14h</strong>. E à noite a toca abre de novo, das 18h30 às 23h.
                </p>
                <LinkRastreado {...link("como-chegar")} className={s.pilula}>
                  Como chegar
                </LinkRastreado>
              </div>
            ) : null}

            {cartao === "domingo" ? (
              <div className={s.cartao}>
                <img
                  className={s.cartaoFotoAlta}
                  style={{ objectPosition: "50% 40%" }}
                  src="/bio/bbonca/toca.jpg"
                  width={700}
                  height={934}
                  loading="lazy"
                  alt="Dona Onça na mesa da toca"
                />
                <div className={s.cupom}>
                  <span className={s.cupomRotulo}>Domingo Laranja</span>
                  <span className={s.cupomNumero}>
                    10%<small>OFF</small>
                  </span>
                  <span className={s.cupomTexto}>vem pra toca vestindo laranja</span>
                </div>
                <p className={s.miudo}>
                  Consumo no local, {amanha ? "só amanhã" : "somente hoje"}. Das 18h30 às 23h.
                </p>
                <LinkRastreado {...link("reservar")} className={s.pilula}>
                  Reservar mesa
                </LinkRastreado>
              </div>
            ) : null}

            {cartao === "noite" ? (
              <div className={s.cartao}>
                <img
                  className={s.cartaoFoto}
                  style={{ objectPosition: "50% 40%" }}
                  src="/bio/bbonca/toca.jpg"
                  width={700}
                  height={934}
                  loading="lazy"
                  alt="Dona Onça na mesa da toca"
                />
                <p className={s.cartaoSobre}>Noite de toca</p>
                <h3 className={s.cartaoTitulo}>
                  {amanha ? "Amanhã tem toca" : foco === QUINTA ? "Hoje à noite tem toca" : "Vem pra toca hoje"}
                </h3>
                <p className={s.cartaoTexto}>
                  Das <strong>18h30 às 23h</strong>. Vai com a turma? Reserva a mesa pelo WhatsApp.
                </p>
                <LinkRastreado {...link("reservar")} className={s.pilula}>
                  Reservar mesa
                </LinkRastreado>
              </div>
            ) : null}

            <ul className={s.semana} aria-label="Toda semana">
              <li className={foco === SEGUNDA ? s.semanaHoje : undefined}>
                <span className={s.semanaDia}>SEG</span>
                <span>
                  <span className={s.destaque}>20% OFF</span> nos burguers pelo site
                </span>
              </li>
              <li className={foco === QUINTA ? s.semanaHoje : undefined}>
                <span className={s.semanaDia}>QUI</span>
                <span>
                  <span className={s.destaque}>Almoço</span> na toca, 11h às 14h
                </span>
              </li>
              <li className={foco === DOMINGO ? s.semanaHoje : undefined}>
                <span className={s.semanaDia}>DOM</span>
                <span>
                  <span className={s.destaque}>10% OFF</span> vestindo laranja, na toca
                </span>
              </li>
            </ul>
          </section>

          <section className={s.vitrine}>
            <div className={s.vitrineTopo}>
              <div>
                <p className={s.sobretitulo}>Os mais pedidos</p>
                <h2 className={s.subtitulo}>Da toca pra sua casa</h2>
              </div>
              <LinkRastreado
                {...link("cardapio")}
                className={s.linkPequeno}
                aria-label="Cardápio completo do delivery"
              >
                Cardápio
              </LinkRastreado>
            </div>
            <div className={s.trilho}>
              {VITRINE.map((v) => (
                <LinkRastreado key={v.chave} {...link(v.chave)} className={s.lanche}>
                  <img
                    className={s.lancheFoto}
                    src={`/bio/bbonca/${v.foto}.jpg`}
                    width={500}
                    height={500}
                    loading="lazy"
                    alt=""
                  />
                  <span className={s.lancheNome}>{v.nome}</span>
                  <span className={s.lancheNota}>{v.nota}</span>
                  <span className={s.lanchePedir}>Pedir ›</span>
                </LinkRastreado>
              ))}
            </div>
          </section>

          <div className={s.faixas}>
            <p className={s.faixaEscura}>
              <span className={s.faixaChave}>5% de cashback</span> pedindo pelo site
            </p>
            <p className={s.faixaLaranja}>
              Entrega grátis <span className={s.faixaChaveEscura}>a partir de R$ 250</span>
            </p>
          </div>

          <section className={s.toca}>
            <p className={s.sobretituloToca}>Salão</p>
            <h2 className={s.subtitulo}>Vem pra toca</h2>
            <p className={s.endereco}>
              R. Miguel Landutti, 314
              <br />
              Vila Diniz · São José do Rio Preto
            </p>
            <dl className={s.horarios}>
              <dt>Todo dia</dt>
              <dd>18h30 às 23h</dd>
              <dt>Quinta</dt>
              <dd>também 11h às 14h</dd>
            </dl>
            <div className={s.aniversario}>
              <p className={s.ovalToca}>Tá fazendo aniversário?</p>
              <p className={s.aniversarioTitulo}>O presente é por nossa conta!</p>
              <ul className={s.aniversarioLista}>
                <li>
                  Traga <strong>3 acompanhantes</strong> ou mais e ganhe 1 burguer.
                </li>
                <li>
                  Com <strong>10 ou mais</strong>: 1 burguer + 1 refri + 1 sobremesa.
                </li>
              </ul>
              <p className={s.miudoToca}>
                Segunda a quinta, no salão, menos feriado e véspera de feriado. Aniversário no mês,
                com comprovante; acompanhantes pagantes. Não soma com outras promos do dia.
              </p>
            </div>
            <div className={s.tocaBotoes}>
              <LinkRastreado {...link("reservar")} className={s.botaoToca}>
                <IconeCalendario />
                Reservar
              </LinkRastreado>
              <LinkRastreado {...link("como-chegar")} className={s.botaoToca}>
                <IconePino />
                Chegar
              </LinkRastreado>
              <LinkRastreado
                {...link("cardapio-toca")}
                className={s.botaoToca}
                aria-label="Menu da toca, em PDF"
              >
                <IconeLivro />
                Menu
              </LinkRastreado>
            </div>
          </section>

          <section className={s.google}>
            <div className={s.nota}>
              <span className={s.notaNumero} aria-hidden>
                4,8
              </span>
              <div className={s.notaDetalhe}>
                <span className={s.estrelas} role="img" aria-label="Nota 4,8 de 5">
                  {[1, 2, 3, 4].map((i) => (
                    <IconeEstrela key={i} />
                  ))}
                  <span className={s.estrelaParcial}>
                    <IconeEstrela />
                    <span className={s.estrelaCheia}>
                      <IconeEstrela />
                    </span>
                  </span>
                </span>
                <span className={s.suave}>6.520 avaliações no Google</span>
              </div>
            </div>
            <p className={s.citacao}>
              “Restaurante muito bonito e ambiente agradável. Comida deliciosa.”
            </p>
            <span className={s.suave}>Amanda A., no Google</span>
            <LinkRastreado {...link("avaliacoes")} className={s.linkClaro}>
              Ver avaliações
            </LinkRastreado>
          </section>

          <nav className={s.mais} aria-label="Mais links">
            <LinkRastreado {...link("ifood")} className={s.linha}>
              <IconeSacola />
              <span className={s.linhaTexto}>Pedir pelo iFood</span>
            </LinkRastreado>
            <LinkRastreado {...link("whatsapp")} className={s.linha}>
              <IconeZap />
              <span className={s.linhaTexto}>Fale com a gente</span>
            </LinkRastreado>
            <LinkRastreado {...link("sac")} className={s.linha}>
              <IconeAjuda />
              <span className={s.linhaTexto}>SAC</span>
              <span className={s.linhaNota}>deu ruim no pedido?</span>
            </LinkRastreado>
          </nav>

          <nav className={s.redes} aria-label="Redes sociais">
            <LinkRastreado {...link("instagram")} className={s.rede} aria-label="Instagram">
              <IconeInstagram />
            </LinkRastreado>
            <LinkRastreado {...link("tiktok")} className={s.rede} aria-label="TikTok">
              <IconeTiktok />
            </LinkRastreado>
            <LinkRastreado {...link("youtube")} className={s.rede} aria-label="YouTube">
              <IconeYoutube />
            </LinkRastreado>
            <LinkRastreado {...link("facebook")} className={s.rede} aria-label="Facebook">
              <IconeFacebook />
            </LinkRastreado>
          </nav>

          <footer className={s.rodape}>
            <img
              className={s.rodapeLogo}
              src="/bio/bbonca/logo-pb.png"
              width={600}
              height={511}
              loading="lazy"
              alt="BB Onça Burguer's"
            />
            <span>@bboncaburguers</span>
            <span className={s.credito}>feito pela MMT</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

/** Selo serrilhado preto do manual: carimba a conquista, uma vez por peça. */
function Selo() {
  const dentes = 28;
  const pontos = Array.from({ length: dentes * 2 }, (_, i) => {
    const r = i % 2 === 0 ? 50 : 45;
    const a = (Math.PI * i) / dentes;
    return `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  return (
    <div className={s.selo}>
      <svg viewBox="0 0 100 100" aria-hidden className={s.seloFundo}>
        <polygon points={pontos} fill="#1B1815" />
        <circle cx="50" cy="50" r="39" fill="none" stroke="#F59013" strokeWidth="1.2" strokeDasharray="2 2" />
      </svg>
      <span className={s.seloTexto}>
        <span className={s.seloCoroa} aria-hidden>
          ♛
        </span>
        <span className={s.seloLaranja}>A melhor</span>
        do Interior
        <br />
        Paulista
        <span className={s.seloAno}>— 2024 —</span>
      </span>
    </div>
  );
}

/** Folha de palmeira, a textura "toca tropical" do manual, em baixo contraste. */
function Palmeira({ className }: { className: string }) {
  const folhas = [0, 1, 2, 3, 4, 5, 6, 7];
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden>
      <path d="M10 190 C 60 140, 110 90, 190 20" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      {folhas.map((i) => {
        const t = 0.12 + i * 0.11;
        const x = 10 + 180 * t;
        const y = 190 - 170 * t;
        return (
          <g key={i}>
            <path
              d={`M${x} ${y} q ${-30 + i * 2} ${-10 - i} ${-46 + i * 3} ${-42 + i * 2}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d={`M${x} ${y} q ${20 - i} ${18 - i} ${50 - i * 3} ${30 - i * 2}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="9"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}

/* Ícones: traço no tom do texto, sem biblioteca. */

function Icone({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

function IconeSacola() {
  return (
    <Icone>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </Icone>
  );
}

function IconeCalendario() {
  return (
    <Icone>
      <path d="M8 2v4M16 2v4" />
      <rect x="3" y="4" width="18" height="18" rx="3" />
      <path d="M3 10h18" />
    </Icone>
  );
}

function IconePino() {
  return (
    <Icone>
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </Icone>
  );
}

function IconeLivro() {
  return (
    <Icone>
      <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" />
      <path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" />
    </Icone>
  );
}

function IconeZap() {
  return (
    <Icone>
      <path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z" />
    </Icone>
  );
}

function IconeAjuda() {
  return (
    <Icone>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </Icone>
  );
}

function IconeInstagram() {
  return (
    <Icone>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" />
    </Icone>
  );
}

function IconeTiktok() {
  return (
    <Icone>
      <path d="M15 3c.4 2.4 2 4 5 4.3v3.2c-1.9 0-3.6-.6-5-1.6V15a6 6 0 1 1-6-6v3.2A2.8 2.8 0 1 0 11.8 15V3z" />
    </Icone>
  );
}

function IconeYoutube() {
  return (
    <Icone>
      <rect x="2" y="5" width="20" height="14" rx="4" />
      <path d="m10 9 5 3-5 3z" />
    </Icone>
  );
}

function IconeFacebook() {
  return (
    <Icone>
      <path d="M15 3h-2a4 4 0 0 0-4 4v3H7v3h2v8h3v-8h3l1-3h-4V7a1 1 0 0 1 1-1h2z" />
    </Icone>
  );
}

function IconeEstrela() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
      <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />
    </svg>
  );
}
