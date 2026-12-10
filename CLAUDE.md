# CLAUDE.md — Momentum Hub

Portal do cliente da MMT (`portal.mmtdigital.com.br`). Next.js 14 + TS + Tailwind 3 +
Supabase (`@supabase/ssr`), deploy Vercel região `gru1`.

## Antes de mexer

Ler `MOMENTUM-HUB-PLANO.md` (raiz deste repo). São 10 fases (0–9), **uma por vez**:
ao fim de cada fase, parar, resumir e aguardar "go". Um commit por fase.

## Regras do projeto

- **`cookieOptions.domain` é o SSO.** Os três clients Supabase (browser, server,
  middleware) chamam `cookieOptionsPara(host)` de `src/lib/supabase/cookie-options.ts`.
  Nunca criar um client Supabase sem passar `cookieOptions` — quebra o login compartilhado
  com `fila.` e `cmv.`. A função só aplica o domínio quando o host atual pertence a ele:
  em `localhost` e `*.vercel.app` o cookie vira host-only, porque o navegador descarta
  `Set-Cookie` com `Domain` que não casa — e cookie descartado = login em loop.
- **No middleware, não rodar código nenhum entre `createServerClient` e `getUser()`.**
  Armadilha real do `@supabase/ssr`; o Fila de Espera já apanhou dela.
- **Anon key só no frontend.** A chave secreta (`SUPABASE_SECRET_KEY`) passa por cima da
  RLS: só via `src/lib/supabase/secreto.ts`, nunca importada de Client Component. Ela
  existe porque a página pública do bio não tem sessão.
- **Roteamento por domínio lê o header `host`, não `nextUrl.hostname`.** Em `next start`
  o `nextUrl` é montado a partir da configuração do servidor e devolve sempre `localhost`
  — o roteamento de `bio.` nunca dispararia. Ver `src/middleware.ts`.
- **IP de visitante nunca é gravado cru** — só `sha256(BIO_IP_SALT:ip)`. Para a Meta,
  porém, `client_ip_address` e `client_user_agent` vão **sem hash**: são os dois campos
  que a CAPI exige em claro, e hasheá-los zera o casamento do evento.
- **Os números do dashboard moram aqui desde a Fase 6.** Saíram do projeto
  `mynolirdauvkubxvlddt` para `dashboard_periods`, e o slug secreto deixou de ser o que
  separa um cliente do outro — agora é a RLS. O payload de `src/lib/dashboard.ts` continua
  montado campo a campo: ele vira prop de Client Component e viaja no RSC, então a linha
  crua (com `id` e `org_id`) não sai de lá.
- **O financeiro é da agência, e o cliente não vê a própria mensalidade.**
  `billing_contracts`, `billing_values` e `billing_charges` têm policy
  `is_agency()` sem ramo de org — nem o dono da empresa lê o próprio contrato.
  Três decisões sustentam o resto: **o contrato não guarda valor** (o valor mora
  em `billing_values` com a data de vigência, e reajuste é linha nova — uma
  coluna `valor_atual` seria a segunda verdade); **a cobrança do mês é
  materializada com o valor congelado** (derivar do contrato de hoje faria o
  passado se reescrever quando alguém pausa ou reajusta); e **não existe status
  "atrasado"** — é `pendente` com vencimento no passado, calculado por
  `estadoCobranca()` em `src/lib/financeiro.ts`. Status de atraso gravado
  envelhece calado: ninguém roda o job, e a tela mente sem dar sinal.
- **Dia 31 não existe em fevereiro.** `vencimento_do_mes()` corta no último dia
  do mês, e mora no banco para a geração e a tela não discordarem da data.
  `gerar_cobrancas()` é idempotente (`do nothing` no conflito): é o que dispensa
  cron, e clicar duas vezes não desfaz pagamento nem reescreve valor.
- **ASAAS recebe a cobrança pronta; o hub segue sendo a verdade.** "Gerar cobranças"
  também cria o pagamento no ASAAS (`src/lib/asaas.ts`), e clicar de novo só reenvia o
  que falhou — o `externalReference` é o id da cobrança no hub e é conferido antes de
  criar, para nunca cobrar duas vezes. A volta é só pelo webhook
  (`/api/asaas/webhook`, token em `ASAAS_WEBHOOK_TOKEN`), e ele só vira **pendente** em
  pago. Marcar pago, desfazer e cancelar no hub repetem o ato lá (`receiveInCash`,
  `undoReceivedInCash`, `DELETE`) — senão o ASAAS segue mandando lembrete para quem já
  pagou. Cliente do ASAAS é achado pelo CPF/CNPJ antes de ser criado: boa parte já
  estava lá. No `.env.local` a chave vai como `\$aact_...` (o Next expande `$`).
- **Precificação e Lives são da agência, não do cliente.** `pricing_products`,
  `pricing_config`, `live_materials` e `live_sessions` têm policy `is_agency()` sem ramo de
  org: nenhuma tela de cliente lê essas tabelas. `live_sessions.stream_key` é a chave da
  transmissão do Instagram do cliente — não entra em `select` de página nenhuma; quem
  precisa dela é o worker (`worker/` neste repo desde set/26), que lê com a chave secreta.
- **Bucket `materials` é privado e a coluna guarda caminho, não URL.** No projeto antigo ele
  era público e o mp4 de qualquer cliente abria por link direto. `source_url`/`file_url` de
  `live_materials` guardam `<org>/raw/arquivo.mp4`; worker e painel assinam a URL na hora.
  Guardar URL pública ali seria guardar link que não abre.
- **Material de live sobe do navegador direto para o Storage, nunca por server action.**
  O corpo de uma server action para em 1 MB no Next e em 4,5 MB na Vercel — tetos que
  nenhuma configuração levanta — e vídeo nenhum cabe nisso. Enquanto o arquivo passou por
  `enviarMaterial`, o upload do painel **nunca funcionou**: dizia "Enviando…" e não subia
  nada. O servidor faz o que sabe fazer (confere `is_agency()`, decide o caminho, assina com
  `createSignedUploadUrl`); os bytes vão de `enviar-material.tsx` por `XMLHttpRequest`, que
  é o único jeito de ter progresso — o `supabase-js` sobe por `fetch`, e `fetch` não reporta
  upload. As regras do arquivo (tamanho, extensão) moram em `lives/limites.ts`, fora do
  `"use server"`: constante exportada de arquivo `"use server"` derruba o build.
- **A exceção ao `BotaoEnviar` é o envio de material.** `useFormStatus` só enxerga
  formulário com server action no `action`; com envio no cliente ele nunca sairia do estado
  parado, então ali o estado é local. É a única tela do projeto assim.
- **Conversão mostra progresso, e o carimbo importa tanto quanto o número.** O worker
  escreve `live_materials.progresso` (0–100, do `-progress` do ffmpeg, com freio de 2 pontos
  e 1,5s para não virar dezenas de writes) e `progresso_em`. Sem o carimbo, barra parada em
  12% é idêntica a worker morto — que é exatamente o que aconteceu em 03/09, quando o
  QuickEdit do console do Windows congelou a janela do worker e ninguém tinha como saber.
- **Live agendada vive em `scheduled`, nunca em `starting`.** As duas coisas que o worker faz
  com `starting` matariam o agendamento: `tick()` sobe qualquer uma no primeiro ciclo, e
  `reconcile()` marca toda `starting` órfã como `error` no boot — ou seja, reiniciar o worker
  apagaria as agendadas. `scheduled` é o status que nenhum dos dois olha, e é por isso que ele
  existe. Hora perdida com o worker desligado vira `missed` (não `error`: erro é RTMP caindo, e
  confundir os dois manda procurar defeito onde só houve um `.bat` fechado); desistir antes da
  hora vira `canceled`, escrito pelo painel sem passar por `ending` — não há ffmpeg para
  derrubar.
- **`encerrar_em` é intenção, `auto_cutoff_at` é consequência.** O primeiro vem do operador
  antes de começar; o segundo o worker escreve na largada, como o **menor** entre `encerrar_em`
  e início + 3h50. As 3h50 seguem sendo **teto, não alvo** — término mais curto manda, mais
  longo não estica a live. Guardar os dois na mesma coluna não daria para distinguir pedido de
  cálculo, e `startSession` sobrescreve `auto_cutoff_at` de qualquer jeito. A rede de segurança
  do `tick()` que relê essa coluna passa a cobrir o término agendado de graça, sem saber que
  ele existe.
- **Fuso é sempre `America/Sao_Paulo`, e mora em `src/lib/data.ts`.** A Vercel roda em **UTC**,
  então toda data e hora tratada sem fuso explícito sai errada só em produção — em local, onde
  a máquina já é BRT, tudo parece certo. Zona IANA, nunca `-03:00` cravado: o Brasil acabou com
  o horário de verão em 2019, mas se voltar a zona acompanha sozinha. São **dois** erros
  distintos, e os dois já morderam este projeto:
  - **Na entrada**, `datetime-local` entrega `"2026-09-04T19:00"` sem fuso, e quem fizer
    `new Date(t)` completa com o fuso de **quem executa**. Converter no servidor gravava três
    horas adiantado. Quem converte é o navegador: `CampoInstante` (`src/components/ui/`) nas
    lives, `paraInstante` no editor da bio — que fazia isso errado até 04/09 e tinha a janela
    dos botões deslocada em produção.
  - **Na saída**, `toLocaleTimeString` sem `timeZone` e `toISOString().slice(0, 10)` devolvem
    UTC. O segundo é o mais traiçoeiro: era assim que `hojeISO()` calculava "hoje", e a partir
    das 21h de Brasília ele já retornava amanhã — marcando como atrasada uma cobrança que ainda
    tinha o dia inteiro pela frente.

  Data **pura** (`date`, como vencimento e mês de referência) é outro assunto e já está certa:
  `financeiro.ts` e `periodos.ts` fatiam a string (`iso.split("-")`) e usam `Date.UTC`, sem
  nunca deixar o fuso entrar. Não "conserte" isso para `new Date(iso)` — é o que faria
  `2026-09-04` virar dia 3 na tela.
- **`restaurants.id` é sempre o `orgs.id` do mesmo cliente.** A tabela é uma extensão 1:1 de
  `orgs` para o módulo Fila de Espera, travada por FK `on delete restrict` — nunca gerar id
  novo ali. Quem enxerga as tabelas do Fila é quem tem `profiles`, **não** quem tem
  `membership`: membership decide SE o usuário chega ao módulo, `profiles` decide O QUE ele
  faz dentro. Por isso o balcão não tem membership — teria acesso org-wide e veria o
  dashboard de faturamento do dono.
- **As policies do Fila não têm ramo `is_agency()`, e é de propósito.** A agência não tem o
  que fazer com nome, telefone e data de nascimento dos clientes do salão. `verify:fase4`
  afirma isso explicitamente para ninguém adicionar o bypass por reflexo.
- **Não existe módulo "liberado" para um cliente e não para outro.** O serviço não é
  fragmentado: todo cliente tem os quatro módulos. O que varia é o módulo estar
  **configurado** — e isso é derivado do recurso existir **para valer**, nunca de um estado
  marcado na mão: dashboard = ter mês publicado; bio = ter página **no ar** (`active`), não
  só linha criada; fila = restaurante preparado. Quem responde é `modulos_configurados(org)`;
  `module_config` só guarda configuração. Se aparecer a vontade de "desligar só para este
  cliente", é a ideia errada voltando: o caminho é não configurar ainda, e o cliente vê
  **"em configuração"**.
- **Módulo que a agência não configura acende sempre** — hoje só o CMV, pela flag
  `semConfiguracao` de `src/lib/modules.ts`, lida por `moduloPronto()` no portal e no painel.
  A regra acima continua valendo para os outros três; a diferença é que no CMV quem preenche
  insumo, receita e produto é o **cliente**. Acender só depois de existir dado trancaria do
  lado de fora justamente quem tem de criar o primeiro insumo — por isso a exceção mora em
  `modules.ts` e não vira uma coluna sempre `true` no banco. No CMV o dado é por empresa
  (`orgId`), e a agência lê o de qualquer cliente sem escrever em nenhum.
- **Recurso existir não é recurso funcionar.** `link_pages.active` nasce `false` e
  `criarPagina` não mexe nele, então toda página de bio nasce rascunho — e a página pública
  é lida com `.eq("active", true)`. Enquanto a regra foi "existe linha", a BB Onça teve o
  card de Bio aceso apontando para um 404. Ao acrescentar módulo ou critério, a pergunta é
  "o cliente clicando nisto chega em algo que funciona?", não "a linha existe?".
- **`fila` é por usuário, não por empresa.** Quem clica no card é uma pessoa, e o acesso
  ao Fila vem de `profiles`. Restaurante existir com o dono ainda sem `profiles` acende o
  card para levar a "esta conta não atende nenhum restaurante" — por isso `prepararFila`
  cria os dois.
- **A página pública do bio veste a cor do cliente, não a da Momentum.** Nada em
  `bio-render.tsx` usa token do portal: as cores saem do `theme` (jsonb) e entram como estilo
  inline; a forma mora nas classes `bio-*` de `globals.css`. São dois visuais — o **clássico**
  (o linktree neutro, que é o padrão e por isso página publicada não muda de cara em deploy) e a
  **Vitrine**, um layout só para todos os nichos, com paleta, textura, forma e sugestões vindas
  de `src/lib/bio/nichos.ts`. Nicho novo é uma entrada naquele objeto, não uma varredura pelo
  `src/`. Qual link é o CTA é a coluna `link_buttons.destaque`, não "o primeiro da lista":
  restaurante com duas unidades tem dois principais e eles não são vizinhos na ordem.
- **O editor de bio é um construtor: estado local + um Salvar, e nenhuma action dele
  redireciona.** A tela inteira (página + lista de botões) mora no navegador e o preview lê esse
  estado, então tudo aparece na hora. Antes eram três formulários, cada um com `redirect()` no
  fim — e enviar um derrubava o que estava aberto nos outros: escolher o nicho e adicionar um
  botão em seguida devolvia a página ao visual padrão, porque o nicho nunca tinha chegado ao
  banco. Quem grava é `salvarBio`, uma action só, com o payload em JSON num campo escondido
  (`FormData` plano não expressa lista ordenada, e a ordem dos botões é dado). Id de botão novo
  nasce no navegador; o `page_id` é sempre o do servidor. **Não revalidar `/bio/[id]`** ao
  salvar: trocar as props por baixo é outro jeito de perder o que ainda não foi gravado.
  O `verify:fase3` dispara essas actions sem JavaScript copiando **todos** os campos escondidos
  do formulário — com `useFormState` não existe mais um `$ACTION_ID` sozinho.
- **Bio sob medida (Fase 10): uma página por cliente, no código, e o destino só no servidor.**
  Dados e links em `src/lib/bio/sob-medida/<cliente>.ts`, desenho em
  `src/components/bio/sob-medida/<cliente>.tsx`, fotos em `public/bio/<cliente>/`. Slug que está
  no registro **nunca** cai no `BioRender` antigo, nem fora do ar (daria uma bio vazia). O
  clique é `/r/<slug>/<chave>`: chave fora do registro é 404, e o lookup usa `Object.hasOwn`
  (`/r/constructor/...` acharia o protótipo). O `/r/<id>` do construtor ficou intocado.
  **Cliente novo: seguir `docs/BIO-SOB-MEDIDA.md`** (dados, fotos, direções, hub, testes, publicar) e
  os scripts `npm run bio:folha | bio:prints | bio:checar`.
- **`force-dynamic` não impede o Next 14 de guardar `fetch` numa rota de API.** O supabase-js
  usa `fetch`, e a rota de clique guardava "esta página está no ar?" no Data Cache por um ano:
  a página saía do rascunho e o clique seguia 404. Rota que não pode ler cache declara
  `fetchCache = "force-no-store"`; leitura que não pode envelhecer usa
  `clienteSecreto({ semCache: true })` (é como a sob medida lê `active`). Apagar
  `.next/cache` não limpa: o servidor também guarda em memória — reiniciar.
- **Lead da LP não se apaga, se descarta — e cada evento da Meta sai uma vez só.**
  `/agencia/leads` lê `lp_leads`; a situação muda pelo seletor da linha e manda para o
  Pixel da Momentum (`MMT_PIXEL_ID`/`MMT_CAPI_TOKEN`): chegada → `Lead`, proposta →
  `PropostaEnviada`, cliente → `Purchase` com o valor mensal. A Meta não desfaz o que
  recebeu, então quem segura a repetição é o `unique (lead_id, evento)` de
  `lp_lead_eventos`, não a tela; `enviado_em` nulo é evento que não chegou e a linha
  oferece reenviar. O `Lead` usa o **id do lead como `event_id`** — o form da LP gera o
  id no navegador, o Pixel da página de obrigado usa como `eventID` e
  `/api/leads/chegou` repete na CAPI. Por isso o anon insere por coluna e `id` está na
  lista: tirar quebra o form. Para testar envio, `META_TEST_EVENT_CODE` com o código da
  aba "Testar eventos" **aberta**: código inventado é aceito e o evento entra como real.
- **RLS em toda tabela nova**, filtrando por `current_org_id()`.
- Migrations versionadas em `supabase/migrations/`, nunca DDL solto no painel.
- Nunca imprimir chaves ou segredos na saída, nem dentro de comandos.

## Interface (Fase 8)

Os tokens moram em `src/app/globals.css` e são mapeados em `tailwind.config.ts`. As
primitivas ficam em `src/components/ui/` — **código novo usa elas**, não classe solta.

- **Token em canal RGB, não em hex.** `--brand: 227 27 27`, mapeado como
  `rgb(var(--brand) / <alpha-value>)`. É o que faz `bg-brand/15` funcionar: com o valor em
  `var(--x)` cru, o Tailwind 3 **não gera a regra** e a classe some sem erro — foi o que
  acontecia com `bg-accent/15` no selo de "pronto" da `/agencia`.
- **Vermelho da marca é `#E31B1B`** (o mesmo da `lp-agencia`), com branco por cima. Como
  texto no escuro ele reprova em contraste (4,1:1) — para isso existe `brand-ink`
  (`#FF5A5A`, 6,4:1).
- **Marca ≠ perigo.** Vermelho preenchido só na ação principal (uma por tela), no símbolo,
  na aba ativa e no anel de foco; nunca em selo de estado. Em lista, quem apaga é a variante
  `destrutivo` (neutra até o hover) dentro de `ConfirmarAcao` — o vermelho cheio de apagar só
  aparece dentro do diálogo, com a intenção já declarada.
- **Nada destrutivo sem `ConfirmarAcao`.** Use `digite="<palavra>"` no que não dá para
  desfazer (apagar mês, apagar empresa).
- **Todo formulário envia por `BotaoEnviar`**, que mostra o estado de envio. Só um formulário
  do projeto fazia isso antes.
- **Rótulo visível sempre** (`Campo`), nunca só `placeholder`. Campo tem 16px no celular:
  abaixo disso o Safari do iPhone dá zoom sozinho ao focar.
- `campoClasse` e `botaoClasse` **não existem mais** — foram apagados quando a última tela
  migrou. Não existe mais nenhuma classe de cor solta no `src/`: `border-white/x`,
  `bg-white/x`, `text-red-300` e companhia saíram todas, e o alias `accent` da era laranja
  também.
- **Nome de cor não pode colidir com utilitária do Tailwind.** A superfície de fundo chama-se
  `canvas`, não `base`: com `colors.base`, o Tailwind emite um `.text-base` de **cor** depois
  do `.text-base` de tamanho de fonte, e todo texto com essa classe vira quase preto. Vale
  para qualquer nome novo — `text-*`, `font-*` e `leading-*` já existem como escala.
- **Cada variante de botão declara a própria cor de borda.** Entre duas utilitárias de
  `border-color`, quem ganha é a que vem depois na folha de estilo, não no `className`.
- **A casca vem de `src/components/shell.tsx`**: `AgenciaShell` (menu lateral) para as telas
  da agência, `PortalShell` (barra no topo) para as do cliente. Página não monta `<main>` nem
  cabeçalho próprio. `/bio` escolhe uma ou outra pelo papel de quem entrou.
- **Toda rota exporta `metadata.title`** — o layout raiz aplica o template `%s · Momentum
  Hub`. Sem isso a aba do navegador não diz em que tela o usuário está.
- **O painel da agência lê `agencia_empresas()` e `agencia_acessos()`**, não monta a lista
  consulta a consulta. As duas são `security definer` e começam por `is_agency()` — sem essa
  linha seriam um jeito de qualquer sessão listar as empresas todas. `agencia_acessos()` lê
  `auth.users` e aposentou o `listUsers(1000)` da Admin API na tela.
- **A casa da agência não é cliente.** O login da equipe mora na org `momentum-digital`, e
  sem filtro ela aparecia na lista de empresas, no financeiro ("sem contrato"), nas lives e no
  contador do menu. Quem separa é `interna(orgs)` — empresa com membro de papel `agency` —,
  derivado como "módulo configurado", não marcado à mão. As RPCs chamam direto; consulta a
  `orgs` que lista empresa filtra `.eq("interna", false)` (coluna computada do PostgREST).
  **Lista nova de empresa sem esse filtro traz a agência de volta.** Pelo mesmo motivo o
  usuário agência do `verify:fase9` mora numa empresa própria.
- **Faturamento do mês é sempre `fat_mesa + fat_delivery + fat_ifood`**, nunca a coluna
  `fat_total`. Vale na RPC e no `dashboard-view.tsx` — as duas telas não podem discordar.
- **Filtro e busca ficam na URL** (`?q=`, `?filtro=`), por formulário GET: recarregar,
  voltar e mandar o link para alguém precisam dar no mesmo resultado.
- **Tabela vira lista no celular** (`hidden lg:block` + `lg:hidden`). Tabela que rola de lado
  esconde coluna e obriga a arrastar para descobrir o que existe.
- **`ConfirmarAcao` com `digite=` no que não tem volta** (apagar mês); sem `digite` quando a
  pergunta basta (remover produto da precificação).
- **O formulário de dar acesso não vira diálogo.** A senha sorteada aparece uma vez no
  resultado, e diálogo que fecha ao enviar levaria a senha junto.
- **Número entra e sai por `src/lib/numero.ts`** — a tela e a action usam a mesma leitura.
  `paraNumero` aceita `147.456,00`, `147456,00` e o americano `147,456.00` colado de
  planilha. Ponto seguido de exatamente três dígitos é milhar; qualquer outra quantidade é
  decimal (`12.50` são doze e cinquenta). O `Number(texto.replace(",", "."))` que estava na
  action devolvia NaN para qualquer valor com separador de milhar, e NaN virava campo vazio.
- **`fat_total` e ticket médio são calculados, não digitados.** O formulário soma
  salão + delivery + iFood e grava o resultado em `fat_total`, para a coluna deixar de
  discordar do que o dashboard mostra. Ticket é faturamento ÷ pedidos e nem existe como
  coluna.
- **Mês publicado é a coluna `publicado`, não "a linha existe".** O sincronizador do Meta
  cria o mês no dia 1 para ter onde gravar `meta_invest`; com a regra antiga o cliente
  veria, até alguém fechar, um mês com "R$ 0,00" e "↓ -100,0 %" — porque `n()` do
  dashboard lê nulo como zero. É a mesma lição do bio (`link_pages.active`): o recurso
  precisa existir **para valer**. Três coisas seguram isso: **ninguém liga a chave à mão**
  (`salvarPeriodo` grava `publicado: true` sempre — chave separada é como um mês fechado
  ficaria invisível sem ninguém notar); **quem esconde o rascunho é a RLS**, não o
  `.eq("publicado", true)` de `carregarDashboard` — enquanto foi só o app, a regra morava
  numa linha de um arquivo e a próxima consulta a perderia calada; e **o rascunho nasce
  com tudo em branco**, com as 19 colunas `default 0` enviadas explicitamente como `null`,
  senão o formulário de fechamento se pré-preencheria com zeros que ninguém apurou. Quem
  conta mês para "atrasado" e para o card (`agencia_empresas`, `modulos_configurados`) só
  conta publicado.
- **Empresa com conexão vinculada não digita os campos daquela conexão.** As conexões
  estão em `src/lib/conexoes.ts` — uma coluna de `orgs` por plataforma, e é o par de
  `relatorio-portal/fontes/index.mjs` do lado da integração: lá a fonte que coleta, aqui a
  coluna que vincula. A coluna guarda o **identificador** da loja, nunca a
  credencial. Os campos com `origem` viram `Calculado` no fechamento do mês, e
  `salvarPeriodo` relê as colunas de vínculo no banco antes de decidir — a marca em
  `src/lib/periodos.ts` sozinha seria só a tela. A trava existe porque a action grava
  **todas** as colunas de `CAMPOS_PERIODO` e campo em branco vira `null`: publicar o mês
  depois de sincronizar apagaria em silêncio o que a API preencheu. E, no mês que ainda não
  existe, o valor atual é relido e reenviado em vez de omitido — coluna omitida num `insert`
  não fica em branco, pega o `default 0` da tabela, e o cliente veria "R$ 0,00 investido"
  até alguém rodar o sincronizador. Quem escreve é o `sync.mjs` da integração, e quem
  **vincula** também é o back-end dela (`gravarVinculo`): desde 05/10/26 não existe campo de
  conexão na tela — o cartão "Conexões" da empresa só mostra. Voltar a digitar é esvaziar a
  coluna por lá.
- **`module_config.config.secoes` decide os blocos do dashboard — e o que é "mês
  completo".** A chave sempre existiu e o dashboard sempre a leu, mas não havia tela: todo
  cliente caía no padrão e via os oito blocos, inclusive os que a agência nunca preencheu
  para ele. O cartão "Blocos que o cliente vê" grava a lista, e o sincronizador só publica
  um mês sozinho quando toda coluna dos blocos ativos está preenchida. Desmarcar um bloco
  esconde ele do cliente **e** para de exigir aquele número para fechar o mês.
- **`fat_proprio` ("Cardápio próprio") não é lido por tela nenhuma** — nem no dashboard do
  cliente, nem no painel. Continua sendo coletado; se um dia ninguém sentir falta, é
  candidato a sair.
- **A tabela de precificação não é um `<form>`.** Cada linha tem o diálogo de remover, que é
  um formulário, e formulário dentro de formulário é HTML inválido. Por isso `salvar.ts`
  expõe `salvarPrecificacao` como server action chamada direto do componente
  (`useTransition`), e não por `action={}`.
- **A chave da transmissão só aparece dentro de diálogo.** Era um campo aberto no meio da
  página, ao lado do seletor de arquivo, com o segredo do Instagram do cliente à mostra.
- **`Dialogo` fecha ao enviar, menos quando `fecharAoEnviar={false}`.** Envio demorado (subir
  vídeo) precisa da rodinha visível; fechar na hora parece que nada aconteceu.
- Diálogo dentro de diálogo funciona (`<dialog>` nativo empilha no top layer) e o Esc fecha
  só o de cima — verificado no navegador, é o caso de remover material.
- **Cor de gráfico é literal, não token.** O recharts escreve `fill` como atributo de
  apresentação do SVG, e `var()` só é resolvido em propriedade CSS — token ali vira cor
  inválida. As constantes de `grafico.tsx` acompanham `globals.css` na mão.
- **O verde do faturamento não vira vermelho.** Verde ali é semântica (dinheiro, alta), não
  marca; o vermelho da Momentum entra no símbolo, no traço da seção e no botão principal.
- **`/dashboard` não monta o próprio cabeçalho.** Quem monta é o `PortalShell`, igual às
  outras telas do cliente — antes o cliente saía do portal para uma tela que não parecia o
  mesmo produto.

## Base de reuso

Copiar padrões do `../Fila de Espera` (projeto mais maduro do workspace): clients
Supabase, `current_restaurant_id()` → vira `current_org_id()`, scripts
`scripts/verify-rls.mjs`, estrutura de migrations.

## Comandos

```bash
npm run dev      # local :3000
npm run build    # valida tipos — rodar antes de fechar qualquer fase
npm run lint
npm run verify   # Fases 1, 3, 4, 6 e 9
npm run verify:fase1   # identidade, acesso dado pela agência, isolamento por RLS
npm run verify:fase3   # bio: RLS das 4 tabelas, clique, hash de IP, CAPI, host bio.
npm run verify:fase4   # fila: portal e agência leem 0 linhas, partner, FK, realtime
npm run verify:fase6   # dashboard/pricing/lives: cópia linha a linha, RLS, bucket privado
npm run verify:fase9   # financeiro: RLS das 3 tabelas, bordas de calendário, valor congelado
```

O `verify:fase2` foi apagado na Fase 6: ele testava a RPC do projeto antigo e o vazamento do
slug, e as duas coisas deixaram de existir. A checagem que sobreviveu (`?org=` só vale para
agência) mudou de casa para o `verify:fase6`.

Os verifies das Fases 3 e 6 precisam do app respondendo para as checagens de ponta a ponta —
`npm run start` em outro terminal, ou `HUB_URL=<url>` apontando para o Vercel. Sem isso
eles pulam essas linhas e dizem que pularam.

O `verify:fase4` cobre o **banco**; o app do Fila é outro repo e tem a suíte dele, que roda
contra este projeto com `node scripts/run-suite.mjs --alvo hub` lá.

**Armadilha do `supabase-js` com realtime — vale para script E para app.** O canal conecta
como `anon`, a RLS barra tudo e parece realtime morto, mas o servidor responde o join com
`{"status":"ok"}` e o binding ecoado: nada indica erro, a tela só nunca se mexe. E é
intermitente, então passa por revisão e teste e aparece na mão do usuário — foi assim que
chegou ao balcão do Fila.

- **Em script:** passe a opção `accessToken` **e** `await cli.realtime.setAuth(token)`. Só a
  primeira e um listener de auth com sessão nula apaga o token; só a segunda e o token é
  setado num `.then()` que ninguém espera.
- **No app:** nunca `.subscribe()` na montagem. `await supabase.auth.getSession()` →
  `await supabase.realtime.setAuth(token)` → aí sim entrar no canal. O client lê a sessão do
  cookie de forma assíncrona e o `subscribe()` ganha a corrida com facilidade.
- Sempre refazer a busca ao (re)`SUBSCRIBED` e em `visibilitychange`: reconexão não reenvia o
  que passou enquanto o socket esteve fora.

## Migrations

`node scripts/aplicar-migration.mjs supabase/migrations/<arquivo>.sql`.

Aplicadas pela API de gestão (`POST /v1/projects/{ref}/database/query`) com o token de
`.supabase-token.txt`. **Mandar o arquivo inteiro numa requisição devolve 400 sem corpo** —
por isso o script corta nas linhas `-- ------` e manda seção por seção.

**Script novo que fala com essa API precisa mandar `User-Agent`.** Sem ele o Cloudflare da
Supabase devolve `403` com corpo `error code: 1010` — bloqueio pela assinatura do cliente, não
por token inválido, e o 403 faz parecer que o token morreu. O `curl` passa porque manda o
dele; `urllib` do Python e `fetch` sem header, não.

## Quem cria a conta do cliente

**A agência.** Em `/agencia`, `criarAcessoCliente` cria o usuário pela Admin API (chave
secreta) e já grava o membership; a senha sorteada aparece **uma vez** na tela de quem criou
e não é guardada em lugar nenhum — por isso essa action devolve resultado em vez de
redirecionar (senha em querystring entra no histórico e no log de acesso).

O autocadastro **não existe**: a página `/cadastro` foi removida e o projeto está com
`disable_signup: true`. Até a Fase 6 era o contrário — a agência registrava um convite e o
acesso só nascia quando o cliente ia se cadastrar. O passo final ficava com quem menos tinha
motivo para dá-lo: a Villa passou oito dias com convite pendente e zero membro. Se aparecer a
vontade de reabrir cadastro público, é essa ideia voltando.

O primeiro usuário `agency` continua nascendo de SQL direto (`memberships` com papel
`agency`) — já feito para `luis_fossalussa@hotmail.com` na org `momentum-digital`.
