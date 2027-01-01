/** Portuguese texts of the fingers namespace: the Dedos page (fingers that match, by failure kind). */
export default {
  title: 'Dedos',
  description:
    'Em cada caso, as inscrições depois da primeira comparadas com ela, dedo a dedo: um dedo bate a partir de {{threshold}} de semelhança. Valores simulados.',
  reading:
    'Como ler: uma duplicação do sistema é a mesma coleta copiada, e bate nos dez dedos e na face. Um recadastro é a mesma pessoa coletada de novo: bate na maioria dos dedos, com a face parecida. Um indício de fraude bate em parte dos dedos com outra face e outro nome.',
  fingerName: '{{finger}} (mão {{hand}})',
  loading: 'Carregando as comparações…',
  empty: 'Nenhuma inscrição com esses filtros.',
  count_zero: '{{formatted}} inscrições comparadas',
  count_one: '{{formatted}} inscrição comparada',
  count_other: '{{formatted}} inscrições comparadas',
  filters: {
    label: 'Filtros',
    region: 'Região',
    state: 'UF',
    kind: 'Tipo de caso',
    all: 'Todos',
    allStates: 'Todas',
    kinds: { duplicate: 'Duplicidade', plurality: 'Pluralidade' },
  },
  totals: {
    title: 'Totais',
    registrations: 'Inscrições comparadas',
    matchedAverage: 'Dedos que batem, em média',
    strong: 'Com {{fingers}} dedos ou mais',
    faceAverage: 'Semelhança da face, em média',
  },
  byFinger: {
    title: 'Ocorrências por digital',
    description: 'Quantas inscrições bateram em cada dedo, por tipo de falha.',
    chart: 'Inscrições que bateram em cada dedo, por tipo de falha',
    finger: 'Dedo',
    caption: 'Inscrições que bateram em cada dedo, por tipo de falha',
    total: 'Total',
    share: 'Das inscrições',
  },
  distribution: {
    title: 'Total de digitais',
    description: 'Quantas inscrições bateram em 0, 1, … até 10 dedos, por tipo de falha.',
    chart: 'Inscrições por número de dedos que batem, por tipo de falha',
    matched: 'Dedos que batem',
  },
  exportCsv: 'Exportar CSV',
  fileName: 'ocorrencias-por-digital.csv',
}
