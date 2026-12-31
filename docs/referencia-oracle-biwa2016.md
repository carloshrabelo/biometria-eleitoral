# Referência: "Electoral fraud location for the Brazilian General Elections in 2014"

Apresentação da CDS no Oracle Spatial Summit (BIWA 2016), 42 slides, sobre o sistema de BI com mapas que a Justiça Eleitoral usou na
**conciliação biométrica** (batimento) do recadastramento de 2014. É a origem das telas de `assets/` e o que este
projeto reimplementa, com **dados mock**. O PDF não vai para o repositório (é da Oracle/CDS):
<https://download.oracle.com/otndocs/products/spatial/pdf/biwa2016/biwa2016_Electoral_fraud_location_Brazilian_General_Election.pdf>

## O problema

- Cada eleitor recadastrado tem as 10 digitais e a foto do rosto. O batimento compara as digitais de todos contra todos
  para garantir a **unicidade do eleitor** e achar **indícios de fraude**, e o BI mostra **onde** eles estão.
- Termos (slide 8):
  - **Duplicidade**: o eleitor tem 1 outro cadastro com a mesma biometria.
  - **Pluralidade**: 2 ou mais outros cadastros com a mesma biometria.
  - **Evento**: uma duplicidade ou uma pluralidade (o grupo de cadastros com a mesma biometria).
- Antes do batimento, a **qualidade biométrica** do cadastro é checada:
  - digital: detecção, minúcias, basilar, tamanho…
  - face: obstrução, matriz, alinhamento, qualidade…
  - Cadastro com qualidade baixa vira **recadastro** (chamar o eleitor de novo).
- Números de 2014, para dar escala ao mock:
  - 141.824.607 eleitores, 24.004.311 deles processados pela biometria;
  - 238.834.594 imagens de digitais e cerca de 288 trilhões de comparações em 60 dias;
  - cerca de 400 mil eleitores processados por dia.

## A solução original

- **Plataforma:** Oracle Exadata e Exalogic, Database 11g com Spatial, OBIEE 11g (BI), MapViewer 12c (Oracle Maps
  HTML5) e Griaule Biometric Suite (o motor do batimento).
- **Três versões, que conviveram** (slides 10 a 14):
  1. OBIEE com o MapViewer padrão;
  2. web app customizado v1, com o menu verde;
  3. web app customizado v2, com o menu azul. É o das telas de `assets/`.

## Telas por versão

### Versão 1: OBIEE com o MapViewer básico (slides 16 a 19)

- **"Total de Inconsistências por Regiões – Face e Digital":**
  - coroplético por região, do verde ao vermelho, com a legenda "Quantidade de Inconsistências";
  - popup com a quantidade de inconsistências e o link "navegar para Estados".
- **Por UF:**
  - coroplético com uma **pizza por UF** (Digital e Facial);
  - categorias de inconsistência: Afastamento, Anatomia, Artefatos, Fundo de Imagem, Minúcias, Qualidade, Tamanho.
- **"Total de Inconsistências por Zonas Eleitorais – Face e Digital":** um círculo por cartório, com o raio
  proporcional à quantidade, e o popup do cartório (zona, chefe, nome).
- **Zoom na cidade** (São Paulo): os mesmos círculos sobre o mapa de ruas.

### Versão 2: web app v1, menu verde (slides 20 a 23)

- **Menu:** Home, Resumo, Ocorrências, Abrangência, Digitais, Top Pluralidades, Mapas, Zonas Eleitorais, Situação
  Cadastral, Pesquisa, Qualidade.
- **"Análise por zona":**
  - pontos dos eventos no mapa: verde para duplicidade, laranja ou vermelho para pluralidade;
  - marcadores numerados com o tamanho do grupo;
  - filtros no topo: "Top 10 Pluralidades", "Duplicidades", "Pluralidades";
  - slider "Mostrar de 1 a 10 dedos", o número de dedos que bateram;
  - busca por coordenadas ("Ex.: -47.864754 ; -15.814505").
- **Painel à direita:**
  - UF e Zona;
  - o **grupo** ("1PBIOGO14000…", "19/32"), com anterior e próximo;
  - um card por eleitor do grupo: foto, nome mascarado ("\*\*\*\*\* RIBEIRO"), UF, município, zona, status
    (CANCELADO, REGULAR) e título mascarado. São as telas 07 e 08 de `assets/`.

### Versão 3: web app v2, menu azul (slides 24 a 34; telas de `assets/`)

- **Menu:** Home, Resumo, Análises, Mapas, Digitais, Fotos, Histogramas, Pesquisa, Batimento.
- **Mapas:**
  - drill down Brasil › região › UF › municípios/zonas, com cartórios como pinos (slides 27 a 29);
  - popup da área: Total de eleitores, Acima dos parâmetros, Face ou digital, Digital, Face, Drill down e Drill up;
  - camadas: "Cartórios Eleitorais", "Recadastro (por qualquer problema)", "Recadastro (Somente Face)" e
    "Recadastro (Somente Digital)";
  - legenda em faixas de %: "1,70%–2,22%" no Brasil e "0,00%–2,37% … 40%–100%" nos municípios;
  - slider de opacidade;
  - "Informativo totalizador": um donut com as porcentagens abaixo e acima dos parâmetros, mais Face ou digital,
    Digital e Face;
  - aba Filtro (slide 26), com três controles:
    - "Pontuação da face" (valor mínimo para a pontuação ser considerada);
    - "Pontuação das digitais";
    - "Número de digitais" (quantas precisam estar acima).
- **Análises:**
  - **"Relação de cadastros com qualidade abaixo da pontuação ideal"** (slide 33):
    - filtros: Filtro de Dados (Face ou Digital), Pontuação da Face (90), Tipo de Classificação da Digital (Pontuação
      ou NFIQ), Valor da Digital (NFIQ 5–1 ou Pontuação 0–100; 80), "# de Digitais com esse Valor" (2), "Meta (%)
      Qualidade Baixa" (3), Aplicar e Redefinir;
    - tabela por TRE (UF): # de inscrições, # de inscrições abaixo, média da pontuação da face, média da pontuação das
      digitais, média NFIQ e % de inscrições com baixa qualidade. Os valores ruins vêm em vermelho;
    - barras horizontais da % por UF, com a linha da meta; acima da meta, a barra fica vermelha;
    - clicar no TRE detalha as zonas.
  - **"Gráfico comparativo entre total de inscrições com baixa e alta qualidade por TRE"** (slide 32): barras
    empilhadas, "# de Inscrições Acima" e "Abaixo". Clicar detalha as zonas.
  - **"Diagrama de Pareto"** por região: barras com a % acumulada, mais um texto explicando o princípio de Pareto.
  - **"Série Temporal por TRE em relação ao Percentual de Inscrições com Baixa Qualidade"**: barras por ano (2008 a 2015) com a % numa linha de pontos.
- **Digitais** (slides 30 e 31):
  - galeria das imagens das digitais;
  - filtros: Tamanho da Digital (PEQUENO, MÉDIO, GRANDE), Digital (o dedo: 3, 4, 5, 6…), Tipo de Classificação
    (Pontuação ou NFIQ) e "Pontuação (100 melhor, 0 pior) | NFIQ (1 melhor, 5 pior)".
- **Fotos:** galeria dos rostos com filtros equivalentes (deduzido do menu; sem slide).
- **Histogramas** (slide 34):
  - distribuição da pontuação em faixas de 5 ("000 (0 <= rate < 5)" até "019 (95 <= rate <= 100)"), em gráfico de
    área;
  - **"Qualidade geral do template, de 0 a 100 (leva em consideração o mapa de qualidade/contraste e a qualidade das
    minúcias)"**: barras 100% empilhadas por faixa, coloridas pela classificação de 0 a 9;
  - **"Medida de qualidade NFIQ (padronizada NIST)"**: "Valores 1-5 (1=melhor, 5=pior), ou valores negativos para erros
    na detecção (-1 erro interno da lib do NIST, -2 minúcias insuficientes, -3 imagem vazia/em branco)".
- **Resumo, Pesquisa, Batimento:** sem slides. O Batimento seria o acompanhamento do processamento (eleitores por dia,
  andamento), pelo slide 9.

## Modelo de dados para os mocks

Derivado das telas, nada copiado de dados reais.

| Entidade            | Campos                                                                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Eleitor (inscrição) | id, nome (mascarado na tela), título (mascarado), UF, município (código do IBGE), zona, status (REGULAR, CANCELADO, SUSPENSO…), data do cadastro                   |
| Biometria           | face: pontuação 0–100; 10 digitais: dedo 1–10, pontuação 0–100, NFIQ 1–5 (ou -1, -2, -3), tamanho (pequeno, médio, grande), classificação 0–9                      |
| Inconsistência      | eleitor, tipo (face ou digital), categoria (afastamento, anatomia, artefatos, fundo de imagem, minúcias, qualidade, tamanho)                                       |
| Evento              | id ("1PBIOGO14000…"), tipo (duplicidade ou pluralidade), eleitores (2 ou mais), número de dedos que bateram (1–10), pontuação do match, UF e zonas                 |
| Cartório (zona)     | UF, número da zona, município sede, ponto (lat/long)                                                                                                               |
| Agregado por área   | nível (Brasil, região, UF, município ou zona), total de eleitores, acima e abaixo dos parâmetros, face ou digital, só digital, só face, duplicidades, pluralidades |

**Regras para os mocks:**

- Nada de dados pessoais ou biométricos reais.
- Nomes e títulos fictícios ("Eleitora Exemplo 01", "0000 0000 0001").
- Fotos: silhuetas ou avatares gerados, nunca rostos de pessoas.
- Digitais: desenhos gerados por código (cristas em SVG).
- Pontos dos cartórios e dos eventos: sorteados dentro do município, a partir das malhas do IBGE.
- Para as zonas reais (polígonos), ver a decisão "Zonas eleitorais" no [TODO](../TODO.md).
