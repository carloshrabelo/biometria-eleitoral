# TODO · Implementação das telas

Passo a passo para implementar as telas de referência do sistema original (descritas abaixo), separado por módulo e funcionalidade. Cada
funcionalidade diz em que tela aparece, o que precisa ter e como fazer: o componente da PuniUI (acrescentar a
`ENTRIES` em `scripts/sync-puniui.ts` e rodar `pnpm sync:puniui ../puniui`) e a parte do OpenLayers.

Regra para todas as funcionalidades: mobile first (painéis viram bottom sheet abaixo de `md`), claro e escuro,
teclado, e um teste (Vitest para a lógica e componentes, Playwright com axe para o fluxo).

## Telas de referência

| Tela                                    | O que mostra                                                                                                             |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 01-brasil-regioes-drill-down            | Coroplético do Brasil por região; mouse over, popup no clique com drill down/up; legenda Face ou Digital; totalizadores. |
| 02-brasil-regioes-venn-face-digital     | Mesma vista com o popup fixo à esquerda e o diagrama de Venn Face & Digital.                                             |
| 03-goias-zonas-filtros-pontuacao        | Goiás por zona: marcadores de pizza, rótulo "TRE-MT ZONA 1", painel de filtros por pontuação.                            |
| 04-goias-zonas-detalhamento-eleitor     | Painel Análise: TRE + Zona, eleitor paginado (3/12), pontuação de cada dedo e da face.                                   |
| 05-brasil-ufs-duplicidades-pluralidades | Brasil por UF: duplicidades e pluralidades, legenda com várias camadas, filtro "2 a 7 dedos".                            |
| 06-goias-clusters-popup-eleitor         | Clusters numerados por classe; popup de eleitor paginado com "Analisar".                                                 |
| 07-goias-duplicidades-painel-grupo      | Painel Duplicidades: os eleitores do grupo, com um pino colorido para cada um no mapa.                                   |
| 08-goias-pluralidades-top-10            | Análise de Pluralidades · Top 10: lista paginada e marcadores numerados.                                                 |

Os quadrados de cor e o "Marcador" sobre o mapa (`#CC3333`, `#445843`, `#2D3776`, `#445595`) são anotações do
design, não funcionalidades: já viraram tokens em `src/theme/theme.css`. Idem os rótulos "mouse over" e "onClick".

## 0. Fundação

O boilerplate já tem: Vite + React, o mapa do OpenLayers com o popup da área e o drill down Brasil › região › UF ›
municípios (malhas do IBGE em `src/map/geo` e `public/geo/municipalities`, `pnpm sync:geo`), a barra com voltar e breadcrumb, o painel lateral em abas que recolhe como drawer,
claro/escuro, CI, testes e axe.

- [ ] **Decisões em aberto** (registrar no dev-docs):
  - [ ] Fonte dos dados: API própria, Oracle BI (as telas 05 a 08 estão dentro dele) ou outro backend. Definir o
        contrato (OpenAPI) de agregados por nível, eleitores, filtros e camadas.
  - [ ] Geometrias: regiões, UFs e municípios (malhas do IBGE, já no app) e zonas eleitorais. Formato (GeoJSON
        simplificado por nível, TopoJSON ou vector tiles) e onde ficam.
  - [ ] **Zonas eleitorais (cartórios)**: não há malha oficial nacional (nem da Justiça Eleitoral, nem do IBGE). A Justiça Eleitoral publica
        os locais de votação com latitude, longitude e número da zona, Brasil inteiro, CC-BY ("Eleitorado por local
        de votação", no portal de dados abertos). Caminho: dissolver os municípios por zona onde a zona cobre municípios
        inteiros, e Voronoi dos locais de votação, recortado pelo município, nos ~190 municípios com mais de uma zona.
        É uma aproximação, a refazer a cada eleição. Endereços dos cartórios: consulta pública (sem download).
  - [ ] Autenticação, perfis de acesso e o que cada perfil vê (dados pessoais e biométricos, LGPD).
  - [ ] Provedor dos mapas de fundo em produção e hospedagem.
- [ ] Rotas com React Router: um caminho por módulo (`/mapas`, `/resumo`…) e o estado do mapa na URL (nível do drill
      down, camadas ligadas, filtros, item selecionado), para "Compartilhar" e para o botão voltar.
- [x] Estado da tela com Zustand (`src/store/useApp.ts`): nível, popup, aba aberta, fundo, camadas, filtros e cartório;
      o drill down entra no histórico do navegador e o estado fica no localStorage.
- [ ] Dados remotos com TanStack Query (cache por nível e filtro, loading e erro).
- [x] Mocks com dados fictícios em `src/mocks/panelData.ts`, tipados por `src/domain/types.ts`, e o botão `{ }` que mostra a
      estrutura. Nunca dados reais.
- [ ] Trocar o import direto dos mocks por uma camada de dados (TanStack Query) com `VITE_USE_MOCK` para dev e e2e.
- [x] Tipos do domínio em `src/domain/types.ts` (camadas, totalizadores, filtros, seleção, eleitor e biometria, ocorrências por UF).
- [ ] Completar com `Nivel` (brasil, regiao, uf, municipio, zona) e os grupos de `Duplicidade` e `Pluralidade`.
- [x] Formatação de números em pt-BR (`src/lib/format.ts`), com teste.
- [ ] Hosting e deploy no CI depois da decisão de hospedagem.

## 1. Shell (comum a todos os módulos)

### 1.1 Cabeçalho e menu de módulos — todas as telas

- [ ] Logo e nome do sistema; menu com Home, Resumo, Análises, Mapas, Histogramas, Pesquisa, Fotos e Batimento
      ligado às rotas (já existe como âncoras em `src/layout/navigation.ts`).
- [ ] No celular, o menu vai para um `Drawer` ou `BottomNavigation` com os principais (PuniUI).

### 1.2 Barra de navegação do mapa — todas as telas

- [x] Voltar (sobe um nível do drill down) e breadcrumb clicável ("Brasil / Centro-Oeste / Goiás"), lidos do estado
      do drill down (ver 2.3). Componente `Breadcrumbs` da PuniUI (`src/layout/DrillDownBar.tsx`).
- [ ] Sufixo do que o mapa mostra no nível ("Goiás - Zonas eleitorais") quando houver municípios ou zonas.
- [ ] À direita: **Pesquisa** (abre a busca, 2.2), **Compartilhar** (copia a URL com o estado; `useClipboard` e
      `Snackbar`) e **Configurações** (engrenagem; `Menu` com o que for definido).

### 1.3 Filtros da análise (topo) — telas 05, 06, 07

- [ ] Selects encadeados: Justiça (Estadual…), Zona (habilita depois da justiça), Título eleitoral, Nome do eleitor,
      e **Aplicar**. `Select` da PuniUI; título com máscara (`lib/mask.ts`), nome com `Autocomplete`.
- [ ] Com um eleitor ou zona aplicado, um chip no topo mostra o contexto ("TRE-GO Zona 2 · Juiz Fulano de Souza")
      com ✕ para limpar.
- [ ] Os filtros vão para a URL e para as queries de todas as camadas.

### 1.4 Barra de status — todas as telas

- [x] Lat/Long do ponteiro.
- [ ] Seletor do formato (graus decimais, GMS, metros), como o ▾ das telas.

## 2. Módulo Mapas

### 2.1 Mapa base e controles — todas as telas

- [x] Zoom + e −, enquadrar o nível atual, escala, atribuição.
- [x] Painel **Mapa de fundo** com a troca da camada base.
- [ ] Zoom por área (lupa com +): interação `DragZoom` do OpenLayers ligada por um botão alternável (`aria-pressed`).
- [x] Miniaturas no painel Mapa de fundo e sete opções (Ruas, Humanitário, Relevo, Topográfico, Satélite, Claro, Escuro).
- [ ] Trocar os servidores públicos por um provedor contratado antes de produção.
- [ ] Botão de lista abaixo dos controles (telas 06 e 08): atalho para a Legenda no celular.

### 2.2 Busca por endereço e coordenadas — todas as telas

- [ ] Campo "Endereço e coordenadas" no canto superior esquerdo: coordenadas digitadas centralizam o mapa direto;
      endereço usa um geocodificador (definir qual). `TextField` com ícone e lista de resultados (`Autocomplete`).
- [ ] Marca o ponto encontrado com um `Overlay` e some ao limpar.

### 2.3 Drill down geográfico (coroplético) — telas 01, 02, 05

- [x] Camada vetorial (`VectorLayer` + `VectorSource` com `GeoJSON`) das áreas do nível atual: Brasil por região,
      região por UF e UF por município (`src/map/MapView.tsx`). As áreas de fora do nível somem.
- [x] Cartórios eleitorais como pontos junto dos municípios, na UF (mock: sede sorteada, várias zonas nas cidades
      grandes; popup próprio).
- [ ] Cartórios reais: endereço geocodificado ou o local de votação principal da zona (ver a decisão das zonas acima).
- [x] Ligar e desligar a camada "Cartórios eleitorais" pela Legenda; só na UF, no topo, filtrada pelo painel Filtros.
- [ ] Popup como bottom sheet no celular.
- [ ] Cor por classe com função de estilo (`Style` com `Fill` e `Stroke`), cores da legenda ativa (2.5). Cache de
      estilos por classe para não recriar a cada frame.
- [x] **Mouse over**: destaque da área sob o ponteiro (`pointermove` + `forEachFeatureAtPixel`, borda e
      transparência) e cursor de mão. No celular não há hover: o toque faz o que o clique faz.
- [x] **Clique**: seleciona a área e abre o popup (2.4).
- [x] **Drill down**: carrega o nível de baixo da área escolhida e ajusta a vista (`view.fit` na extensão, com
      animação); **Drill up** sobe um nível. Os dois atualizam o breadcrumb.
- [ ] O drill down atualiza a URL e os dados dos painéis (hoje não muda nenhum dado).
- [x] Teclado: as áreas do nível também ficam fora do canvas, num seletor na barra do drill down, para quem não usa
      o mouse e para leitores de tela.

### 2.4 Popup da área — telas 01, 02, 03, 05

- [x] Card com o nome ("Região: Nordeste"): Total de eleitores, Acima dos parâmetros, Face ou digital, Digital e Face
      (`src/map/AreaPopup.tsx`, números fictícios de `src/mocks/areas.ts`).
- [x] Ações Drill up e Drill down (desabilitadas no primeiro e no último nível).
- [ ] Menu ≡ e informação (i) das telas 02 e 03.
- [ ] Duas posições: ancorado à área clicada (`ol/Overlay`, tela 01) ou fixo no canto esquerdo (tela 02).
      Decidir uma ou deixar fixar. No celular, bottom sheet.
- [x] Esc fecha.
- [ ] Devolver o foco ao mapa ao fechar.

### 2.5 Painel Legenda (camadas) — telas 01, 02, 05, 06

- [ ] Lista de camadas, cada uma em `Accordion`: checkbox para ligar/desligar, título, itens da legenda (cor, rótulo
      e contagem, "1.376.180 eleitores"), menu ≡.
- [x] Ligar/desligar e opacidade por camada, ligados ao mapa: cada camada temática é uma cópia dos shapes do nível,
      pintada pelas classes, e a configuração vale nos níveis de baixo (`src/map/MapView.tsx`, `src/mocks/camadas.ts`).
- [ ] Por camada: "ver extensão" (✕ de setas;
      `view.fit`), alça para reordenar (arrastar e teclado; `layer.setZIndex`) e informação (i).
- [ ] Camadas das telas:
  - [x] **Cartórios eleitorais**: pontos com o número da zona, no topo, em qualquer nível; exibição em pontos,
        agrupamento (cluster) ou mapa de calor.
  - [x] **Face ou Digital** só no nível do estado, como os cartórios (`camadaNoNivel`).
  - [x] No estado, sem o mapa dos municípios: as camadas viram pizzas nas zonas eleitorais, com os filtros; o shape
        da UF com o preenchimento original.
  - [x] **Recadastramento** (`nsdp`): Face ou Digital, Face e Digital, Somente Face e Somente
        Digital, coroplético do percentual por Jenks (5 classes, a partir de `#b71c1c`) e, no estado, pizzas
        Recadastrar × Não Recadastrar com o tamanho pela quantidade a recadastrar.
  - [ ] Opção "somente nas zonas" de Face ou Digital.
  - [ ] **Status das duplicidades**: cancelados e ativos, em pizza por área (2.7).
  - [ ] **Duplicidades**: mais de 80, 20 a 80, menos de 20 (coroplético ou clusters, 2.8).
  - [ ] **Pluralidades** e **Status das pluralidades**.
  - [ ] **Duplicidades e pluralidades**: pizza com diâmetro proporcional à quantidade agregada (com a nota da tela).
- [ ] Registro das camadas num só lugar (`src/map/layers/`): id, título, fonte de dados, estilo, legenda e em que
      níveis aparece; o painel e o mapa leem dele.

### 2.6 Totalizadores — telas 01, 02

- [ ] Bloco recolhível "Totalizadores" no painel: donut com o total no centro e as porcentagens (80% / 20%)
      (`DonutChart` da PuniUI, cores do tema) e os contadores Face ou digital, Digital e Face.
- [ ] Diagrama de Venn Face & Digital sobre o mapa (tela 02): SVG próprio, com "View as table" como os gráficos
      da PuniUI.
- [ ] Ação "Enriquecer análise" (integração externa da tela). Definir se entra e com qual serviço.

### 2.7 Marcadores de pizza por área — telas 03, 04, 05

- [ ] Uma pizza por zona (ou UF) com a proporção de cada classe: estilo com renderizador próprio (`Style` com
      `renderer`) ou `Icon` com canvas gerado e em cache por proporção.
- [ ] Rótulo ao passar ou focar ("TRE-MT ZONA 1"), como `Tooltip` em `Overlay`.
- [ ] Selecionado: anel de destaque (a pizza com halo azul da tela 03).
- [ ] Diâmetro proporcional quando a camada pedir (2.5).

### 2.8 Clusters e marcadores numerados — telas 06, 07, 08

- [ ] Clusters com a contagem (6, 12, 25, 92, 125): `Cluster` source do OpenLayers ou agregados do backend por
      zoom. Cor pela classe da legenda (verde, laranja, vermelho).
- [ ] Clique no cluster: aproxima se houver mais de um ponto; abre o popup do eleitor (2.10) no último nível.
- [ ] Pinos coloridos para os eleitores de um grupo (amarelo, roxo; tela 07) e marcadores numerados para um ranking
      (1, 2, 3; tela 08), ligados ao item do painel: passar ou focar num destaca o outro.

### 2.9 Painel Filtros — tela 03

- [ ] **Pontuação da face** e **Pontuação das digitais**: faixa mínima e máxima (`Slider` com dois valores; 0–90 e
      0–75 nas telas), com checkbox para ativar e ↻ para voltar ao padrão.
- [ ] **Número de digitais**: quantas digitais entram no índice (`Slider` de um valor; 3 na tela).
- [ ] Filtro de dedos "Mostrar: 2 a 7 dedos" (tela 05, canto inferior esquerdo): decidir se fica no painel ou flutuante.
- [x] **Aplicar** e **Limpar todos**; os filtros aplicados valem nos cartórios do mapa e do seletor.
- [ ] Filtros aplicados na URL e nas camadas temáticas (quando houver dados por eleitor).
- [ ] **Detalhar essa análise**: abre o painel Análise (2.10) com os filtros atuais.

### 2.10 Painel Análise · detalhamento do eleitor — telas 04, 06

- [x] Estado e Zona eleitoral (`Select` com busca entre os cartórios da UF); clicar num cartório no mapa abre a aba
      com ele.
- [x] Duplicidades da zona paginadas, um caso por vez ("Duplicidade 3 de 12"), cada um com as 2 a 4 inscrições da
      mesma pessoa (hoje os grupos de `public/data/zones.json`, `src/data/voters.ts`); no drill down de um estado o seletor de estado some.
- [x] Fotos ilustradas (DiceBear "lorelei", CC0, `src/mocks/avatar.ts`): o rosto é o do caso e, nas duplicatas,
      muda só o cabelo ou os óculos.
- [x] Biometria só da segunda inscrição em diante (a comparação com a primeira), sempre aberta; inscrições separadas por
      linha clara, com o nome na linha inteira.
- [x] Abas Biometria e Assinatura em cada inscrição, uma só para toda a Análise (trocar numa troca em todas); a
      biometria em todas, inclusive na primeira; a assinatura, ilustrativa (`SignatureFigure`, os dados não têm).
- [x] Seletores e controle dos casos presos no topo da Análise ao rolar; a primeira pessoa pode ser fixada junto
      (botão com alfinete, `aria-pressed`).
- [x] Dados em `public/data`, chaves em inglês: o dado bruto por zona (`zones.json`, `pnpm data:import`) e um
      relatório consolidado por nível do drill down (`levels/`, `pnpm data:consolidate`), como uma camada de BI (OBIEE).
      Substituem os mocks de cartórios, duplicidades, nomes (Faker), títulos e da camada Duplicidades; o Dashboard mostra
      as áreas de baixo do nível.
- [x] Sexo das inscrições pelo primeiro nome; a foto segue o sexo declarado.
- [ ] Biometria e foto das duplicidades: os dados não têm; hoje sorteada e ilustrada.
- [x] Título de eleitor com a máscara 0000 0000 •••• (os 4 últimos ocultos, `maskVoterId`); os mocks têm o código da UF e os dígitos
      verificadores, com o sequencial começando em zeros (agora os títulos vêm dos dados).
- [ ] Card do eleitor: foto (`Avatar` com silhueta quando não há), UF, Município, Zona, Status, Nº do título
      (`Descriptions`).
- [ ] Biometria: as duas mãos com a pontuação de cada dedo (62, 91, 82, 33) colorida por faixa e a pontuação da
      face (88). SVG próprio com os valores também em texto (tabela visível ou `VisuallyHidden`).
- [ ] O mesmo card no popup do mapa (tela 06) com **Analisar**, que abre o painel.
- [ ] Mascarar dados pessoais conforme o perfil (ver Fundação).

### 2.11 Painel Duplicidades — tela 07

- [ ] Lista dos eleitores do grupo duplicado (paginada, "3 / 12"), cada um com o pino da sua cor e os dados de 2.10.
- [ ] Mostra os pinos no mapa e ajusta a vista para todos; ✕ fecha a análise e volta às camadas.

### 2.12 Análise de Pluralidades · Top 10 — tela 08

- [ ] Filtros Justiça e Zona no próprio painel.
- [ ] Ranking paginado (1 a 10) com o card de cada eleitor e o marcador numerado no mapa (2.8).

### 2.13 Dashboard — telas 05, 06

- [ ] Botão **Dashboard** na coluna de ferramentas: definir o conteúdo (gráficos do nível atual com os componentes de
      gráfico da PuniUI) ou se leva ao módulo Análises.

### 2.14 Coluna de ferramentas e painéis

- [x] Abas Mapa de fundo, Legenda, Filtros, Seleção, Análise e Dashboard, com estado vazio em cada uma.
- [x] Abas como botões flutuando sobre o mapa; tocar na aba aberta recolhe o painel como drawer, deixando só os botões; no celular começa recolhido e abre por cima do mapa.
- [ ] O botão **+** (tela 05) para adicionar camadas.
- [ ] Guardar a aba e o estado aberto/recolhido na URL.

## 3. Outros módulos — apresentação da CDS/Oracle (BIWA 2016)

Os módulos do menu aparecem na apresentação original; o resumo, tela a tela, e o modelo de dados dos mocks estão em
[docs/referencia-oracle-biwa2016.md](docs/referencia-oracle-biwa2016.md). Para cada módulo: rota própria (0), filtros
no topo, dados mock e e2e com axe.

- [ ] **Home**: entrada com os números gerais (eleitores, processados, eventos) e atalhos para os módulos.
- [ ] **Resumo**: totais por região e UF (inscrições, abaixo dos parâmetros, duplicidades, pluralidades).
- [ ] **Análises** (slides 32 e 33):
  - [ ] Filtros: Filtro de Dados (Face ou Digital), Pontuação da Face, Tipo de Classificação da Digital (Pontuação
        ou NFIQ), Valor da Digital, nº de digitais com esse valor, Meta (%) Qualidade Baixa; Aplicar e Redefinir.
  - [ ] "Relação de cadastros com qualidade abaixo da pontuação ideal": tabela por UF (inscrições, abaixo, médias
        da face, das digitais e NFIQ, % baixa qualidade; valores ruins em vermelho) e barras horizontais da % com a
        linha da meta (acima dela, vermelho). Clicar na UF detalha as zonas.
  - [ ] Barras empilhadas acima × abaixo por UF; Diagrama de Pareto por região (barras + % acumulada); série
        temporal por ano (barras + % em pontos).
- [ ] **Digitais** (slides 30 e 31): galeria de digitais filtrada por tamanho, dedo, tipo de classificação e
      pontuação/NFIQ. Imagens geradas por código (SVG), nunca reais.
- [ ] **Fotos**: galeria de rostos com filtros equivalentes, com silhuetas/avatares gerados.
- [ ] **Histogramas** (slide 34): distribuição da pontuação em faixas de 5 (área), qualidade geral do template por
      faixa (barras 100% empilhadas pela classificação 0–9) e NFIQ 1–5 com os códigos de erro -1, -2, -3.
- [ ] **Pesquisa**: busca de eleitor por nome/título (mascarados) e abertura do detalhamento (2.10).
- [ ] **Batimento**: acompanhamento do processamento (eleitores processados por dia, comparações, andamento).
- [ ] Mapa da versão 1 (slides 16 a 19), se for útil: coroplético de inconsistências com pizza por UF (Digital ×
      Facial) e círculos proporcionais por cartório.

## Correções a levar para a PuniUI

- [ ] `Dialog`: o `<header>` e o `<footer>` internos viram landmarks dentro do diálogo (axe `landmark-banner-is-top-level`
      e `landmark-contentinfo-is-top-level`); trocar por `<div>`. O e2e do app desliga essas regras no teste do diálogo.

## Componentes da PuniUI a acrescentar

`breadcrumbs`, `select`, `autocomplete`, `text-field`, `checkbox`, `accordion`, `slider`, `pagination`, `avatar`,
`descriptions`, `statistic`, `chart/donut-chart`, `chart/bar-chart`, `menu`, `snackbar`, `drawer`, `bottom-sheet`,
`visually-hidden`, `skeleton` e `empty` (estados de carregamento e sem dados).

## Ordem sugerida

1. Fundação (decisões, rotas, dados, mocks).
2. Drill down com popup (2.3, 2.4) e breadcrumb (1.2): o centro das telas.
3. Legenda e camadas (2.5) e totalizadores (2.6).
4. Filtros (1.3, 2.9).
5. Marcadores de pizza, clusters e o detalhamento do eleitor (2.7, 2.8, 2.10).
6. Duplicidades, pluralidades e dashboard (2.11–2.13).
7. Busca, zoom por área e o restante do shell (2.1, 2.2, 1.4).
