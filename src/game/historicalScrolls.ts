import type { HistoricalScrollData, StageId } from './types';

export const HISTORICAL_SCROLLS: Record<StageId, HistoricalScrollData[]> = {
  0: [
    {
      id: 's1-scroll-1',
      stageId: 0,
      index: 1,
      year: '1839',
      title: 'Lin Zexu e a Queima do Ópio em Humen',
      eraLabel: 'Ato I · 1839–1900',
      summary:
        'Comissário imperial enviado a Cantão, Lin Zexu confiscou e destruiu mais de 20 mil caixas de ópio britânico em Humen para conter a drenagem de prata e a crise social.',
      fact: 'O incidente desencadeou a Primeira Guerra do Ópio (1839–1842) e a chegada do encouraçado a vapor Nemesis.',
    },
    {
      id: 's1-scroll-2',
      stageId: 0,
      index: 2,
      year: '1842',
      title: 'Tratado de Nanquim e Extraterritorialidade',
      eraLabel: 'Ato I · 1839–1900',
      summary:
        'O primeiro dos "Tratados Desiguais" cedeu Hong Kong, abriu cinco portos sob concessões estrangeiras e submeteu estrangeiros apenas a seus próprios tribunais consulares.',
      fact: 'Inaugurou o chamado "Século da Humilhação" e expôs a vulnerabilidade militar e fiscal da dinastia Qing.',
    },
    {
      id: 's1-scroll-3',
      stageId: 0,
      index: 3,
      year: '1850–1900',
      title: 'Rebelião Taiping e Levante dos Boxers',
      eraLabel: 'Ato I · 1839–1900',
      summary:
        'Entre convulsões agrárias massivas (Taiping) e a reação popular anticolonial dos Boxers em 1900, o Império Qing mergulhou em crise terminal diante da coalizão de oito potências.',
      fact: 'As pesadas indenizações do Protocolo Boxer aceleraram o esgotamento definitivo da ordem imperial.',
    },
  ],
  1: [
    {
      id: 's2-scroll-1',
      stageId: 1,
      index: 1,
      year: '1911–1912',
      title: 'Revolução Xinhai e Proclamação da República',
      eraLabel: 'Ato II · 1911–1927',
      summary:
        'O levante de Wuchang derrubou mais de dois milênios de governo imperial e levou Sun Yat-sen à presidência provisória da República da China sob os Três Princípios do Povo.',
      fact: 'Sem exército unificado nem receita central, o país logo se fragmentou em feudos militares regionais.',
    },
    {
      id: 's2-scroll-2',
      stageId: 1,
      index: 2,
      year: '4 de Maio de 1919',
      title: 'Movimento 4 de Maio em Pequim',
      eraLabel: 'Ato II · 1911–1927',
      summary:
        'Estudantes tomaram as ruas de Pequim contra o Tratado de Versalhes, que transferira concessões alemãs em Shandong ao Japão apesar da participação chinesa na 1ª Guerra.',
      fact: 'O movimento renovou a língua vernacular, impulsionou a imprensa crítica e deu origem às correntes revolucionárias modernas.',
    },
    {
      id: 's2-scroll-3',
      stageId: 1,
      index: 3,
      year: '1916–1927',
      title: 'Era dos Senhores da Guerra e Expedição do Norte',
      eraLabel: 'Ato II · 1911–1927',
      summary:
        'Trens blindados e exércitos provinciais disputavam ferrovias e impostos enquanto nacionalistas e comunistas tentavam reunificar o país antes da ruptura sangrenta de 1927.',
      fact: 'O colapso da frente urbana em 1927 abriu o debate estratégico entre insurreição nas cidades ou guerra prolongada no campo.',
    },
  ],
  2: [
    {
      id: 's3-scroll-1',
      stageId: 2,
      index: 1,
      year: '1934–1935',
      title: 'A Longa Marcha e a Conferência de Zunyi',
      eraLabel: 'Ato III · 1927–1949',
      summary:
        'Cercado em Jiangxi, o Exército Vermelho percorreu cerca de 10 mil quilômetros por pântanos e montanhas nevadas de Sichuan até consolidar sua base em Shaanxi.',
      fact: 'Na Conferência de Zunyi (1935), consolidou-se a estratégia adaptada às condições rurais chinesas.',
    },
    {
      id: 's3-scroll-2',
      stageId: 2,
      index: 2,
      year: 'Maio de 1935',
      title: 'Travessia da Ponte de Correntes de Luding',
      eraLabel: 'Ato III · 1927–1949',
      summary:
        'Sob fogo inimigo e sem metade das tábuas de madeira, voluntários atravessaram 13 correntes de ferro suspensas sobre o rio Dadu para garantir a passagem da coluna.',
      fact: 'A ponte tornou-se símbolo histórico de resistência coletiva diante de condições naturais e militares extremas.',
    },
    {
      id: 's3-scroll-3',
      stageId: 2,
      index: 3,
      year: '1937–1949',
      title: 'Yan\'an e a Guerra de Resistência Nacional',
      eraLabel: 'Ato III · 1927–1949',
      summary:
        'Das cavernas de Yan\'an, a resistência contra a invasão japonesa uniu alfabetização rural, autossuficiência e mobilização camponesa até a vitória final em 1949.',
      fact: 'A China enfrentou mais de uma década de guerra total antes de reconquistar sua unidade territorial.',
    },
  ],
  3: [
    {
      id: 's4-scroll-1',
      stageId: 3,
      index: 1,
      year: '1949–1952',
      title: 'Fundação da RPC, Reforma Agrária e Lei do Casamento',
      eraLabel: 'Ato IV · 1949–1965',
      summary:
        'Proclamada em 1º de outubro de 1949, a República Popular redistribuiu terras a centenas de milhões de camponeses e aboliu casamentos arranjados pela Nova Lei do Casamento (1950).',
      fact: 'Clínicas rurais e campanhas de alfabetização elevaram rapidamente a expectativa de vida nas aldeias.',
    },
    {
      id: 's4-scroll-2',
      stageId: 3,
      index: 2,
      year: '1953–1957',
      title: 'Primeiro Plano Quinquenal e Indústria de Base',
      eraLabel: 'Ato IV · 1949–1965',
      summary:
        'O planejamento centralizado concentrou recursos na construção de siderúrgicas, represas hidrelétricas, ferrovias e maquinário pesado para romper a dependência externa.',
      fact: 'Inaugurou o ciclo contínuo de Planos Quinquenais que estrutura a estratégia econômica chinesa até hoje.',
    },
    {
      id: 's4-scroll-3',
      stageId: 3,
      index: 3,
      year: '1958–1961',
      title: 'Grande Salto Adiante e os Limites Materiais',
      eraLabel: 'Ato IV · 1949–1965',
      summary:
        'A tentativa de acelerar a siderurgia com altos-fornos rurais e comunas simultâneas a secas severas expôs o custo humano de ignorar a técnica e os limites agrícolas.',
      fact: 'O ajuste econômico de 1961–1965 revalorizou agrônomos e o equilíbrio entre campo e indústria.',
    },
  ],
  4: [
    {
      id: 's5-scroll-1',
      stageId: 4,
      index: 1,
      year: '1966',
      title: 'Cartazes Dazibao e a Revolução Cultural',
      eraLabel: 'Ato V · 1966–1976',
      summary:
        'Muralhas de cartazes escritos à mão (Dazibao) e megafones dominaram praças e campi enquanto campanhas políticas paralisavam ministérios, escolas e fábricas.',
      fact: 'O exame nacional universitário (Gaokao) permaneceu suspenso por cerca de uma década.',
    },
    {
      id: 's5-scroll-2',
      stageId: 4,
      index: 2,
      year: '1967–1972',
      title: 'Niilismo Jurídico e Defesa dos Arquivos',
      eraLabel: 'Ato V · 1966–1976',
      summary:
        'Com tribunais e códigos civis suspensos em nome da luta política, arquivistas, professores e cidadãos arriscaram-se para esconder livros raros, instrumentos e registros históricos.',
      fact: 'A memória desse período levou à posterior reconstrução do sistema legal e institucional a partir de 1978.',
    },
    {
      id: 's5-scroll-3',
      stageId: 4,
      index: 3,
      year: '1970–1976',
      title: 'Ciência Resiliente: Dong Fang Hong I e Diplomacia',
      eraLabel: 'Ato V · 1966–1976',
      summary:
        'Mesmo sob turbulência interna, equipes científicas protegidas lançaram o primeiro satélite chinês (1970) e a RPC recuperou seu assento permanente na ONU em 1971.',
      fact: 'A reabertura diplomática preparou o terreno para a integração econômica do fim da década.',
    },
  ],
  5: [
    {
      id: 's6-scroll-1',
      stageId: 5,
      index: 1,
      year: '1978–1980',
      title: 'Reforma, Responsabilidade Familiar e Shenzhen',
      eraLabel: 'Ato VI · 1978–2008',
      summary:
        'Sob o lema "buscar a verdade nos fatos", a gestão agrícola voltou às famílias e Zonas Econômicas Especiais como Shenzhen transformaram vilas costeiras em polos industriais.',
      fact: 'O sistema de responsabilidade familiar multiplicou rapidamente a produção de grãos e tirou milhões da fome.',
    },
    {
      id: 's6-scroll-2',
      stageId: 5,
      index: 2,
      year: '1988–1997',
      title: 'Choques de Transição e Retorno de Hong Kong',
      eraLabel: 'Ato VI · 1978–2008',
      summary:
        'Após crises inflacionárias de preços no fim dos anos 1980 e tensões urbanas em 1989, o Estado combinou regulação macroeconômica com a fórmula "Um País, Dois Sistemas" no retorno de Hong Kong (1997).',
      fact: 'Macau seguiu o mesmo modelo pragmático em 1999, encerrando os enclaves coloniais em solo chinês.',
    },
    {
      id: 's6-scroll-3',
      stageId: 5,
      index: 3,
      year: '2001–2008',
      title: 'Entrada na OMC e a Oficina do Mundo',
      eraLabel: 'Ato VI · 1978–2008',
      summary:
        'O ingresso na Organização Mundial do Comércio em 2001 conectou os portos chineses às cadeias globais, impulsionando exportações, transferência tecnológica e infraestrutura moderna.',
      fact: 'Os Jogos de Pequim em 2008 marcaram simbolicamente a consolidação da China como potência global.',
    },
  ],
  6: [
    {
      id: 's7-scroll-1',
      stageId: 6,
      index: 1,
      year: '2012–2020',
      title: 'Erradicação da Pobreza Extrema e Telemedicina Rural',
      eraLabel: 'Ato VII · 2012–2035',
      summary:
        'Programas focalizados de infraestrutura, conectividade 5G e telemedicina integraram vilas remotas à rede nacional de saúde e retiraram centenas de milhões da pobreza extrema.',
      fact: 'O objetivo passou do crescimento a qualquer custo para a "prosperidade comum" e o equilíbrio regional.',
    },
    {
      id: 's7-scroll-2',
      stageId: 6,
      index: 2,
      year: '2015–2025',
      title: 'Made in China 2025, Maglev e Transição Verde',
      eraLabel: 'Ato VII · 2012–2035',
      summary:
        'Diante de disputas comerciais e bloqueios de semicondutores, o país investiu maciçamente em trens-bala a 350 km/h, energia solar no deserto, veículos elétricos e autonomia tecnológica.',
      fact: 'A malha chinesa de alta velocidade ultrapassou 45 mil quilômetros, superando o restante do mundo somado.',
    },
    {
      id: 's7-scroll-3',
      stageId: 6,
      index: 3,
      year: '2026–2035',
      title: '15º Plano Quinquenal e o Horizonte China 2035',
      eraLabel: 'Ato VII · 2012–2035',
      summary:
        'A estratégia de longo prazo para 2035 busca consolidar modernização científica, inteligência artificial aplicada ao bem-estar social e descarbonização industrial.',
      fact: 'Fecha o arco histórico de quase dois séculos: de um império sitiado em 1839 a um Estado-Civilização inovador.',
    },
  ],
};
