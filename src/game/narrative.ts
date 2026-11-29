import type {
  CrossroadsDefinition,
  CrossroadsId,
  CutsceneDefinition,
  CutsceneId,
  GlossaryEntry,
  GovernanceChoiceId,
  GovernanceModifiers,
} from './types';

export const NARRATIVE_CUTSCENES: Record<CutsceneId, CutsceneDefinition> = {
  prologue: {
    id: 'prologue',
    actLabel: 'PRÓLOGO · ATO I',
    title: 'O Eclipse do Império do Meio',
    yearLabel: 'Cantão, 1839',
    sceneDescription:
      'Tela escura no porto de Cantão: ondas quebrando contra o cais e navios a vapor britânicos surgindo na neblina.',
    lines: [
      {
        speaker: 'narrator',
        speakerName: 'Narrador',
        mood: 'Voz em off',
        text: 'Por séculos, o "Império do Meio" orbitou ao redor de si mesmo como o centro da economia mundial. Mas em 1839, o troar dos navios a vapor britânicos nos portos do sul rompeu essa ordem milenar.',
      },
      {
        speaker: 'wen',
        speakerName: 'Velho Mestre Wen',
        text: 'Veja os cais de Cantão, Lin. A prata escoa pelo contrabando de ópio e os tratados desiguais impõem tribunais estrangeiros em nosso solo. A corte Qing teme armar o próprio povo e permanece paralisada.',
      },
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'Se a velha ordem não consegue nos defender, o que devemos fazer?',
      },
      {
        speaker: 'wen',
        speakerName: 'Velho Mestre Wen',
        text: 'Dominar duas forças complementares: a Ordem Jade, que une o povo para construir, e a Ruptura Carmim, que quebra correntes históricas. Atravessa o porto!',
      },
    ],
  },

  t12: {
    id: 't12',
    actLabel: 'TRANSIÇÃO · ATO I → ATO II',
    title: 'A Queda do Dragão Imperial e os Senhores da Guerra',
    yearLabel: '1911–1919',
    sceneDescription:
      'O Encouraçado Nemesis afunda ao longe; bandeiras Qing cedem lugar às passeatas estudantis de 4 de Maio em Pequim.',
    lines: [
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'A dinastia Qing caiu em 1911! A República foi proclamada!',
      },
      {
        speaker: 'wen',
        speakerName: 'Velho Mestre Wen',
        text: 'Mas derrubar um trono não basta para erguer um Estado moderno. Sem unidade, o país foi retalhado por senhores da guerra, enquanto as potências estrangeiras negociavam nossas províncias em Versalhes.',
      },
      {
        speaker: 'student',
        speakerName: 'Estudante do Movimento 4 de Maio',
        text: 'As ruas de Pequim acordaram, mas os códigos importados do Ocidente não chegam às aldeias! Precisamos de uma transformação que alcance os camponeses!',
      },
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'Então seguiremos os trilhos até o interior. A verdadeira independência nascerá onde o povo trabalha a terra!',
      },
    ],
  },

  t23: {
    id: 't23',
    actLabel: 'TRANSIÇÃO · ATO II → ATO III',
    title: 'O Cerco e a Longa Marcha',
    yearLabel: '1927–1935',
    sceneDescription:
      'Os trilhos militarizados dão lugar às montanhas nevadas de Sichuan, fogueiras coletivas e às cavernas de Yan\'an.',
    lines: [
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'O cerco nas cidades fechou-se após 1927. Perdemos milhares de companheiros...',
      },
      {
        speaker: 'wen',
        speakerName: 'Velho Mestre Wen',
        text: 'Quando o caminho frontal está bloqueado, a história exige recuo estratégico. O Exército Vermelho atravessará dez mil quilômetros de montanhas nevadas e rios gelados até Yan\'an.',
      },
      {
        speaker: 'peasant',
        speakerName: 'Camponesa de Shaanxi',
        text: 'Aqui nas cavernas, cada soldado também é um professor e um lavrador. E logo teremos de unir forças contra um invasor ainda mais brutal vindo do mar.',
      },
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'O frio e o cerco não apagarão essa centelha. Atravessaremos a Ponte de Luding!',
      },
    ],
  },

  t34: {
    id: 't34',
    actLabel: 'TRANSIÇÃO · ATO III → ATO IV',
    title: 'O Povo Chinês Levantou-se',
    yearLabel: '1º de Outubro de 1949',
    sceneDescription:
      'As nevascas de Sichuan dão lugar à Praça Tiananmen iluminada por lanternas vermelhas na proclamação da República Popular.',
    lines: [
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'A ocupação estrangeira foi derrotada e a guerra civil chegou ao fim! Pequim volta a ser o coração de uma nação unificada!',
      },
      {
        speaker: 'wen',
        speakerName: 'Velho Mestre Wen',
        text: 'A soberania foi restaurada sob cerco e embargos externos, mas agora começa a batalha contra a pobreza secular. Os camponeses precisam de terra, as mulheres exigem igualdade pela Nova Lei do Casamento e o país precisa forjar sua indústria de base.',
      },
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'Construiremos barragens, escolas e altos-fornos com as próprias mãos!',
      },
      {
        speaker: 'wen',
        speakerName: 'Velho Mestre Wen',
        mood: 'cauteloso',
        text: 'Lembra-te da lição dos antigos, Lin: até o melhor projeto fracassa se a vontade política ignorar os limites materiais da terra e da razão.',
      },
    ],
  },

  t45: {
    id: 't45',
    actLabel: 'TRANSIÇÃO · ATO IV → ATO V',
    title: 'A Tempestade e o Niilismo Jurídico',
    yearLabel: '1966',
    sceneDescription:
      'Cartazes Dazibao voam ao vento sobre bibliotecas sitiadas e praças tomadas por megafones.',
    lines: [
      {
        speaker: 'lin',
        speakerName: 'Lin',
        mood: 'cercado por papéis voando',
        text: 'O que está acontecendo, Mestre?! O Grande Salto cobrou um preço terrível, e agora jovens da Guarda Vermelha fecham escolas e rasgam os códigos de leis!',
      },
      {
        speaker: 'wen',
        speakerName: 'Velho Mestre Wen',
        text: 'É a Revolução Cultural. Em nome da pureza ideológica e do combate à burocracia, suspendeu-se a própria institucionalidade do Estado.',
      },
      {
        speaker: 'professor',
        speakerName: 'Professora Universitária',
        text: 'Estão queimando arquivos históricos e perseguindo cientistas! Proteja os livros e os instrumentos enquanto essa tempestade passa!',
      },
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'Sem memória e sem ciência, nenhuma nação pode avançar. Salvarei cada pergaminho!',
      },
    ],
  },

  t56: {
    id: 't56',
    actLabel: 'TRANSIÇÃO · ATO V → ATO VI',
    title: 'O Despertar Pragmático',
    yearLabel: 'Dezembro de 1978',
    sceneDescription:
      'Os portões das universidades voltam a se abrir; guindastes e portos florescem na costa de Shenzhen.',
    lines: [
      {
        speaker: 'lin',
        speakerName: 'Lin',
        mood: 'exalando alívio',
        text: 'Dez anos de turbulência finalmente chegaram ao fim... As universidades reabriram!',
      },
      {
        speaker: 'wen',
        speakerName: 'Velho Mestre Wen',
        text: 'Em dezembro de 1978, a história virou a página sob um lema simples: "buscar a verdade nos fatos". Não basta sobreviver; é preciso modernizar a agricultura, a indústria, a defesa e a ciência.',
      },
      {
        speaker: 'engineer',
        speakerName: 'Engenheira de Shenzhen',
        text: 'Devolvemos a gestão das colheitas às famílias e transformamos antigas vilas de pescadores em Zonas Econômicas Especiais. O capital estrangeiro entra, mas sob planejamento nacional e transferência de tecnologia!',
      },
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'Dos campos de arroz aos arranha-céus do litoral... Vamos acelerar!',
      },
    ],
  },

  t67: {
    id: 't67',
    actLabel: 'TRANSIÇÃO · ATO VI → ATO VII',
    title: 'Do Crescimento à Sociedade Harmoniosa e ao Horizonte 2035',
    yearLabel: '2001–2035',
    sceneDescription:
      'Trens-bala a 350 km/h cortam o horizonte entre usinas solares, clínicas de telemedicina rural e Xangai futurista.',
    lines: [
      {
        speaker: 'wen',
        speakerName: 'Velho Mestre Wen',
        text: 'Entramos na Organização Mundial do Comércio, recuperamos Hong Kong e Macau e erguemos a maior malha ferroviária do planeta. Mas o crescimento rápido também trouxe desigualdade e crises ambientais.',
      },
      {
        speaker: 'doctor',
        speakerName: 'Médica de Telemedicina Rural',
        text: 'Por isso a rota foi recalibrada: erradicamos a pobreza extrema no campo, levamos diagnósticos por inteligência artificial às vilas mais distantes e investimos na transição verde.',
      },
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'O próximo passo não é apenas produzir para o mundo, mas dominar a fronteira da ciência — dos semicondutores à energia limpa — rumo às metas de 2035!',
      },
    ],
  },

  boss_intro: {
    id: 'boss_intro',
    actLabel: 'CONFRONTO FINAL · ATO VII',
    title: 'O Núcleo do Estado-Civilização',
    yearLabel: 'Horizonte 2035',
    sceneDescription:
      'Topo futurista de Xangai, trens Maglev cruzando o horizonte e satélites orbitais iluminando o céu.',
    lines: [
      {
        speaker: 'boss',
        speakerName: 'Núcleo do Estado-Civilização',
        mood: 'Chefe Final',
        text: 'Vocês atravessaram dois séculos de ferro, fogo e transformação. Reergueram uma civilização milenar sobre as bases do planejamento de longo prazo e da soberania nacional.',
      },
      {
        speaker: 'boss',
        speakerName: 'Núcleo do Estado-Civilização',
        text: 'Mas o verdadeiro teste de uma potência não é apenas conquistar força material — é equilibrar inovação tecnológica, estabilidade social e prosperidade compartilhada.',
      },
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'A Ordem Jade e a Ruptura Carmim já não são opostos em guerra dentro de nós — são as duas asas do mesmo voo. Mostraremos o que aprendemos!',
      },
    ],
  },

  epilogue: {
    id: 'epilogue',
    actLabel: 'EPÍLOGO · VITÓRIA',
    title: 'O Ciclo Restaurado',
    yearLabel: '1839–2035',
    sceneDescription:
      'O sol nascente ilumina toda a linha do tempo: de Cantão e Pequim a Luding, dos arrozais e bibliotecas a Shenzhen e ao Horizonte 2035.',
    lines: [
      {
        speaker: 'wen',
        speakerName: 'Velho Mestre Wen',
        text: 'De um império sitiado nos portos de Cantão em 1839 a um Estado-Civilização que planeja suas décadas seguintes com ciência e memória histórica.',
      },
      {
        speaker: 'lin',
        speakerName: 'Lin',
        text: 'Cada era deixou sua cicatriz e seu alicerce: a unidade territorial, a reforma agrária, a base industrial, a abertura pragmática e a inovação soberana.',
      },
      {
        speaker: 'narrator',
        speakerName: 'Narrador',
        text: 'Os Pergaminhos da História Moderna estão completos. O passado foi compreendido — e a próxima página começa agora.',
      },
    ],
  },
};

export const HISTORICAL_CROSSROADS: Record<CrossroadsId, CrossroadsDefinition> = {
  c1_1927: {
    id: 'c1_1927',
    afterStageId: 1,
    yearLabel: 'Encruzilhada I · 1927',
    title: 'O Dilema Estratégico após o Cerco',
    dilemma:
      'A República está fragmentada por Senhores da Guerra e as cidades foram sitiadas. Qual estratégia histórica guiará a travessia do Ato III?',
    options: [
      {
        id: 'urban_insurrection',
        title: 'Via Urbana (Insurreição nas Cidades)',
        subtitle: 'Ofensiva direta nos centros industriais e ferroviários',
        effectSummary: '+1 de dano na Ruptura Carmim, mas -1 de Estabilidade máxima nas montanhas.',
        wenReaction:
          'Mestre Wen: "A audácia urbana afia a lâmina da Ruptura Carmim, mas a travessia das montanhas cobrará disciplina redobrada."',
        accentColor: '#dc2626',
      },
      {
        id: 'peasant_war',
        title: 'Via Camponesa (Guerra Prolongada no Campo)',
        subtitle: 'Enraizar-se nas aldeias e forjar apoio coletivo no interior',
        effectSummary: '+50% de duração nas pontes Ordem Jade e pergaminhos recuperam +1 de Estabilidade.',
        wenReaction:
          'Mestre Wen: "Quem conquista o coração das aldeias constrói pontes que nenhuma tempestade derruba."',
        accentColor: '#0284c7',
      },
    ],
  },
  c2_1961: {
    id: 'c2_1961',
    afterStageId: 3,
    yearLabel: 'Encruzilhada II · 1961',
    title: 'Voluntarismo ou Ajuste Material',
    dilemma:
      'Após os altos-fornos e as secas do Grande Salto, o Estado enfrenta a tensão entre mobilização permanente e reorganização científica antes do Ato V.',
    options: [
      {
        id: 'ideological_mobilization',
        title: 'Mobilização Ideológica Contínua',
        subtitle: 'Manter o ritmo intenso de campanhas e ruptura',
        effectSummary: 'Recarga de armas e postura 30% mais rápida, mas cenários e ondas mais agitados no Ato V.',
        wenReaction:
          'Mestre Wen: "A chama acelera o pulso, Lin, mas lembra-te que ventos fortes também sacodem as colunas da biblioteca."',
        accentColor: '#ea580c',
      },
      {
        id: 'pragmatic_science',
        title: 'Ajuste Pragmático e Ciência',
        subtitle: 'Valorizar técnicos, arquivos e reconstrução institucional',
        effectSummary: 'Concede Escudo Acústico contra ondas sonoras no Ato V e destaca pergaminhos ocultos.',
        wenReaction:
          'Mestre Wen: "Preservar a ciência e os arquivos é manter a bússola intacta mesmo dentro do furacão."',
        accentColor: '#0f766e',
      },
    ],
  },
  c3_2002: {
    id: 'c3_2002',
    afterStageId: 5,
    yearLabel: 'Encruzilhada III · 2002',
    title: 'Velocidade de Mercado ou Sociedade Harmoniosa',
    dilemma:
      'Após a entrada na OMC, qual prioridade guiará o salto final rumo ao Horizonte 2035 e ao Núcleo do Estado-Civilização?',
    options: [
      {
        id: 'export_growth',
        title: 'Foco em Crescimento Acelerado (Exportação)',
        subtitle: 'Máxima velocidade logística, escala e competitividade global',
        effectSummary: '+18% de velocidade de movimento e Dash 25% mais rápido no Ato VII.',
        wenReaction:
          'Mestre Wen: "Os trens-bala correm como relâmpagos — usa essa velocidade para superar cada bloqueio tecnológico!"',
        accentColor: '#0284c7',
      },
      {
        id: 'harmonious_society',
        title: 'Sociedade Harmoniosa e Bem-Estar Social',
        subtitle: 'Erradicação da pobreza, saúde rural e resiliência coletiva',
        effectSummary: '+2 de Estabilidade máxima (+2 Vida imediata) e maior proteção contra crises externas.',
        wenReaction:
          'Mestre Wen: "Quando a prosperidade alcança as aldeias, a muralha do povo torna-se inabalável."',
        accentColor: '#15803d',
      },
    ],
  },
};

export const INSTITUTIONAL_GLOSSARY: GlossaryEntry[] = [
  {
    id: 'g-civilization-state',
    title: 'Estado-Civilização',
    subtitle: 'Unidade territorial e continuidade milenar',
    eraTag: 'Conceito Estrutural · 1839–2035',
    summary:
      'Conceito que explica por que a China moderna se organiza em torno da unidade territorial e da continuidade histórica milenar, priorizando a estabilidade coletiva e a preservação de sua matriz cultural diante de choques externos.',
    unlockThreshold: 1,
  },
  {
    id: 'g-guanxi',
    title: 'Guanxi e Ética Confucionista',
    subtitle: 'Redes de confiança mútua e compromisso de longo prazo',
    eraTag: 'Cultura Institucional',
    summary:
      'A importância das redes de confiança mútua, da reciprocidade duradoura, da negociação harmônica e do compromisso de longo prazo nas relações sociais, comunitárias e econômicas chinesas.',
    unlockThreshold: 2,
  },
  {
    id: 'g-five-year-plans',
    title: 'Planos Quinquenais e Planejamento de Longo Prazo',
    subtitle: 'Coordenação estratégica e metas do 15º Plano / China 2035',
    eraTag: 'Governança · 1953–2035',
    summary:
      'Instrumento de governança que coordena investimentos públicos, infraestrutura ferroviária, transição energética e metas tecnológicas por ciclos de cinco anos — culminando no 15º Plano Quinquenal e na visão China 2035.',
    unlockThreshold: 4,
  },
  {
    id: 'g-one-country-two-systems',
    title: 'Um País, Dois Sistemas',
    subtitle: 'Reintegração pragmática de Hong Kong (1997) e Macau (1999)',
    eraTag: 'Soberania e Pragmatismo · 1997–1999',
    summary:
      'Fórmula pragmática concebida para reintegrar Hong Kong (1997) e Macau (1999), permitindo sistemas jurídicos, financeiros e econômicos distintos operando sob a mesma soberania nacional chinesa.',
    unlockThreshold: 6,
  },
];

export function computeGovernanceModifiers(choices: GovernanceChoiceId[]): GovernanceModifiers {
  const mods: GovernanceModifiers = {
    redDamageBonus: 0,
    maxHpDelta: 0,
    bluePlatformTtlMult: 1,
    scrollHealsHp: false,
    cooldownMult: 1,
    hazardSpeedMult: 1,
    soundWaveShield: false,
    revealScrolls: false,
    moveSpeedMult: 1,
    dashCooldownMult: 1,
    invulnMult: 1,
    choices: [...choices],
  };

  for (const ch of choices) {
    if (ch === 'urban_insurrection') {
      mods.redDamageBonus += 1;
      mods.maxHpDelta -= 1;
    } else if (ch === 'peasant_war') {
      mods.bluePlatformTtlMult *= 1.5;
      mods.scrollHealsHp = true;
    } else if (ch === 'ideological_mobilization') {
      mods.cooldownMult *= 0.7;
      mods.hazardSpeedMult *= 1.25;
    } else if (ch === 'pragmatic_science') {
      mods.soundWaveShield = true;
      mods.revealScrolls = true;
    } else if (ch === 'export_growth') {
      mods.moveSpeedMult *= 1.18;
      mods.dashCooldownMult *= 0.75;
    } else if (ch === 'harmonious_society') {
      mods.maxHpDelta += 2;
      mods.invulnMult *= 1.45;
    }
  }
  return mods;
}
