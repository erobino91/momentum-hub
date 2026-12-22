# Receita — bio sob medida de um cliente novo

Como foi feita a da Aurora (10/12/2026, `bio.mmtdigital.com.br/aurora`), na ordem, com os
tropeços que custaram tempo. A arquitetura está no `CLAUDE.md` (regra "Bio sob medida") e na
Fase 10 do `MOMENTUM-HUB-PLANO.md`.

## 0. O que o Luis quer de uma bio (decidido, não perguntar de novo)

- Substitui o Linktree. **Cada cliente com a marca dele**: design system se tiver (lista de
  artefatos tipo *Design System* — a Villa da Vó já tem um), senão a logo e as cores do cardápio.
- Referências que ele aprovou: Mennu (Tio Chan, Massa Demais, Matuto's, Baldini) e Pátris (Cabana,
  El Patrone, Chiquin, Tortas do Chef). **Princípios, não cópia**: marca do cliente como matéria-prima,
  comida grande no topo, um botão principal, botão de agir na primeira tela, cartão da loja
  (endereço, horário, botões), vitrine de pratos, blocos de venda que ligam e desligam (cupom,
  cashback, reserva, campanha com prazo, avaliações, grupo VIP), texto no jeito de falar da casa.
- **Começa pelo que paga as contas do cliente.** A Aurora vive do salão → reservar e como chegar no
  topo, delivery embaixo. Hamburgueria de delivery inverte.
- **Fotos**: o produto principal (pizza, burger) só no topo e no dia/bloco dele; o resto mostra
  **variedade** — pratos e drinks. Legenda pela **categoria real do cardápio** (CW), nunca nome de
  prato inventado.
- Ideia que não veio da referência nem dele entra marcada como "sugestão minha".
- Mudança depois de pronta: ele pede no chat, eu edito, publico, confiro. Não existe construtor.
- **Não mexer em código que a bio de outro cliente usa** (o `/r/<id>` e o `bio-render` são do
  construtor, onde a Esfirra está no ar) sem avisar antes.

## 1. Juntar os dados reais (antes de desenhar)

| O quê | De onde |
|---|---|
| cor da marca, WhatsApp, Instagram, endereço, horário, banner de oferta | CW: `list_merchants` → `get_merchant` (MCP cardapio-web) |
| categorias do cardápio (legendas das fotos) | CW: `get_catalog` — vem enorme e salvo em arquivo; ler só nome e status das categorias com `node` |
| o que a casa oferece e em que dia (rodízio, kids, buffet), número de reserva | **texto dos anúncios ativos** pela Graph API, só leitura: `GET /{adset}/ads?fields=name,status,creative{body,object_story_spec,asset_feed_spec}` com o token do `.env` do Momentum Digital. Foi daí que saíram os dias do rodízio e o (17) 99625-0299 dos anúncios |
| nota e avaliações do Google | `Momentum Digital/conexao-gmn/gmn.mjs`: `perfis()` acha o local, `api(.../reviews)` devolve `averageRating`, `totalReviewCount` e os textos. Citar como "Nome I." |
| qual WhatsApp vai na bio | **perguntar ao Luis** — os anúncios e o CW tinham números diferentes; ele escolheu o do CW (3925) |

Fato que não se achou vira pergunta para o Luis, não texto inventado na página.

## 2. Fotos e logo

- Pasta do cliente: `E:\BKP\MMT Digital\<Cliente>\` (Captação, Material, fotos profissionais).
- Escolher por **folha de contato**, não foto a foto: `npm run bio:folha -- "<pasta>"`.
  Captação com 100+ fotos: `npm run bio:folha -- "<pasta>" "" 10 140`.
- Vídeo vira foto: `ffmpeg -ss 2.5 -i video.mov -frames:v 1 frame.jpg` (ffmpeg em
  `C:\Users\luis_\ffmpeg\...\bin`). Os vídeos da Aurora fecham com um cartão terracota da marca.
- Redimensionar: `ffmpeg -i in.jpg -vf "scale=1000:-2" -q:v 4 out.jpg` (topo 1000px, o resto
  700px; ~70–150 KB cada).
- Logo em PNG transparente, recolorido sem perder a transparência:
  `ffmpeg -i logo.png -vf "scale=900:-1,lutrgb=r=255:g=255:b=255" logo-branco.png`.
  Conferir antes se o PNG tem canal alfa (`ffprobe ... pix_fmt` = `rgba`).
- PDF (cardápio do salão) também vai em `public/bio/<cliente>/`: o `.pdf` passa fora do
  middleware desde a BB Onça (11/12/2026). Comprimir antes (PyMuPDF, 160 dpi, JPEG 74: 17 → 4 MB)
  e apontar o link para `https://${URL_BIO}/bio/<cliente>/arquivo.pdf` (redirect pede URL absoluta).
- Cor exata da marca: `ffmpeg -i logo.jpeg -vf "crop=8:8:4:4,scale=1:1" -f rawvideo -pix_fmt rgb24 - | od -An -tu1`.

## 3. Direções no quadro de design (antes de código)

- `guide(intent: design)` → `create_from_type` com o tipo **Design** → `upload_asset` das fotos →
  `canvas.json` + uma tela `.dc.html` por direção, **390px de largura**, uma por vez.
- 2–3 direções de verdade diferentes (ex.: clara/editorial, cor cheia/turista, escura/noite), todas
  com o mesmo conteúdo real, para comparar só o visual. Ele costuma pedir um **híbrido** — fazer
  como tela nova ao lado, sem apagar as outras.
- Contraste: botão com texto branco precisa de fundo escuro o bastante (o coral #F26D4E com branco
  dá 3:1 — reprova; usamos #B4502C). Conferir antes de mostrar.
- Quadro da Aurora (referência de como ficou): `https://claude.ai/artifact/LR8kdZvVLNPJMNhRE4uRvb`.

## 4. No hub

Arquivos (copiar os da Aurora como ponto de partida):

1. `src/lib/bio/sob-medida/<cliente>.ts` — título, descrição, `corTema`, `imagem` (prévia do
   link) e os **links**: chave → `{ rotulo, url, inicio?, fim? }`. WhatsApp com mensagem pronta
   (`zap("Olá, ...! Vim pelo Instagram e quero ...")`). Cada foto clicável é um link próprio
   (`Foto · Massas`) — o relatório mostra qual chamou mais.
2. Registrar em `src/lib/bio/sob-medida/index.ts` (`PAGINAS`).
3. `src/components/bio/sob-medida/<cliente>.tsx` + `.module.css` + `<cliente>-fontes.ts`
   (`next/font/google`). Links sempre por `LinkRastreado` com a chave — **destino nunca vai para o
   componente**. Dia/hora por `useAgora` (fuso de São Paulo).
4. Registrar o desenho em `src/components/bio/sob-medida/index.ts` (`DESENHOS`).
5. Fotos em `public/bio/<cliente>/`. **Trocou a foto? Nome novo** (`rodizio-pizza.jpg`), não
   sobrescrever — o navegador guarda a antiga.
6. A linha de `link_pages` do cliente já tem de existir (criada pelo painel `/agencia/<empresa>`),
   em rascunho.

Armadilhas que já morderam:

- **CSS Module só aceita seletor com classe local**: `.pagina a:focus-visible`, nunca `a:focus-visible`
  solto (derruba o build).
- **Trilho com rolagem lateral + `scroll-snap`**: sem `scroll-padding-inline` a primeira foto gruda na
  borda e come a margem.
- **Componente dentro do componente** (`function Link()` dentro do render) recria os links a cada
  toque — usar uma função que devolve props.
- `<img>` com `width`/`height` reais (evita a página pular) e `loading="lazy"` abaixo da dobra.
- Lookup no registro sempre com `Object.hasOwn` (`/r/constructor/...`).

## 5. Conferir antes de publicar

```bash
npm run build && npm run lint
npx next start -p 3000                      # SEM a prévia: é assim que o bio:checar espera
npm run bio:checar                          # 12 checagens, cria e apaga a página de teste
# para ver o desenho do cliente ainda em rascunho, suba de novo com a prévia:
BIO_PREVIA_RASCUNHO=1 npx next start -p 3000
npm run bio:prints -- <slug>                # prints em %TEMP%\prints-bio\<slug>
```

- **Rebuild com o servidor de pé serve CSS velho.** Matar o que escuta na 3000 antes de cada build
  (PowerShell: `Get-NetTCPConnection -LocalPort 3000 -State Listen` → `Stop-Process`).
- **Apagar `.next/cache` não limpa o cache do Next** — ele também guarda em memória. Reiniciar.
- **`fetch` do Node ignora o header `host`**: teste do domínio `bio.` local usa `http.request`
  (o `bio:checar` já faz); com `fetch` volta 307 para o login e parece defeito.
- Os prints rolam a página inteira antes — sem isso a foto `lazy` do rodapé sai em branco.
- O 404 no console é o favicon, que o hub inteiro não tem. Não é da bio.

## 6. Publicar

1. Commit (`feat(bio): ...`) e `git push origin main` → a Vercel publica em ~1 min. Pronto quando
   `curl https://bio.mmtdigital.com.br/r/x/y` responde `Link não encontrado`.
2. `npm run bio:checar -- producao`.
3. Ligar: `active = true` na linha do cliente (PostgREST com a chave secreta, ou o painel). Vale na
   hora — a página lê `active` fora do cache.
4. `npm run bio:prints -- <slug> producao` e olhar os prints.
5. **Clique e visita de teste em produção contam no relatório do cliente** — apagar
   (`link_clicks` e `link_views` da página com `ua` de curl/teste). Os prints
   (`HeadlessChrome`) e a página aberta pelo hub não contam visita.
6. O gate da fase é o `npm run verify:fase3` contra produção (`HUB_URL=https://portal.mmtdigital.com.br`).
   Ele usa `.supabase-token.txt`; token vencido = 401 = gate aberto até o Luis gerar outro.
7. Avisar o Luis com o link. **Quem troca o link no Instagram é ele**, depois da aprovação do dono.
   QR Code do balcão = o mesmo link com `?o=qr` (está no cartão da página em `/bio`): é o que
   separa "Pelo QR Code" das outras visitas.
8. Pixel da Meta: a bio funciona sem; para mandar evento, falta o ID do Pixel e o token de CAPI do
   cliente (`link_pages.pixel_id` e `link_secrets`).
