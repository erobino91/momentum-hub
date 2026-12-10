"use client";

/* eslint-disable @next/next/no-img-element -- as fotos já saem otimizadas de
   public/bio/aurora; o next/image gastaria a cota de otimização da Vercel à toa. */

import { useState, type ReactNode } from "react";

import type { PropsSobMedida } from "./index";
import { LinkRastreado, useAgora } from "./kit";
import { figtree, fraunces } from "./aurora-fontes";
import s from "./aurora.module.css";

/**
 * A bio da Aurora (Restaurante e Pizzaria, Olímpia). Começa pelo salão —
 * reservar e como chegar —, porque é onde está quase todo o faturamento; o
 * delivery fica embaixo. Pizza só aparece no topo e no dia de rodízio: o resto
 * das fotos mostra a variedade da cozinha (pedido do Luis em 10/12/2026).
 *
 * Os destinos não chegam aqui: cada link é uma chave de
 * `src/lib/bio/sob-medida/aurora.ts`, e o servidor resolve no clique.
 */

const ABRE = 11 * 60;
const FECHA = 23 * 60;

const DIAS = [
  { n: 1, sigla: "SEG", nome: "Segunda" },
  { n: 2, sigla: "TER", nome: "Terça" },
  { n: 3, sigla: "QUA", nome: "Quarta" },
  { n: 4, sigla: "QUI", nome: "Quinta" },
  { n: 5, sigla: "SEX", nome: "Sexta" },
  { n: 6, sigla: "SÁB", nome: "Sábado" },
  { n: 0, sigla: "DOM", nome: "Domingo" },
];

/** Segunda e quinta: rodízio. Sexta e sábado: Área Kids. Os outros: à la carte. */
function programa(dia: number): "rodizio" | "kids" | "jantar" {
  if (dia === 1 || dia === 4) return "rodizio";
  if (dia === 5 || dia === 6) return "kids";
  return "jantar";
}

const PRATOS = [
  { chave: "foto-entradas", nome: "Entradas", foto: "entradas", alt: "Burrata com tomates e pesto" },
  { chave: "foto-massas", nome: "Massas", foto: "massas", alt: "Talharim com frutos do mar" },
  { chave: "foto-tabuas", nome: "Tábuas", foto: "tabuas", alt: "Tábua com polvo e frutos do mar" },
  { chave: "foto-pescados", nome: "Pescados", foto: "pescados", alt: "Salmão" },
  { chave: "foto-porcoes", nome: "Porções", foto: "porcoes", alt: "Bolinhos com molho" },
];

export function AuroraBio({ slug, rotulos, agoraInicial }: PropsSobMedida) {
  const agora = useAgora(agoraInicial);
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const dia = escolhido ?? agora.dia;
  const aberto = agora.minutos >= ABRE && agora.minutos < FECHA;
  const hoje = DIAS.find((d) => d.n === agora.dia);
  const doDia = DIAS.find((d) => d.n === dia);
  const oQue = programa(dia);

  /** As props de rastreio de um link: o destino fica no servidor, aqui só a chave. */
  const link = (chave: string) => ({ slug, chave, rotulo: rotulos[chave] ?? chave });

  return (
    <div className={`${s.pagina} ${fraunces.variable} ${figtree.variable}`}>
      <div className={s.coluna}>
        <header className={s.hero}>
          <img
            className={s.heroFoto}
            src="/bio/aurora/hero.jpg"
            width={1000}
            height={1334}
            alt="Pizza com burrata do Aurora"
          />
          <div className={s.heroSombra} aria-hidden />
          <img
            className={s.heroLogo}
            src="/bio/aurora/logo-branco.png"
            width={900}
            height={300}
            alt="Aurora"
          />
        </header>

        <main className={s.folha}>
          <div className={s.selo}>
            a 1 minuto
            <br />
            do Thermas
          </div>

          <section className={s.abertura}>
            <p className={s.sobretitulo}>RESTAURANTE &amp; PIZZARIA</p>
            <h1 className={s.titulo}>
              Te esperamos <em>no Aurora.</em>
            </h1>
            <p className={s.chamada}>
              Almoço com buffet, jantar à la carte e rodízio de pizza, a 1 minuto do Thermas
              dos Laranjais.
            </p>
            <p className={s.status}>
              <span className={aberto ? `${s.ponto} ${s.pontoAberto}` : s.ponto} aria-hidden />
              {aberto
                ? "Aberto agora · até 23h"
                : agora.minutos < ABRE
                  ? "Fechado agora · abre às 11h"
                  : "Fechado agora · abre amanhã às 11h"}
            </p>
          </section>

          <nav className={s.acoes} aria-label="Reservar e chegar">
            <LinkRastreado {...link("reservar")} className={s.botaoPrincipal}>
              <IconeCalendario />
              <span className={s.botaoTexto}>Reservar mesa</span>
              <span className={s.botaoNota}>pelo WhatsApp</span>
            </LinkRastreado>
            <LinkRastreado {...link("como-chegar")} className={s.botaoContorno}>
              <IconePino />
              <span className={s.botaoTexto}>Como chegar</span>
              <span className={s.botaoNotaSuave}>1 min do Thermas</span>
            </LinkRastreado>
          </nav>

          <section className={s.secao}>
            <div className={s.secaoTopo}>
              <h2 className={s.subtitulo}>O que tem no Aurora?</h2>
              <Espiral />
            </div>
            <div className={s.dias}>
              {DIAS.map((d) => (
                <button
                  key={d.n}
                  type="button"
                  className={d.n === agora.dia ? `${s.dia} ${s.diaHoje}` : s.dia}
                  aria-pressed={d.n === dia}
                  aria-label={d.n === agora.dia ? `${d.nome}, hoje` : d.nome}
                  onClick={() => setEscolhido(d.n)}
                >
                  {d.sigla}
                  <span className={s.diaPonto} aria-hidden />
                </button>
              ))}
            </div>

            <div className={s.cartao} aria-live="polite">
              <p className={s.rotulo}>
                {dia === agora.dia ? `HOJE · ${hoje?.nome.toUpperCase()}` : doDia?.nome.toUpperCase()}
              </p>

              {oQue === "rodizio" ? (
                <>
                  <div className={s.cartaoTopo}>
                    <h3 className={s.cartaoTitulo}>
                      Rodízio
                      <br />
                      de pizza
                    </h3>
                    <p className={s.preco}>R$ 74,90</p>
                  </div>
                  <img
                    className={s.cartaoFoto}
                    style={{ objectPosition: "50% 35%" }}
                    src="/bio/aurora/rodizio.jpg"
                    width={900}
                    height={1600}
                    loading="lazy"
                    alt="O dono do Aurora com as pizzas do rodízio"
                  />
                  <p className={s.cartaoTexto}>
                    10 pizzas salgadas, 3 doces, 2 tipos de espaguete, refri, água e 1 sundae por
                    pessoa.
                  </p>
                  <LinkRastreado {...link("rodizio")} className={s.pilula}>
                    Reservar para o rodízio
                  </LinkRastreado>
                </>
              ) : null}

              {oQue === "kids" ? (
                <>
                  <h3 className={s.cartaoTitulo}>Área Kids + jantar</h3>
                  <p className={s.cartaoTexto}>
                    Das 19h às 22h, recreação com monitora por R$ 10 por criança. Enquanto a
                    criançada se diverte, você janta com tranquilidade. E tem cardápio kids.
                  </p>
                  <LinkRastreado {...link("reservar")} className={s.pilula}>
                    Reservar mesa para a família
                  </LinkRastreado>
                </>
              ) : null}

              {oQue === "jantar" ? (
                <>
                  <h3 className={s.cartaoTitulo}>Jantar à la carte</h3>
                  <img
                    className={s.cartaoFoto}
                    src="/bio/aurora/jantar.jpg"
                    width={700}
                    height={934}
                    loading="lazy"
                    alt="Talharim com filé"
                  />
                  <p className={s.cartaoTexto}>
                    À noite, massas, risotos, pescados, tábuas e as pizzas da casa.
                  </p>
                  <LinkRastreado {...link("cardapio")} className={s.pilula}>
                    Ver o cardápio
                  </LinkRastreado>
                </>
              ) : null}

              <p className={s.almoco}>
                <strong>No almoço:</strong> buffet por quilo ou à vontade.
              </p>
            </div>
          </section>

          <section className={s.cozinha}>
            <div className={s.cozinhaTopo}>
              <h2 className={s.subtitulo}>Da nossa cozinha</h2>
              <LinkRastreado {...link("cardapio")} className={s.linkPequeno}>
                Cardápio
              </LinkRastreado>
            </div>
            <div className={s.trilho}>
              {PRATOS.map((p) => (
                <LinkRastreado key={p.chave} {...link(p.chave)} className={s.prato}>
                  <img
                    className={s.pratoFoto}
                    src={`/bio/aurora/${p.foto}.jpg`}
                    width={700}
                    height={934}
                    loading="lazy"
                    alt={p.alt}
                  />
                  <span className={s.pratoNome}>{p.nome}</span>
                </LinkRastreado>
              ))}
            </div>
          </section>

          <section className={s.parque}>
            <div className={s.parqueFoto}>
              <img
                src="/bio/aurora/drink.jpg"
                width={700}
                height={1244}
                loading="lazy"
                alt="Drink com laranja"
              />
              <Laranja />
            </div>
            <div className={s.parqueTexto}>
              <h2 className={s.subtitulo}>Depois do parque</h2>
              <p className={s.cartaoTexto}>Drinks, chopp gelado e Área Kids pras crianças.</p>
              <p className={s.kids}>Kids: sex e sáb, 19h às 22h</p>
              <LinkRastreado {...link("drinks")} className={s.linkPequeno}>
                Ver os drinks
              </LinkRastreado>
            </div>
          </section>

          <section className={s.google}>
            <div className={s.nota}>
              <span className={s.notaNumero}>4,7</span>
              <div className={s.notaDetalhe}>
                <span className={s.estrelas} role="img" aria-label="Nota 4,7 de 5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <IconeEstrela key={i} />
                  ))}
                </span>
                <span className={s.suave}>361 avaliações no Google</span>
              </div>
            </div>
            <p className={s.citacao}>
              “Atendimento impecável, e a pizza é maravilhosa, uma das melhores que já comi.”
            </p>
            <span className={s.suave}>Luisa P., no Google</span>
            <LinkRastreado {...link("avaliacoes")} className={s.linkClaro}>
              Ver avaliações
            </LinkRastreado>
          </section>

          <nav className={s.mais} aria-label="Mais links">
            <LinkRastreado {...link("delivery")} className={s.linha}>
              <IconeSacola />
              <span className={s.botaoTexto}>Pedir delivery</span>
              <span className={s.selinho}>10% OFF no 1º pedido</span>
            </LinkRastreado>
            <LinkRastreado {...link("cardapio")} className={s.linha}>
              <IconeLivro />
              <span className={s.botaoTexto}>Ver o cardápio</span>
            </LinkRastreado>
            <LinkRastreado {...link("instagram")} className={s.linha}>
              <IconeInstagram />
              <span className={s.botaoTexto}>@auroraolimpia</span>
            </LinkRastreado>
          </nav>

          <footer className={s.rodape}>
            <img
              className={s.rodapeLogo}
              src="/bio/aurora/logo-tinta.png"
              width={900}
              height={300}
              loading="lazy"
              alt="Aurora"
            />
            <span>Av. Aurora Forti Neves, 625 · Olímpia-SP</span>
            <span>Todos os dias, das 11h às 23h</span>
            <span className={s.credito}>feito pela MMT</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

/* Ícones: traço fino no tom do texto, sem biblioteca. */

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

function IconeSacola() {
  return (
    <Icone>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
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

function IconeInstagram() {
  return (
    <Icone>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" />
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

/** A espiral do "A" da logo, desenhando-se ao abrir. */
function Espiral() {
  return (
    <svg className={s.espiral} viewBox="0 0 150 118" width="52" height="41" aria-hidden>
      <path
        pathLength={1}
        d="M146 18 C 104 2, 46 4, 20 40 C 0 70, 18 106, 56 108 C 90 110, 104 78, 86 60 C 72 46, 48 52, 50 70 C 51 80, 62 84, 68 78"
        fill="none"
        stroke="#F26D4E"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Rodela de laranja — Olímpia, a terra do Thermas dos Laranjais. */
function Laranja() {
  return (
    <svg className={s.laranja} viewBox="0 0 80 80" width="58" height="58" aria-hidden>
      <circle cx="40" cy="40" r="38" fill="#F26D4E" />
      <circle cx="40" cy="40" r="31" fill="#F7A68E" />
      <path d="M40 9v62M9 40h62M18 18l44 44M62 18 18 62" stroke="#FBF3EA" strokeWidth="3" />
      <circle cx="40" cy="40" r="5" fill="#FBF3EA" />
    </svg>
  );
}
