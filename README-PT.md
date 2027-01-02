<h1 align="center">Biometria Eleitoral</h1>

<p align="center">
  Mapa e painéis para achar duplicidades e possíveis fraudes no cadastro biométrico de eleitores: onde estão os casos,
  a triagem de cada um e a qualidade da coleta. Com dados fictícios.
  <br />
  <a href="https://carloshrabelo.dev/biometria-eleitoral/"><strong>carloshrabelo.dev/biometria-eleitoral</strong></a>
  <br />
  <sub><a href="README.md">English</a> · <strong>Português</strong></sub>
</p>

<p align="center">
  <a href="https://github.com/carloshrabelo/biometria-eleitoral/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/carloshrabelo/biometria-eleitoral/actions/workflows/ci.yml/badge.svg?branch=main" /></a>
  <img alt="Status: protótipo" src="https://img.shields.io/badge/status-prot%C3%B3tipo-orange" />
  <img alt="Dados fictícios" src="https://img.shields.io/badge/dados-fict%C3%ADcios-lightgrey" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" />
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="OpenLayers 10" src="https://img.shields.io/badge/OpenLayers-10-1F6B75?logo=openlayers&logoColor=white" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="React Router 8" src="https://img.shields.io/badge/React_Router-8-CA4245?logo=reactrouter&logoColor=white" />
  <img alt="Zustand 5" src="https://img.shields.io/badge/Zustand-5-443E38" />
  <img alt="i18next pt/en" src="https://img.shields.io/badge/i18next-pt%20%7C%20en-26A69A?logo=i18next&logoColor=white" />
  <img alt="Playwright + axe" src="https://img.shields.io/badge/Playwright-axe-2EAD33?logo=playwright&logoColor=white" />
  <img alt="pnpm 11" src="https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white" />
  <img alt="Node 24" src="https://img.shields.io/badge/Node-24-5FA04E?logo=nodedotjs&logoColor=white" />
</p>

---

## Prints

Dados inventados, fotos ilustradas (DiceBear). Refeitos com `pnpm screenshots` (veja [Scripts](#scripts)).

### Batimento biométrico

| Mapa: Ocorrências                                                                                                      | Top 10 pluralidades                                                                                         | Mapa de calor, tema escuro                                                   |
| ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| ![Mapa do Brasil com as pizzas de duplicidades e pluralidades de cada zona e a Legenda aberta](docs/images/pt/map.png) | ![As 10 zonas com mais pluralidades numeradas no mapa, o ponto maior para a 1ª](docs/images/pt/map-top.png) | ![Mapa de calor das ocorrências no tema escuro](docs/images/pt/map-heat.png) |

| Análise de uma zona                                                                                                                 | Caso lado a lado                                                                             | Resumo                                                                                           |
| ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| ![Goiânia com as zonas da pessoa numeradas e a Análise com as inscrições, fotos ilustradas e digitais](docs/images/pt/analysis.png) | ![As inscrições de um caso lado a lado, com o que difere destacado](docs/images/pt/case.png) | ![Resumo: casos por falha, prioridade e semelhança nas conciliações](docs/images/pt/summary.png) |

| Casos                                                                         | Ranking                                                                                          | Dedos                                                                         |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| ![Lista de casos, do mais urgente ao menos urgente](docs/images/pt/cases.png) | ![Maiores pluralidades e zonas com mais casos, com o mapa de pontos](docs/images/pt/ranking.png) | ![Quais dedos batem nos casos, por tipo de falha](docs/images/pt/fingers.png) |

### Qualidade da biometria

| Visão geral                                                                            | Comparativo, tema escuro                                                                              | Coletas                                                                                                                 |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| ![Totais, histograma das pontuações e vereditos da coleta](docs/images/pt/quality.png) | ![A qualidade por área, da pior para a melhor, no tema escuro](docs/images/pt/quality-comparison.png) | ![As coletas com a face e as dez digitais, as imagens pelo filtro da pontuação](docs/images/pt/quality-collections.png) |

### Celular

| Mapa                                                                       | Análise                                                                             | Qualidade, tema escuro                                                                   |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ![O mapa no celular, com as abas do painel](docs/images/pt/mobile-map.png) | ![A Análise aberta por cima do mapa no celular](docs/images/pt/mobile-analysis.png) | ![A visão geral da Qualidade no celular, tema escuro](docs/images/pt/mobile-quality.png) |

## Sobre

Em React com OpenLayers. O passo a passo para implementar as telas de referência do sistema original está no
[TODO](TODO.md). Stack do boilerplate do dev-docs para app interativo: Vite + React 19, TypeScript 7, Tailwind CSS 4
com os componentes da [PuniUI](src/puniui/PUNIUI.md), Phosphor Icons, Vitest, Playwright com axe, oxlint, oxfmt, Knip,
Husky, lint-staged e commitlint.

## Contexto: a conciliação biométrica

O app relê, com dados fictícios, um sistema de BI com mapas usado pela Justiça Eleitoral na **conciliação biométrica**
(o "batimento") do recadastramento de 2014, apresentado pela CDS no Oracle Spatial Summit (BIWA 2016). O resumo da
apresentação, tela a tela, está em [`docs/referencia-oracle-biwa2016.md`](docs/referencia-oracle-biwa2016.md).

### O problema

Cada eleitor recadastrado deixa as digitais e a foto do rosto. A conciliação compara as digitais de todos contra todos
para garantir que **cada eleitor tenha uma única inscrição** e para achar **indícios de fraude**. Em 2014 foram 24 milhões
de eleitores processados (de 141,8 milhões), 238,8 milhões de imagens de digitais e cerca de 288 trilhões de comparações
em 60 dias, uns 400 mil eleitores por dia.

O processamento biométrico sozinho diz _que_ há inscrições repetidas, mas não _onde_ elas estão nem o que fazer com
elas. O ganho do sistema original, segundo os próprios envolvidos, foi pôr os casos no mapa e em painéis: ver as
duplicações pelo país, no detalhe, e decidir a partir disso.

### Os objetivos

- **Unicidade do eleitor:** uma pessoa, uma inscrição.
- **Indícios de fraude:** achar e localizar as inscrições da mesma pessoa.
- **Acompanhar o recadastramento:** a qualidade da coleta e quem precisa ser chamado de novo.

### O fluxo

1. **Chamada e recadastro:** o eleitor vai ao cartório e deixa as digitais e a foto.
2. **Checagem da qualidade biométrica:**
   - digital: detecção, minúcias, basilar, tamanho…;
   - face: obstrução, matriz, alinhamento, qualidade…;
   - abaixo dos parâmetros, a inscrição precisa de **recadastramento** (o eleitor é chamado de novo).
3. **Conciliação:** as digitais de cada inscrição contra as de todas as outras.
4. **Validação das inscrições repetidas:** o que a conciliação junta vira um **evento**, que alguém precisa analisar.

### Os termos

| Termo           | O que é                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------- |
| Duplicidade     | Um evento com 2 inscrições da mesma biometria (o eleitor tem 1 outro cadastro).              |
| Pluralidade     | Um evento com 3 ou mais inscrições da mesma biometria (2 ou mais outros cadastros).          |
| Evento (caso)   | Uma duplicidade ou uma pluralidade: o grupo de inscrições da mesma pessoa.                   |
| Recadastramento | O eleitor chamado de novo porque a face, a digital ou as duas ficaram abaixo dos parâmetros. |

### Como o app atende cada parte

O app tem os dois módulos do original, separados no topo: **Batimento biométrico** (os casos de inscrições da mesma
pessoa) e **Qualidade da biometria** (a coleta de cada inscrição).

| Módulo    | Página          | Para quê                                                                                                                                                                                                                     |
| --------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Batimento | **Resumo**      | Os números de todos os casos: por tipo de falha, por prioridade, o andamento da triagem e a situação cadastral das inscrições.                                                                                               |
| Batimento | **Mapa**        | **Onde** estão o recadastramento e os casos: drill down Brasil › região › UF, o popup de cada município, camadas, filtros e a Análise de cada zona.                                                                          |
| Batimento | **Casos**       | A triagem: a lista do mais urgente ao menos urgente, a comparação lado a lado de cada caso, a decisão e a nota, e o CSV.                                                                                                     |
| Batimento | **Ranking**     | As maiores pluralidades, os casos mais espalhados por UFs e zonas, e as zonas com mais casos (o "Top Pluralidades" do original), com um mapa de pontos das zonas: as 10 primeiras numeradas, e o clique abre a zona no mapa. |
| Batimento | **Dedos**       | Quais dedos batem nos casos e quantos por inscrição, por tipo de falha (as "Ocorrências por digital" e o "Total de digitais" do original).                                                                                   |
| Qualidade | **Visão geral** | Os totais, o histograma das pontuações de face e digitais, os vereditos e as classes NFIQ.                                                                                                                                   |
| Qualidade | **Comparativo** | A qualidade por região, UF ou zona, da pior para a melhor, e a comparação lado a lado de áreas escolhidas (as "Análises Comparativas").                                                                                      |
| Qualidade | **Exceções**    | As zonas que passam de um limite de recadastramento, por onde agir primeiro, com o CSV (a "Gestão por Exceção").                                                                                                             |
| Qualidade | **Evolução**    | A qualidade pelos anos de coleta (a "Biografia da Qualidade").                                                                                                                                                               |
| Qualidade | **Coletas**     | As coletas com a face e as dez digitais, as imagens (simuladas) desfocadas, desbotadas e apagadas conforme a pontuação.                                                                                                      |
| Qualidade | **Inscrição**   | A busca por nome ou título e a ficha da inscrição: dados, coleta completa, comparação com a zona e a UF, e o caso (o "Detalhamento por Inscrição").                                                                          |

Os filtros de região e UF da Qualidade valem para todas as seções dela. O endereço antigo `/digitais` leva a
`/qualidade`.

### Regras deste projeto

O documento não diz como classificar um evento nem em que ordem analisá-los. Estas regras são do app
(`src/domain/cases.ts`), uma leitura das falhas que o sistema simula, e podem mudar:

- **Tipo de falha**, comparando cada inscrição com a primeira do evento; o caso fica com a mais grave:
  - mesmo nome e mesmo título: **duplicação do sistema** (uma cópia feita pelo próprio cadastro);
  - mesmo nome, outro título: **recadastro** (a pessoa se inscreveu de novo);
  - outro nome com a mesma biometria: **indício de fraude**.
- **Falso duplicado:** a biometria pode juntar pessoas diferentes. Na página do caso, o analista marca a inscrição, que
  sai do cálculo; um caso sem nenhuma inscrição restante vira "falso duplicado".
- **Prioridade:** pesa o tipo de falha (o que mais conta), o espalhamento por zonas, mais de uma inscrição regular e o
  tamanho do evento. Alta a partir de um indício de fraude, média para recadastro ou cópia espalhada, baixa no resto.
- **Triagem:** cada caso fica pendente até o analista registrar fraude confirmada, falha do sistema ou descartado, com
  uma nota. Por ora fica no navegador (localStorage), sem servidor.

### O que os dados não têm

A origem traz os eventos (o grupo, a posição, o nome, o título, a situação e a zona de cada inscrição), mas nenhuma
pontuação de biometria, nenhum NFIQ e nenhuma imagem. O app simula duas medidas diferentes, que não se confundem
(`src/domain/biometrics.ts`, sorteadas em `src/mocks/biometrics.ts`):

- **Qualidade da coleta**, de cada inscrição (a primeira também): a face e as dez digitais de 0 a 100, com o NFIQ (1
  melhor, 5 pior). Pelos limites do original (face a partir de 90, digital a partir de 80, pelo menos 6 digitais boas),
  a coleta fica dentro dos parâmetros ou pede o recadastramento da face, das digitais ou dos dois. Nas Coletas, as imagens de exemplo (a foto ilustrada e uma
  digital desenhada) passam por um filtro CSS de desfoque, saturação e opacidade pela pontuação (`src/quality/qualityFilter.ts`).
- **Semelhança com a referência**, da segunda inscrição em diante: quanto a face e cada dedo se parecem com os da
  primeira do caso; um dedo a partir de 60 "bateu". Coerente com o tipo de falha: a cópia do sistema fica perto de 100,
  o recadastro alto, e o indício de fraude tem as digitais batendo e o rosto, não.

A qualidade tem um módulo próprio, Qualidade. A semelhança fica na Análise do mapa (aba Semelhança) e numa seção do
Resumo; a página do caso tem linhas das duas. As médias de face e digitais por zona vêm de 99 eleitores de
exemplo que cobrem 58 das 3.033 zonas; as outras são sorteadas, como a biometria de cada inscrição na Análise e as
fotos (ilustradas). A **data da coleta** também é inventada (2008 a 2024, `collectionDate`): as coletas piores tendem
aos primeiros anos, o que dá à Evolução uma tendência de melhora. A semelhança por dedo da página Dedos é a mesma da
Análise.

## Como rodar

```sh
nvm use          # Node 24 (.nvmrc)
pnpm install
pnpm dev
```

## Scripts

| Script                             | O que faz                                                                                      |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| `pnpm dev` / `build` / `preview`   | Servidor de desenvolvimento, build (com checagem de tipos) e prévia.                           |
| `pnpm lint` / `typecheck` / `knip` | oxlint com tipos, `tsc -b` e código ou dependências sem uso.                                   |
| `pnpm format` / `format:check`     | oxfmt.                                                                                         |
| `pnpm test` / `test:watch`         | Vitest (unidade e componentes, jsdom).                                                         |
| `pnpm e2e`                         | Playwright com axe, claro e escuro, celular e desktop. `CI=1` como CI.                         |
| `pnpm analyze`                     | Build com o relatório de tamanho do bundle (`bundle-stats.html`).                              |
| `pnpm sync:puniui ../puniui`       | Atualiza as cópias dos componentes da PuniUI em `src/puniui`.                                  |
| `pnpm sync:geo`                    | Baixa do IBGE as malhas de regiões, UFs e municípios.                                          |
| `pnpm screenshots [nomes]`         | Refaz os prints do README com o app rodando (`pnpm dev`): `docs/images/pt` e `docs/images/en`. |

### CI e deploy

O CI (`.github/workflows/ci.yml`) roda em cada PR e na main: formatação, lint, tipos, Knip, testes, build e e2e.
Na main, se tudo passa, o build vai para o GitHub Pages, em `https://carloshrabelo.dev/biometria-eleitoral/`.
O Pages serve o app num subcaminho: o job de deploy passa `BASE_PATH=/<repo>/` (o `base` do Vite e o `basename` das
rotas) e copia o `index.html` para `404.html`, para que um link direto (`/casos/…`) abra o app.

## Estrutura

```
docs/                referência do sistema original (apresentação CDS/Oracle, BIWA 2016) e os prints (images/)
e2e/                 testes de ponta a ponta e acessibilidade (todos importam `fixtures.ts`, que falha com tradução faltando)
scripts/             sync-puniui.ts (cópia da PuniUI), sync-geo.ts e generate-seats.ts (malhas do IBGE), screenshots.ts
src/
  router.tsx         as páginas: /resumo, /mapa, /casos, /casos/:id, /ranking, /dedos e /qualidade/…
  pages/             a página do mapa (barra do drill down, mapa e painel lateral em abas)
  summary/ cases/ ranking/ fingers/  as páginas Resumo, Casos (lista e caso), Ranking e Dedos
  quality/           o módulo Qualidade: layout (abas e filtros) e as seções
  api/               o backend simulado (requisições com latência) e os hooks
  domain/            tipos e regras do domínio: filtros, recadastramento, casos (falha, prioridade), CSV
  layout/            Header, DrillDownBar, SidePanel (abas que recolhem como drawer), panels.ts
  lib/               formatação de números em pt-BR
  data/              tipos dos arquivos de public/data (chaves em inglês) e o carregamento por nível do drill down
  mocks/             dados mock dos painéis que os dados não têm (fotos, assinaturas, biometria das ocorrências)
  panels/            o conteúdo de cada aba
  map/               OpenLayers: MapView, popup da área, drill down (Brasil › região › UF), malhas em geo/
  store/             estado (Zustand), cada página na sua chave do localStorage: o mapa, a triagem, os filtros dos casos
  puniui/            componentes da PuniUI copiados sem alterações (não editar)
  theme/             tema do app (cores e fontes sobre a PuniUI) e claro/escuro
```

## Tema

A PuniUI é a base de componentes e dá os nomes dos tokens (shadcn/ui), mas o tema é outro: as cores e as fontes ficam
em [`src/theme/theme.css`](src/theme/theme.css), importado depois do tema da PuniUI. Azul institucional (`#2D3776`) no
lugar do roxo e, para as análises, vermelho (`#CC3333`, abaixo dos parâmetros) e verde (`#445843`, acima), as cores
das telas. Fontes: Manrope e Space Grotesk. Tema escuro pela classe `dark` no `<html>`.

## Idiomas

A interface existe em português e inglês ([i18next](https://www.i18next.com/) com react-i18next). O idioma inicial é o
do navegador (português para `pt-*`, inglês para qualquer outro); o botão PT/EN no topo troca e guarda a escolha no
localStorage (`biometria-eleitoral:language`). O `<html lang>`, o título da página e os números (`formatNumber`, em
`src/lib/format.ts`) seguem o idioma.

Os textos ficam em `src/i18n/locales/<idioma>/<namespace>.ts`, um namespace por área: `common` (topo, layout, rótulos
compartilhados), `map` (mapa, painéis e camadas), `analysis` (painel Análise), `cases` (Casos), `reports` (Resumo,
Ranking e o layout, a visão geral, o comparativo e as coletas da Qualidade), `fingers` (Dedos), `exceptions`,
`trends` (Evolução e o comparativo lado a lado) e `registration` (Inscrição). As chaves são tipadas: `t('map:…')` só compila se a chave existe em português, e o arquivo em
inglês precisa ter as mesmas chaves (`satisfies Messages<typeof pt>`). Os nomes de Brasil e das regiões são traduzidos
(`placeName`, em `src/i18n/places.ts`); UFs, municípios e pessoas mantêm os nomes. Os testes de unidade e o e2e rodam em
português; o e2e tem também um bloco em inglês (`locale: 'en-US'`).

## Detalhes

### Dados: zonas e relatórios por nível

Os dados ficam em `public/data`, com as chaves em inglês (tipos em `src/data/schema.ts`), e simulam uma camada
semântica de BI (OBIEE): o dado bruto fica no nível da zona eleitoral, e cada nível do drill down tem um relatório
consolidado, que o app busca ao abrir o nível (`useLevelReport`).

| Arquivo                    | Conteúdo                                                                                       |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| `zones.json`               | As 3.033 zonas: município, número, ponto, médias das pontuações, recadastramento e ocorrências |
| `levels/country.json`      | O Brasil: o total e uma linha por região                                                       |
| `levels/regions/<id>.json` | A região (id do IBGE, 1 a 5): o total e uma linha por UF                                       |
| `levels/states/<id>.json`  | A UF (código do IBGE): o total e uma linha por zona eleitoral                                  |

Cada linha de relatório tem `reenrollment` (`faceOnly`, `fingerprintOnly`, `both`, `none`: os quatro grupos do
recadastramento) e `duplicates` (`occurrences`, `duplicates`, `pluralities`, `registrations`).

Os arquivos já vêm prontos e são fictícios: os nomes, os títulos eleitorais e as chaves dos eleitores foram inventados
(os títulos com os dígitos verificadores certos). Cada nível soma o de baixo: a UF soma as zonas dela, a região as UFs,
o Brasil as regiões, e os números de um nível sempre fecham com os de baixo (`src/data/consolidation.ts`, a mesma soma
que o app refaz com os filtros). Os grupos de ocorrência são da zona do primeiro registro deles; com 2 inscrições é uma
duplicidade, com 3 ou mais, uma pluralidade. As ocorrências não têm pontuação nem foto (a biometria é sorteada e a
foto, ilustrada), e as zonas sem eleitores de exemplo têm as médias dos filtros sorteadas.

### Recadastramento

Os números de recadastramento formam o `nsdp` (`src/domain/reenrollment.ts`). Cada área tem quatro grupos de eleitores que
não se sobrepõem (`faceOnly`, `fingerprintOnly`, `both`, `none`), e deles saem quatro indicadores, cada um com um item
por área `{ key, reenroll, keep, total, percent }` (`percent` em pontos percentuais, 2,26 = 2,26%):

| Indicador            | Camada                       | Recadastrar                                                                          |
| -------------------- | ---------------------------- | ------------------------------------------------------------------------------------ |
| `faceOrFingerprint`  | — (sem camada)               | `faceOnly + fingerprintOnly + both` (qualquer problema; é o "abaixo dos parâmetros") |
| `faceAndFingerprint` | Recadastro (Face e Digital)  | `both`                                                                               |
| `face`               | Recadastro (Somente Face)    | `faceOnly + both`                                                                    |
| `fingerprint`        | Recadastro (Somente Digital) | `fingerprintOnly + both`                                                             |

- Nos níveis de cima, cada camada é um coroplético do `percent`: quebras naturais de Jenks, com 5 classes (com até 5 áreas,
  uma a menos que elas), em tons a partir de `#b71c1c`. A legenda mostra as faixas ("2,26% – 2,80%"), como o geostats.
- No estado, cada zona eleitoral é uma pizza Recadastrar (`#CC3333`) × Não Recadastrar (`#445843`).
- Os números vêm do relatório do nível: as classes, das linhas das áreas de baixo; as pizzas, das linhas das zonas.
- A camada Ocorrências (grupos de inscrições da mesma pessoa) vem primeiro e ligada, e tem quatro exibições: Pontos
  (cada zona eleitoral com ocorrências é uma pizza de duplicidades × pluralidades, com o tamanho pelas ocorrências, em
  qualquer nível), Agrupamento (cluster verde com as ocorrências das zonas; o clique aproxima), Mapa de calor (cada
  pluralidade vale 3 duplicidades) e Áreas (coroplético das ocorrências, Jenks com 3 classes, `#D90000`, `#D96D00`,
  `#89B000`; no estado, os municípios, cada um com a soma das suas zonas). Pizzas e áreas têm tooltip com os números.
- Os totalizadores e o popup são do nível atual e saem dos mesmos grupos.

O mapa (OpenLayers, fundo OpenStreetMap) mostra o Brasil por região, com as malhas do IBGE. Clicar numa área abre o
popup da tela 01 (total de eleitores, abaixo dos parâmetros, face e digital, digital e face, do relatório do
nível), que faz o drill up e o drill down: região › UFs da região › municípios da UF. Depois do drill
down só ficam as áreas do nível; cada nível enquadra a área. No estado, com Ocorrências em Áreas, clicar num município abre o mesmo popup com a soma das suas zonas, mais as ocorrências (duplicidades, pluralidades, inscrições) e a lista das zonas eleitorais do município que passam nos filtros, cada uma com Analisar, que a abre na aba Análise. As camadas da Legenda (Ocorrências e as três de Recadastro) são cópias dos shapes do nível atual, sobrepostas e pintadas pelas classes, com a visibilidade e a opacidade da legenda; a mesma configuração vale nos níveis de baixo. Os cartórios só
aparecem no estado (na legenda e no mapa). Face ou Digital não tem camada: é a soma das outras (a composição Face e
Digital e cada uma sozinha), e continua como o "abaixo dos parâmetros" do popup, dos Totalizadores e das Exceções. Em
Ocorrências, o olho à direita de Duplicidades e de Pluralidades mostra ou esconde cada uma (pelo menos uma fica; em Áreas e
no mapa de calor, os dois itens vêm primeiro, sem a cor das pizzas, e as classes ou a escala abaixo de uma linha). A camada Top 10 Pluralidades (desligada no início) numera as 10
zonas do nível com mais pluralidades, com o ponto maior para a 1ª e menor para a 10ª, em pontos ou agrupadas (o grupo mostra as posições). Começam ligadas Ocorrências e
Recadastro (Face e Digital). No estado, o shape da UF fica com o
preenchimento original e as camadas de recadastro copiam as zonas eleitorais: cada zona vira uma pizza
(Recadastrar × Não Recadastrar, com o tamanho pela quantidade a recadastrar). O recadastramento e as ocorrências vêm dos relatórios
por nível (ver acima). Os cartórios (as zonas de `zones.json`) ficam no topo, desligados no começo. Os nomes dos municípios e a lista de municípios de cada UF vêm de `public/geo/seats.json`, gerado das malhas
por `scripts/generate-seats.ts`. Pizzas e pontos seguem os filtros do painel Filtros, que começam sem restringir nada (todos os cartórios aparecem). Com filtro aplicado, a aba ganha um badge com quantos são, e o relatório do nível é refeito no navegador só com as zonas que passam (`useLevelReport`, com a consolidação de `src/data/consolidation.ts`): legenda, camadas, popup e Dashboard mostram os números filtrados. No Brasil e na região as pizzas das zonas são só
para ver: o clique passa para a área (popup e drill down). No estado, clicar num cartório ou na pizza de uma zona abre
a aba Análise com ela, em vez do popup. O nível do drill down e o breadcrumb, como o fundo, as camadas, os filtros e a aba,
ficam no localStorage (`biometria-eleitoral:map`, store em `src/store/useApp.ts`), não na URL: a página do mapa é
sempre `/mapa`. O botão de enquadrar mostra a área do nível atual; o de zoom por área (lupa com +) deixa arrastar um retângulo até o qual o mapa aproxima (desliga sozinho depois, ou no Esc). As malhas dos municípios ficam em
`public/geo/municipalities`,
uma por UF, baixada quando a UF abre (as Áreas de Ocorrências no estado). A barra abaixo do topo tem o breadcrumb ("Brasil › Centro-Oeste › Goiás", cada item
clicável). O painel "Mapa de fundo" troca o fundo do mapa por
miniaturas (o tile do centro do Brasil de cada servidor): Ruas e Humanitário (OpenStreetMap), Relevo (OpenTopoMap),
Topográfico, Satélite, Claro e Escuro (Esri). São servidores públicos sem chave, para desenvolvimento.

O painel lateral tem quatro abas (Mapa de fundo, Legenda, Análise e Dashboard) e, entre a Legenda e a Análise, o botão
Filtros: como os filtros mudam o que os outros painéis mostram, abrem num segundo nível de drawer ao lado do painel
aberto (no celular, por cima dele), que fecha pelo X ou pelo Esc. As abas têm cada uma com conteúdo a partir dos dados mock de `src/mocks/panelData.ts`. A Análise mostra os grupos
de ocorrência da zona escolhida (duplicidades e pluralidades, com o identificador do grupo): as inscrições da mesma pessoa,
com fotos ilustradas (DiceBear "lorelei", CC0) em que só o cabelo ou os óculos mudam (com o mesmo nome da primeira,
nem isso: é a mesma pessoa inscrita de novo; uma inscrição de outro sexo
que a primeira é outra imagem, com cabelo compatível: curto em M, longo em F), e abas Semelhança e Assinatura
(uma só para todas as inscrições: trocar numa troca em todas; a semelhança com a primeira é sorteada e a assinatura,
ilustrativa, a partir do nome). Antes do nome, uma tag com o número da zona no caso, na ordem em que aparece (uma zona repetida
repete o número). Com a Análise aberta, o mapa mostra a camada das zonas da pessoa em destaque, atrás dos cartórios:
um pino por zona com esse número, e a primeira pulsando. Os dados vêm de requisições simuladas (`src/api`: latência de
250 a 650 ms, `VITE_API_LATENCY` muda) que aplicam os filtros "no servidor"; cada mudança de filtro busca de novo, com
o carregamento na tela (o skeleton na Análise). "Limpar todos" nos filtros já aplica. Os botões das abas ficam
colados na borda do painel, sem barra atrás; tocar na aba aberta recolhe o painel como drawer e deixa só os botões
(no celular ele começa recolhido e abre por cima do mapa).

## Identificar os elementos

Os componentes do app (não os da PuniUI) marcam o DOM para achar cada parte no DevTools e em testes:

- `data-component`: a raiz do componente, com o nome dele (`AnalysisPanel`, `RegistrationCard`, `AreaPopup`…); todo
  componente tem um, e um teste de unidade falha se faltar;
- `data-part`: uma parte dentro dele (`sticky-header`, `pager`, `registrations`, `similarity`, `tab`, `tabpanel`,
  `content`…);
- `data-id` e outros `data-*` de estado: a entidade e o estado (`data-id` da inscrição, do caso ou da área,
  `data-level`, `data-open`, `data-active`, `data-position`, `data-pinned`…).

Ex.: `document.querySelector('[data-component="RegistrationCard"][data-position="0"]')`.

## Cuidados

- Código, comentários, testes e mensagens de commit em inglês; o texto da interface fica nos arquivos de idioma
  (`src/i18n/locales`), em português e inglês, nunca direto no componente.
- Os tiles de `tile.openstreetmap.org` e OpenTopoMap servem para desenvolvimento; em produção, um provedor próprio
  ou contratado (política de uso dos servidores públicos).
- Os dados das telas incluem dados pessoais e biométricos de eleitores: nada de dados reais em mocks, testes,
  screenshots ou logs. Os eleitores de `public/data/` são fictícios (nome, título e chave inventados).
