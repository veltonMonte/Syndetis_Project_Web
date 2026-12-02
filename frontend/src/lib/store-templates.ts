import {
  defaultSettings,
  getStoreTemplate,
  slugify,
  type LayoutConfig,
  type StoreCategory,
  type StoreComponent,
  type StoreProduct,
  type StoreTemplate,
} from './maker'

const HERO_COPY: Record<StoreTemplate['id'], { title: string; subtitle: string; ctaText: string }> = {
  linha: {
    title: 'Coleção atual',
    subtitle: 'Seleção de peças da temporada com medidas, materiais e disponibilidade em tempo real.',
    ctaText: 'Ver produtos',
  },
  forma: {
    title: 'Feito em pequena escala',
    subtitle: 'Peças autorais para o dia a dia, produzidas com cuidado do desenho ao acabamento.',
    ctaText: 'Ver produtos',
  },
  essencial: {
    title: 'Essenciais para a rotina',
    subtitle: 'Catálogo direto com especificações claras, estoque atualizado e compra rápida.',
    ctaText: 'Ver produtos',
  },
  presenca: {
    title: 'Nova coleção',
    subtitle: 'Modelagem precisa, matérias-primas nobres e tiragem numerada.',
    ctaText: 'Ver produtos',
  },
  impacto: {
    title: 'SÉRIE 01',
    subtitle: 'Lote disponível para pronta-entrega enquanto durar o estoque.',
    ctaText: 'Ver produtos',
  },
  horizonte: {
    title: 'Para viver a casa',
    subtitle: 'Objetos funcionais de uso diário pensados para sala, mesa e descanso.',
    ctaText: 'Ver produtos',
  },
  pulso: {
    title: 'Lançamentos\nda estação',
    subtitle: 'Novidades disponíveis no catálogo com pedido e acompanhamento online.',
    ctaText: 'Ver produtos',
  },
  ambar: {
    title: 'Peças feitas\ncom calma',
    subtitle: 'Produção em pequenos lotes com atenção à origem de cada material.',
    ctaText: 'Ver produtos',
  },
  aurora: {
    title: 'Novidades\nem destaque',
    subtitle: 'Seleção principal da loja com envio registrado para todo o país.',
    ctaText: 'Ver produtos',
  },
  prisma: {
    title: 'Desenho limpo,\nuso diário',
    subtitle: 'Construção resistente, medidas detalhadas e especificações objetivas.',
    ctaText: 'Ver produtos',
  },
  vetor: {
    title: 'Catálogo\ncompleto',
    subtitle: 'Navegue pelas categorias ao lado para filtrar todos os itens disponíveis.',
    ctaText: 'Ver produtos',
  },
  eon: {
    title: 'Série\npermanente',
    subtitle: 'Peças atemporais reunidas em edição contínua.',
    ctaText: 'Ver produtos',
  },
}

const STORY_COPY: Partial<Record<StoreTemplate['id'], { title: string; subtitle: string }>> = {
  forma: {
    title: 'Do ateliê para a sua rotina',
    subtitle: 'Cada peça passa por revisão individual antes do envio, priorizando durabilidade e acabamento.',
  },
  horizonte: {
    title: 'Materiais feitos para durar',
    subtitle: 'Escolhemos matérias-primas de fácil manutenção e desenho pensado para uso cotidiano.',
  },
  impacto: {
    title: 'PRODUÇÃO EM LOTES CURTOS',
    subtitle: 'Trabalhamos com grades enxutas e reposições pontuais anunciadas direto na vitrine.',
  },
  pulso: {
    title: 'Edição da temporada',
    subtitle: 'Desenvolvida em tiragem controlada, com foco em construção e uso real.',
  },
}

/** Template content is grounded retail copy: a template never brings fake products, categories, badges or contacts. */
export function templateSections(
  name: string,
  id: StoreTemplate['id'],
): StoreComponent[] {
  const preset = getStoreTemplate(id)
  const hero = HERO_COPY[id]
  const story = STORY_COPY[id] ?? {
    title: 'Sobre a marca',
    subtitle: 'Trabalhamos com matérias-primas selecionadas e acompanhamento próximo da produção até a entrega.',
  }
  const content: Record<string, Partial<StoreComponent>> = {
    announcement: {
      title:
        id === 'impacto'
          ? 'NOVO LOTE DISPONÍVEL · ESTOQUE ATUALIZADO EM TEMPO REAL'
          : 'Envio para todo o Brasil · Acompanhe seu pedido online',
      subtitle: '',
    },
    hero: {
      ...hero,
      ...(preset.cinematic
        ? {
            title: preset.cinematic.headline,
            imageFit: 'contain' as const,
            imagePresentation: 'photo' as const,
          }
        : {}),
    },
    categories: {
      title: 'Categorias',
      subtitle: '',
    },
    products: {
      title: id === 'linha' ? 'Peças da coleção' : id === 'impacto' ? 'Catálogo' : 'Destaques',
      subtitle: '',
    },
    'product-detail': {
      title: 'Em destaque',
      subtitle: '',
      ctaText: 'Adicionar à sacola',
    },
    'editorial-banner': story,
    benefits: {
      title: 'Como funciona a compra',
      subtitle:
        'Pagamento processado com segurança na finalização.\nCódigo de pedido gerado na hora para acompanhar o envio.\nAtendimento direto pelos canais informados pela loja.',
    },
    footer: { title: name, subtitle: '' },
  }
  return preset.sections.map((type) => ({
    id: 'section-' + type,
    type,
    title: '',
    subtitle: '',
    visible: true,
    variant:
      type === 'hero' ? (id === 'forma' ? 'minimal' : 'editorial') : 'grid',
    ...content[type],
  }))
}

/** A template owns geometry and theme; merchant content stays independent. */
export function applyStoreTemplate(
  config: LayoutConfig,
  id: StoreTemplate['id'],
): LayoutConfig {
  const preset = getStoreTemplate(id)
  const oldPreset = getStoreTemplate(config.template)
  const oldDefaults = templateSections(config.name, oldPreset.id)
  const sections = templateSections(config.name, id).map((section) => {
    const previous = config.components?.find(item => item.type === section.type)
    if (!previous) return section
    const oldDefault = oldDefaults.find(item => item.type === section.type)
    // Only carry actual merchant edits; the old preset's stock copy is not an edit.
    const copy = (key: 'title' | 'subtitle' | 'ctaText') =>
      previous[key] !== oldDefault?.[key] ? previous[key] : section[key]
    return {
      ...section,
      title: copy('title') || '',
      subtitle: copy('subtitle') || '',
      ctaText: copy('ctaText'),
      ctaUrl: previous.ctaUrl,
      imageUrl: previous.imageUrl,
      imageAlt: previous.imageAlt,
      ...(previous.imageUrl ? {imagePresentation: previous.imagePresentation, imageFit: previous.imageFit} : {}),
      productId: previous.productId,
      productIds: previous.productIds,
      facts: previous.facts,
    }
  })
  return {
    ...config,
    template: id,
    accent: preset.accent,
    branding: config.branding?.logoUrl ? {logoUrl:config.branding.logoUrl} : {},
    components: sections,
  }
}

interface ShowcaseSpec {
  brand: string
  announcement?: string
  heroTitle: string
  heroSubtitle: string
  heroCta: string
  heroImage?: string
  heroAlt?: string
  heroPresentation?: 'photo' | 'cutout'
  heroFit?: 'cover' | 'contain'
  facts?: { label: string; value: string }[]
  storyTitle?: string
  storySubtitle?: string
  storyCta?: string
  storyImage?: string
  categories: { id: string; name: string; image?: string }[]
  products: {
    id: string
    name: string
    categoryId: string
    price: number
    compareAtPrice?: number
    badge?: string
    sku: string
    image: string
    description: string
    options?: { label: string; values: string[] }[]
  }[]
}

const APPAREL_SIZES = [{ label: 'Tamanho', values: ['PP', 'P', 'M', 'G', 'GG'] }]
const SHOE_SIZES = [{ label: 'Numeração', values: ['38', '39', '40', '41', '42'] }]

const SHOWCASES: Record<StoreTemplate['id'], ShowcaseSpec> = {
  essencial: {
    brand: 'VÉRTICE',
    announcement: 'NOVA COLEÇÃO OUTONO/INVERNO · ATÉ 6X SEM JUROS · TROCA FÁCIL EM 30 DIAS',
    heroTitle: 'Alfaiataria & Jeans\npara toda a semana',
    heroSubtitle: 'Peças versáteis do escritório ao fim de semana, com grades completas do PP ao GG e envio imediato.',
    heroCta: 'Conferir novidades',
    heroImage: 'photo-1483985988355-763728e1935b',
    heroAlt: 'Editorial de moda feminina com casaco estruturado e sacolas',
    categories: [
      { id: 'fem', name: 'Feminino', image: 'photo-1515886657613-9f3515b0c78f' },
      { id: 'masc', name: 'Masculino', image: 'photo-1551488831-00ddcb6c6bd3' },
      { id: 'jeans', name: 'Jeans', image: 'photo-1542272604-787c3835535d' },
      { id: 'alf', name: 'Alfaiataria', image: 'photo-1539109136881-3be0616acf4b' },
      { id: 'acess', name: 'Bolsas & Óculos', image: 'photo-1584917865442-de89df76afd3' },
    ],
    products: [
      { id: 'ess-1', name: 'Blazer Alfaiataria Estruturado', categoryId: 'alf', price: 279.9, compareAtPrice: 349.9, badge: 'Mais vendido', sku: 'VRT-1042', image: 'photo-1591047139829-d91aecb6caea', description: 'Corte reto com forro acetinado, ombreiras leves e fechamento frontal duplo.', options: APPAREL_SIZES },
      { id: 'ess-2', name: 'Calça Jeans Wide Leg Lavagem Escura', categoryId: 'jeans', price: 189.9, compareAtPrice: 229.9, sku: 'VRT-2089', image: 'photo-1542272604-787c3835535d', description: 'Denim 100% algodão encorpado, cintura alta e barra ampla.', options: [{ label: 'Tamanho', values: ['36', '38', '40', '42', '44'] }] },
      { id: 'ess-3', name: 'Bolsa Tiracolo Couro Estruturado', categoryId: 'acess', price: 239.9, badge: 'Novo', sku: 'VRT-3015', image: 'photo-1584917865442-de89df76afd3', description: 'Alça ajustável, fecho metálico escovado e divisória interna com zíper.' },
      { id: 'ess-4', name: 'Camiseta Algodão Pima Gola Ribana', categoryId: 'masc', price: 99.9, compareAtPrice: 129.9, sku: 'VRT-4011', image: 'photo-1521572163474-6864f9cf17ab', description: 'Malha penteada de toque macio, não torce após a lavagem.', options: APPAREL_SIZES },
    ],
  },
  linha: {
    brand: 'LINHA',
    announcement: 'EDIÇÃO 09 · ALFAIATARIA CONTEMPORÂNEA E ESSENCIAIS DE GUARDA-ROUPA',
    heroTitle: 'Silhuetas limpas,\ntecidos naturais',
    heroSubtitle: 'Linho puro, lã fria e algodão orgânico em modelagens atemporais.',
    heroCta: 'Ver coleção',
    heroImage: 'photo-1490481651871-ab68de25d43d',
    heroAlt: 'Arara editorial com casacos em tons neutros de areia e off-white',
    storyTitle: 'Matéria-prima como ponto de partida',
    storySubtitle: 'Trabalhamos com tecelagens certificadas e acabamentos de camisaria clássica para peças que atravessam estações.',
    storyCta: 'Explorar peças',
    storyImage: 'photo-1539109136881-3be0616acf4b',
    categories: [
      { id: 'casacos', name: 'Casacos' },
      { id: 'camisaria', name: 'Camisaria' },
      { id: 'acessorios', name: 'Acessórios' },
    ],
    products: [
      { id: 'lin-1', name: 'Trench Coat Gabardine Areia', categoryId: 'casacos', price: 589, compareAtPrice: 690, badge: 'Edição 09', sku: 'LN-091', image: 'photo-1539109136881-3be0616acf4b', description: 'Gabardine repelente à água com cinto removível e lapela ampla.', options: APPAREL_SIZES },
      { id: 'lin-2', name: 'Jaqueta Utilitária Sarja Crua', categoryId: 'camisaria', price: 379, sku: 'LN-092', image: 'photo-1591047139829-d91aecb6caea', description: 'Sarja pesada 340 g/m² com bolsos frontais aplicados e botões de corozo.', options: APPAREL_SIZES },
      { id: 'lin-3', name: 'Óculos Acetato Tartaruga', categoryId: 'acessorios', price: 329, sku: 'LN-093', image: 'photo-1511499767150-a48a237f0083', description: 'Acetato italiano polido à mão com lentes de proteção UV400.' },
    ],
  },
  forma: {
    brand: 'FORMA ATELIÊ',
    announcement: 'FEITO NO BRASIL · ALGODÃO, LINHO E CERÂMICA DE SÉRIE CURTA',
    heroTitle: 'Texturas naturais\npara dias solares',
    heroSubtitle: 'Roupas leves, bolsas artesanais e objetos de casa produzidos em pequenos lotes.',
    heroCta: 'Ver novidades',
    heroImage: 'photo-1515886657613-9f3515b0c78f',
    heroAlt: 'Editorial solar com peças leves em tons naturais',
    storyTitle: 'Do desenho no papel à costura final',
    storySubtitle: 'Modelagens pensadas para conforto térmico, tingimento botânico e revisão individual de cada peça antes do envio.',
    storyCta: 'Conhecer acervo',
    storyImage: '/images/oliva-ceramics.webp',
    categories: [
      { id: 'vestuario', name: 'Vestuário' },
      { id: 'bolsas', name: 'Bolsas & Couro' },
      { id: 'casa', name: 'Cerâmica & Casa' },
      { id: 'acessorios', name: 'Óculos & Sol' },
    ],
    products: [
      { id: 'for-1', name: 'Conjunto Linho Lavado Oliva', categoryId: 'vestuario', price: 349.9, badge: 'Novo', sku: 'FRM-201', image: 'photo-1515886657613-9f3515b0c78f', description: 'Linho misto pré-encolhido com caimento fluido e toque fresco.', options: APPAREL_SIZES },
      { id: 'for-2', name: 'Vaso Cerâmica Torneado Raiz', categoryId: 'casa', price: 189.9, compareAtPrice: 229.9, sku: 'FRM-202', image: '/images/oliva-ceramics.webp', description: 'Esmalte mineral acetinado queimado em alta temperatura.' },
      { id: 'for-3', name: 'Bolsa Sela Couro Vegetal', categoryId: 'bolsas', price: 419.9, sku: 'FRM-203', image: 'photo-1548036328-c9fa89d128fa', description: 'Couro de curtimento vegetal com costura pespontada e alça regulável.' },
    ],
  },
  presenca: {
    brand: 'MAISON PRESENÇA',
    announcement: 'COLEÇÃO INVERNO · ALFAIATARIA NOTURNA E COURO LEGÍTIMO',
    heroTitle: 'Inverno\nBordeaux',
    heroSubtitle: 'Cortes arquitetônicos, seda pura e acessórios em couro estruturado.',
    heroCta: 'Explorar coleção',
    heroImage: 'photo-1539109136881-3be0616acf4b',
    heroAlt: 'Editorial de moda de inverno em alfaiataria estruturada',
    storyTitle: 'Alfaiataria construída para permanecer',
    storySubtitle: 'Entretelas moldadas, costuras embutidas e tecidos de gramatura superior selecionados para caimento impecável.',
    storyCta: 'Ver peças-chave',
    storyImage: 'photo-1490481651871-ab68de25d43d',
    categories: [
      { id: 'alfaiataria', name: 'Alfaiataria' },
      { id: 'bolsas', name: 'Marroquinaria' },
      { id: 'relojoaria', name: 'Joias & Relógios' },
    ],
    products: [
      { id: 'pre-1', name: 'Sobretudo Lã Italiana Estruturado', categoryId: 'alfaiataria', price: 890, compareAtPrice: 1090, badge: 'Peça-chave', sku: 'MP-501', image: 'photo-1539109136881-3be0616acf4b', description: 'Lã virgem 80% com forro integral em viscose e botões forrados.', options: [{ label: 'Tamanho', values: ['36', '38', '40', '42'] }] },
      { id: 'pre-2', name: 'Bolsa Estruturada Couro Matelassê', categoryId: 'bolsas', price: 640, sku: 'MP-502', image: 'photo-1584917865442-de89df76afd3', description: 'Ferragens banhadas e alça dupla para uso tiracolo ou mão.' },
      { id: 'pre-3', name: 'Relógio Caixa Slim Couro Preto', categoryId: 'relojoaria', price: 780, sku: 'MP-503', image: 'photo-1523275335684-37898b6baf30', description: 'Movimento quartzo suíço, vidro de safira e resistência 5 ATM.' },
      { id: 'pre-4', name: 'Eau de Parfum Âmbar Intenso 100 ml', categoryId: 'relojoaria', price: 420, compareAtPrice: 490, sku: 'MP-504', image: 'photo-1541643600914-78b084683601', description: 'Notas de bergamota, cedro atlas e âmbar escuro de longa fixação.' },
    ],
  },
  impacto: {
    brand: 'IMPACTO®',
    announcement: 'DROP 04 DISPONÍVEL · DENIM PESADO, CARGO & SNEAKERS · ATÉ 25% OFF',
    heroTitle: 'DENIM &\nSTREET 04',
    heroSubtitle: 'Jaquetas boxy, jeans 14oz, camisetas heavy cotton 280g e tênis urbanos.',
    heroCta: 'COMPRAR O DROP',
    heroImage: 'photo-1551488831-00ddcb6c6bd3',
    heroAlt: 'Editorial urbano de streetwear e jaquetas jeans',
    storyTitle: 'GRAMATURA ALTA, TIRAGEM NUMERADA',
    storySubtitle: 'Malha 280 g/m² pré-lavada e denim selvage desenvolvido para resistir ao uso intenso na rua.',
    storyCta: 'VER CATÁLOGO',
    storyImage: 'photo-1542272604-787c3835535d',
    categories: [
      { id: 'drop', name: 'Drop 04' },
      { id: 'denim', name: 'Jeans 14oz' },
      { id: 'sneakers', name: 'Sneakers' },
    ],
    products: [
      { id: 'imp-1', name: 'Jaqueta Workwear Sarja Pesada', categoryId: 'drop', price: 329.9, compareAtPrice: 439.9, badge: 'Drop 04', sku: 'IMP-041', image: 'photo-1591047139829-d91aecb6caea', description: 'Modelagem boxy com zíper metálico YKK e costura tripla reforçada.', options: APPAREL_SIZES },
      { id: 'imp-2', name: 'Tênis Runner Couro & Mesh', categoryId: 'sneakers', price: 399.9, sku: 'IMP-042', image: 'photo-1595950653106-6c9ebd614d3a', description: 'Entressola em EVA de dupla densidade e solado tratorado de borracha.', options: SHOE_SIZES },
      { id: 'imp-3', name: 'Calça Jeans Carpenter Relaxed', categoryId: 'denim', price: 259.9, compareAtPrice: 319.9, sku: 'IMP-043', image: 'photo-1542272604-787c3835535d', description: 'Denim 14oz sem elastano com bolso lateral utilitário.', options: [{ label: 'Tamanho', values: ['38', '40', '42', '44', '46'] }] },
      { id: 'imp-4', name: 'Camiseta Heavyweight Boxy Off-White', categoryId: 'drop', price: 139.9, badge: 'Novo', sku: 'IMP-044', image: 'photo-1521572163474-6864f9cf17ab', description: 'Algodão 280 g/m² com gola canelada de 3 cm.', options: APPAREL_SIZES },
    ],
  },
  horizonte: {
    brand: 'CASA HORIZONTE',
    announcement: 'ESPECIAL CASA & ILUMINAÇÃO · PARCELE EM ATÉ 6X SEM JUROS · ENTREGA SEGURA',
    heroTitle: 'Design funcional\npara cada ambiente',
    heroSubtitle: 'Iluminação, cerâmica autoral e mobiliário compacto com acabamento em madeira e linho.',
    heroCta: 'Explorar ambientes',
    heroImage: 'photo-1616486338812-3dadae4b4ace',
    heroAlt: 'Sala de estar iluminada com sofá claro, madeira natural e objetos de design',
    storyTitle: 'Escolhas duráveis para a rotina em casa',
    storySubtitle: 'Peças de fácil manutenção desenhadas para salas, varandas e mesas de jantar reais, com embalagem reforçada de transporte.',
    storyCta: 'Ver linha casa',
    storyImage: 'photo-1578749556568-bc2c40e68b61',
    categories: [
      { id: 'iluminacao', name: 'Iluminação' },
      { id: 'mesa', name: 'Mesa & Cerâmica' },
      { id: 'sala', name: 'Sala & Objetos' },
    ],
    products: [
      { id: 'hor-1', name: 'Luminária de Mesa Cúpula Latão', categoryId: 'iluminacao', price: 389.9, compareAtPrice: 459.9, badge: 'Destaque', sku: 'CH-101', image: 'photo-1513506003901-1e6a229e2d15', description: 'Estrutura em metal escovado com luz difusa quente bivolt (E27).' },
      { id: 'hor-2', name: 'Conjunto Cerâmica Artesanal 4 Peças', categoryId: 'mesa', price: 249.9, sku: 'CH-102', image: 'photo-1578749556568-bc2c40e68b61', description: 'Argila grés esmaltada à mão; vai ao micro-ondas e lava-louças.' },
      { id: 'hor-3', name: 'Vaso Escultural Terracota Fosco', categoryId: 'sala', price: 169.9, compareAtPrice: 199.9, sku: 'CH-103', image: '/images/oliva-ceramics.webp', description: 'Acabamento mineral poroso ideal para arranjos secos ou naturais.' },
      { id: 'hor-4', name: 'Relógio Silencioso Minimal Areia', categoryId: 'sala', price: 219.9, badge: 'Novo', sku: 'CH-104', image: 'photo-1523275335684-37898b6baf30', description: 'Mecanismo contínuo sem ruído com caixa em alumínio anodizado.' },
    ],
  },
  pulso: {
    brand: 'PULSO PERFORMANCE',
    announcement: 'TEMPORADA DE CORRIDA & TREINO · ENVIO EM ATÉ 24H ÚTEIS · ATÉ 6X SEM JUROS',
    heroTitle: 'Performance\nem movimento',
    heroSubtitle: 'Calçados de rodagem, acessórios térmicos e equipamentos leves para treino diário.',
    heroCta: 'Ver equipamentos',
    heroImage: '/images/templates/movimento-pulso.webp',
    heroAlt: 'Composição de campanha Pulso em estúdio',
    heroPresentation: 'cutout',
    heroFit: 'contain',
    storyTitle: 'Testado em treinos longos e rotina urbana',
    storySubtitle: 'Materiais respiráveis, amortecimento responsivo e hidratação térmica para acompanhar qualquer ritmo.',
    storyCta: 'Conferir linha',
    categories: [
      { id: 'corrida', name: 'Corrida' },
      { id: 'treino', name: 'Treino' },
      { id: 'acessorios', name: 'Acessórios' },
    ],
    products: [
      { id: 'pul-1', name: 'Tênis Carbon Pace Vermelho', categoryId: 'corrida', price: 499.9, compareAtPrice: 599.9, badge: 'Mais vendido', sku: 'PLS-01', image: 'photo-1542291026-7eec264c27ff', description: 'Cabedal em malha respirável de peça única e retorno elevado de energia.', options: SHOE_SIZES },
      { id: 'pul-2', name: 'Fone Wireless Sport ANC', categoryId: 'acessorios', price: 379.9, sku: 'PLS-02', image: 'photo-1505740420928-5e560c06d30e', description: 'Resistência ao suor IPX5, 36h de bateria e encaixe firme.' },
      { id: 'pul-3', name: 'Mochila Impermeável Commuter 22L', categoryId: 'treino', price: 289.9, compareAtPrice: 339.9, sku: 'PLS-03', image: 'photo-1548036328-c9fa89d128fa', description: 'Divisória ventilada para calçado e compartimento acolchoado 16".' },
      { id: 'pul-4', name: 'Cronógrafo Esportivo 5 ATM', categoryId: 'acessorios', price: 429.9, badge: 'Novo', sku: 'PLS-04', image: 'photo-1523275335684-37898b6baf30', description: 'Caixa leve resistente a impactos e pulseira intercambiável.' },
    ],
  },
  ambar: {
    brand: 'BOTICA ÂMBAR',
    heroTitle: 'Botânica &\nperfumaria autoral',
    heroSubtitle: 'Sabonetes vegetais, séruns concentrados e fragrâncias formuladas com óleos essenciais puros.',
    heroCta: 'Conhecer fórmulas',
    heroImage: '/images/templates/movimento-ambar.webp',
    heroAlt: 'Frascos âmbar e cerâmica em luz quente de estúdio',
    heroPresentation: 'cutout',
    heroFit: 'contain',
    storyTitle: 'Ingredientes rastreados e frascos recarregáveis',
    storySubtitle: 'Vidro âmbar com proteção UV natural para preservar ativos botânicos sem conservantes sintéticos desnecessários.',
    storyCta: 'Ver cuidados',
    storyImage: 'photo-1556228578-0d85b1a4d571',
    categories: [
      { id: 'perfumaria', name: 'Perfumaria' },
      { id: 'rosto', name: 'Rosto & Séruns' },
      { id: 'casa', name: 'Casa & Rituais' },
    ],
    products: [
      { id: 'amb-1', name: 'Eau de Parfum Cedro & Figo 75 ml', categoryId: 'perfumaria', price: 269.9, badge: 'Clássico', sku: 'AMB-11', image: 'photo-1541643600914-78b084683601', description: 'Saída fresca de folhas de figo sobre fundo amadeirado de cedro e vetiver.' },
      { id: 'amb-2', name: 'Sérum Facial Niacinamida 10% + Zinco', categoryId: 'rosto', price: 139.9, compareAtPrice: 169.9, sku: 'AMB-12', image: 'photo-1556228578-0d85b1a4d571', description: 'Textura aquosa de rápida absorção para uniformizar textura e luminosidade.' },
      { id: 'amb-3', name: 'Bandeja & Difusor Cerâmica Artesanal', categoryId: 'casa', price: 199.9, sku: 'AMB-13', image: 'photo-1578749556568-bc2c40e68b61', description: 'Peça em grés natural acompanhada de varetas de fibra de algodão.' },
      { id: 'amb-4', name: 'Kit Rotina Essencial 3 Etapas', categoryId: 'rosto', price: 299.9, compareAtPrice: 359.9, badge: '-17%', sku: 'AMB-14', image: 'photo-1596462502278-27bfdc403348', description: 'Limpeza suave, hidratação reparadora e óleo antioxidante noturno.' },
    ],
  },
  aurora: {
    brand: 'AURORA BEAUTY',
    announcement: 'SEMANA DE BELEZA · KITS COM ATÉ 20% OFF · BRINDE NAS COMPRAS DO SITE',
    heroTitle: 'Pele luminosa\ntodos os dias',
    heroSubtitle: 'Skincare diário, proteção solar invisível e maquiagem multifuncional dermatologicamente testada.',
    heroCta: 'Comprar favoritos',
    heroImage: '/images/templates/movimento-aurora.webp',
    heroAlt: 'Frascos coloridos em composição solar de estúdio',
    heroPresentation: 'cutout',
    heroFit: 'contain',
    storyTitle: 'Fórmulas clínicas com textura sensorial leve',
    storySubtitle: 'Desenvolvidas para o clima brasileiro: toque seco, zero resíduo branco e ativos em concentração eficaz.',
    storyCta: 'Ver skincare',
    storyImage: 'photo-1596462502278-27bfdc403348',
    categories: [
      { id: 'skincare', name: 'Skincare' },
      { id: 'maquiagem', name: 'Maquiagem' },
      { id: 'frag', name: 'Fragrâncias' },
    ],
    products: [
      { id: 'aur-1', name: 'Gel Hidratante Vitamina C 15%', categoryId: 'skincare', price: 149.9, compareAtPrice: 179.9, badge: 'Best-seller', sku: 'AUR-01', image: 'photo-1556228578-0d85b1a4d571', description: 'Antioxidante diurno estabilizado com ácido ferúlico e vitamina E.' },
      { id: 'aur-2', name: 'Paleta Multifuncional Iluminadora', categoryId: 'maquiagem', price: 169.9, badge: 'Novo', sku: 'AUR-02', image: 'photo-1596462502278-27bfdc403348', description: 'Pigmentos micronizados para olhos, maçãs do rosto e têmporas.' },
      { id: 'aur-3', name: 'Colônia Cítrica Flor de Laranjeira', categoryId: 'frag', price: 189.9, compareAtPrice: 219.9, sku: 'AUR-03', image: 'photo-1541643600914-78b084683601', description: 'Frescor luminoso de bergamota siciliana, néroli e almíscar branco.' },
      { id: 'aur-4', name: 'Óculos Solares Rosa Translúcido', categoryId: 'maquiagem', price: 219.9, sku: 'AUR-04', image: 'photo-1511499767150-a48a237f0083', description: 'Armação leve em acetato com proteção UV400 integral.' },
    ],
  },
  prisma: {
    brand: 'PRISMA TECH',
    heroTitle: 'Mobilidade elétrica\nSérie S2',
    heroSubtitle: 'Chassi em alumínio aeroespacial dobrável em 3 segundos, freio regenerativo duplo e painel LED integrado.',
    heroCta: 'Ver linha completa',
    heroImage: '/images/templates/movimento-prisma-tecnico.webp',
    heroAlt: 'Patinete elétrico verde-petróleo visto de perfil',
    heroPresentation: 'cutout',
    heroFit: 'contain',
    facts: [
      { label: 'Autonomia', value: '38 km' },
      { label: 'Peso líquido', value: '13,2 kg' },
      { label: 'Potência', value: '500 W' },
    ],
    categories: [
      { id: 'mobilidade', name: 'Mobilidade' },
      { id: 'audio', name: 'Áudio Studio' },
      { id: 'foto', name: 'Imagem & Óptica' },
    ],
    products: [
      { id: 'pri-1', name: 'Patinete Elétrico Prisma S2 Pro', categoryId: 'mobilidade', price: 2890, compareAtPrice: 3290, badge: 'Lançamento', sku: 'PRS-S2', image: '/images/templates/movimento-prisma-tecnico.webp', description: 'Pneus 10" antifuro, bateria removível bivolt e iluminação frontal de longo alcance.' },
      { id: 'pri-2', name: 'Headphone Studio Cancelamento Ativo', categoryId: 'audio', price: 949, compareAtPrice: 1099, sku: 'PRS-H1', image: 'photo-1505740420928-5e560c06d30e', description: 'Drivers de 40 mm em titânio, 45h de autonomia e conexão multiponto.' },
      { id: 'pri-3', name: 'Câmera Compacta Rangefinder 35mm', categoryId: 'foto', price: 1690, sku: 'PRS-C3', image: 'photo-1526170375885-4d8ecf77b99f', description: 'Lente f/2.0 luminosa, corpo em magnésio selado e obturador silencioso.' },
      { id: 'pri-4', name: 'Smartwatch Titanium GPS Safira', categoryId: 'mobilidade', price: 1290, badge: 'Novo', sku: 'PRS-W4', image: 'photo-1523275335684-37898b6baf30', description: 'GPS de dupla frequência, monitor cardíaco óptico e tela AMOLED.' },
    ],
  },
  vetor: {
    brand: 'VETOR CALÇADOS',
    announcement: 'LOJA OFICIAL · NUMERAÇÃO DO 34 AO 44 · PRIMEIRA TROCA DE TAMANHO SEM CUSTO',
    heroTitle: 'Engenharia de\namortecimento diário',
    heroSubtitle: 'Solados em espuma de nitrogênio e cabedal em malha técnica para corrida e uso urbano.',
    heroCta: 'Ver lançamentos',
    heroImage: '/images/templates/movimento-vetor.webp',
    heroAlt: 'Três tênis esportivos urbanos em estúdio',
    heroPresentation: 'cutout',
    heroFit: 'contain',
    categories: [
      { id: 'corrida', name: 'Tênis de Corrida' },
      { id: 'casual', name: 'Casual & Urbano' },
      { id: 'mochilas', name: 'Bolsas & Mochilas' },
      { id: 'acessorios', name: 'Óculos & Relógios' },
    ],
    products: [
      { id: 'vet-1', name: 'Tênis Vetor Nitro Knit Grafite', categoryId: 'corrida', price: 449.9, compareAtPrice: 549.9, badge: '-18%', sku: 'VTR-801', image: '/images/templates/movimento-vetor.webp', description: 'Drop de 8 mm, placa estabilizadora e tecido respirável sem costuras.', options: SHOE_SIZES },
      { id: 'vet-2', name: 'Tênis Speed Runner Vermelho', categoryId: 'corrida', price: 389.9, badge: 'Mais vendido', sku: 'VTR-802', image: 'photo-1542291026-7eec264c27ff', description: 'Leveza extrema (218 g no tam. 40) para treinos de velocidade e provas.', options: SHOE_SIZES },
      { id: 'vet-3', name: 'Sneaker Couro Low-Top Branco', categoryId: 'casual', price: 329.9, compareAtPrice: 379.9, sku: 'VTR-803', image: 'photo-1595950653106-6c9ebd614d3a', description: 'Couro macio com palmilha anatômica em espuma de memória.', options: SHOE_SIZES },
      { id: 'vet-4', name: 'Bolsa Carteiro Couro Granulado', categoryId: 'mochilas', price: 359.9, sku: 'VTR-804', image: 'photo-1548036328-c9fa89d128fa', description: 'Acabamento resistente à água com divisórias organizadoras internas.' },
      { id: 'vet-5', name: 'Óculos Esportivo Lente Polarizada', categoryId: 'acessorios', price: 219.9, sku: 'VTR-805', image: 'photo-1511499767150-a48a237f0083', description: 'Apoio nasal antiderrapante e proteção solar UV400.' },
      { id: 'vet-6', name: 'Relógio Cronógrafo Aço Escovado', categoryId: 'acessorios', price: 479.9, compareAtPrice: 559.9, sku: 'VTR-806', image: 'photo-1523275335684-37898b6baf30', description: 'Mostrador de alta legibilidade e resistência à água 50 metros.' },
    ],
  },
  eon: {
    brand: 'ÉON HOROLOGIE',
    heroTitle: 'Alta relojoaria &\nmarroquinaria',
    heroSubtitle: 'Séries numeradas em aço 316L, cristal de safira antirreflexo e couro de curtimento tradicional.',
    heroCta: 'Explorar acervo',
    heroImage: '/images/templates/movimento-eon.webp',
    heroAlt: 'Relógio dourado, frasco lapidado e carteira de couro sobre fundo escuro',
    heroPresentation: 'cutout',
    heroFit: 'contain',
    storyTitle: 'Precisão mecânica e materiais nobres',
    storySubtitle: 'Cada peça acompanha estojo rígido de guarda, número individual de série e manual técnico detalhado.',
    storyCta: 'Ver relógios',
    storyImage: 'photo-1523275335684-37898b6baf30',
    categories: [
      { id: 'relogios', name: 'Relógios' },
      { id: 'couro', name: 'Couro' },
      { id: 'parfum', name: 'Alta Perfumaria' },
    ],
    products: [
      { id: 'eon-1', name: 'Cronógrafo Automático Calibre 01', categoryId: 'relogios', price: 1890, compareAtPrice: 2190, badge: 'Numerado', sku: 'EON-001', image: 'photo-1523275335684-37898b6baf30', description: 'Reserva de marcha de 42 horas, fundo transparente em safira e pulseira em couro italiano.' },
      { id: 'eon-2', name: 'Extrait de Parfum Oud & Âmbar 100 ml', categoryId: 'parfum', price: 690, sku: 'EON-002', image: 'photo-1541643600914-78b084683601', description: 'Concentração de 25% em frasco de cristal facetado com tampa magnética.' },
      { id: 'eon-3', name: 'Pasta Executiva Couro Plena Flor', categoryId: 'couro', price: 1240, compareAtPrice: 1450, sku: 'EON-003', image: 'photo-1548036328-c9fa89d128fa', description: 'Costura de selaria encerada e ferragens em latão maciço escovado.' },
      { id: 'eon-4', name: 'Óculos Armação Acetato & Titânio', categoryId: 'couro', price: 780, badge: 'Exclusivo', sku: 'EON-004', image: 'photo-1511499767150-a48a237f0083', description: 'Hastes ultraleves em titânio japonês com ponte anatômica.' },
    ],
  },
}

/**
 * Rich, consolidated retail showcase used ONLY in template gallery cards and previews.
 * Never copied into a merchant's real draft (`createMakerDraft`), so new stores start clean.
 */
export function templateShowcase(
  id: StoreTemplate['id'],
  customName?: string,
): LayoutConfig {
  const preset = getStoreTemplate(id)
  const spec = SHOWCASES[id]
  const storeName =
    customName && !['Sua marca', 'Minha loja'].includes(customName.trim())
      ? customName.trim()
      : spec.brand
  const categories: StoreCategory[] = spec.categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: slugify(cat.name),
    description: '',
    featured: true,
    image: cat.image,
  }))
  const products: StoreProduct[] = spec.products.map((prod) => ({
    ...prod,
    slug: slugify(prod.name),
    stock: 12,
    featured: true,
  }))
  const components = templateSections(storeName, id).map((section) => {
    if (section.type === 'announcement' && spec.announcement) {
      return { ...section, title: spec.announcement }
    }
    if (section.type === 'hero') {
      return {
        ...section,
        title: spec.heroTitle,
        subtitle: spec.heroSubtitle,
        ctaText: spec.heroCta,
        imageUrl: spec.heroImage,
        imageAlt: spec.heroAlt || spec.heroTitle.replace(/\n/g, ' '),
        imagePresentation: spec.heroPresentation || 'photo',
        imageFit: spec.heroFit || 'cover',
        facts: spec.facts,
        productIds: products.slice(0, 3).map((item) => item.id),
      }
    }
    if (section.type === 'editorial-banner' && spec.storyTitle) {
      return {
        ...section,
        title: spec.storyTitle,
        subtitle: spec.storySubtitle || section.subtitle,
        ctaText: spec.storyCta || 'Ver produtos',
        imageUrl: spec.storyImage,
        imageAlt: spec.storyTitle,
      }
    }
    if (section.type === 'product-detail') {
      return {
        ...section,
        productId: products[0]?.id,
      }
    }
    return section
  })
  return {
    version: 1,
    business: 'loja',
    template: id,
    name: storeName,
    description: spec.heroSubtitle,
    accent: preset.accent,
    branding: {},
    categories,
    products,
    components,
    settings: {
      ...defaultSettings,
      slug: slugify(storeName),
      maxInstallments: 6,
      freeShippingThreshold: 299,
      supportEmail: '',
      whatsapp: '',
      published: false,
      publishedAt: undefined,
    },
  }
}
