// The demo store's catalog: categories, 24 products with stock, and the orders that fill the dashboard.
// Images are drawn by generate-images.mjs and served by the frontend from /images/demo/.

export const store = {
  name: 'Casa Brisa',
  slug: 'casa-brisa',
  shippingFee: 18.9,
  deliveryInstructions: 'Envio em até 2 dias úteis, com rastreio por e-mail.',
}

export const categories = [
  { name: 'Casa', slug: 'casa', position: 0 },
  { name: 'Cozinha', slug: 'cozinha', position: 1 },
  { name: 'Acessórios', slug: 'acessorios', position: 2 },
  { name: 'Bem-estar', slug: 'bem-estar', position: 3 },
]

const palette = (bg1, bg2, main, dark, light, accent = dark) => ({ bg1, bg2, main, dark, light, accent })

export const products = [
  { sku: 'BRISA-001', name: 'Caneca Cerâmica Terra', category: 'cozinha', price: 79.9, stock: 40, shape: 'mug', image: 'caneca-terra.svg', colors: palette('#f6ede4', '#ead7c5', '#b8664a', '#6e3424', '#e8b9a2'), description: 'Cerâmica esmaltada à mão, 320 ml. Vai ao micro-ondas e à lava-louças.' },
  { sku: 'BRISA-002', name: 'Vela Aromática Alecrim', category: 'casa', price: 59.9, stock: 55, shape: 'candle', image: 'vela-alecrim.svg', colors: palette('#eef1e8', '#d8e0cc', '#f3efe4', '#59684a', '#9fb38a'), description: 'Cera vegetal com óleo essencial de alecrim. Cerca de 40 horas de queima.' },
  { sku: 'BRISA-003', name: 'Caderno Linho A5', category: 'acessorios', price: 49.9, stock: 70, shape: 'notebook', image: 'caderno-linho.svg', colors: palette('#eceff3', '#d6dce6', '#3f5a7a', '#1f2f44', '#e6ebf2', '#d9a441'), description: 'Capa em linho, 160 páginas pontilhadas em papel pólen 90 g.' },
  { sku: 'BRISA-004', name: 'Ecobag Algodão Cru', category: 'acessorios', price: 39.9, stock: 90, shape: 'tote', image: 'ecobag-algodao.svg', colors: palette('#f5f1e8', '#e7dfcd', '#e9dfc8', '#7b6a4c', '#f8f4ea', '#c4553b'), description: 'Algodão cru 100%, alças reforçadas e bolso interno.' },
  { sku: 'BRISA-005', name: 'Vaso Concreto Mini', category: 'casa', price: 69.9, stock: 32, shape: 'pot', image: 'vaso-concreto.svg', colors: palette('#eef0ee', '#d9dedb', '#a7aeab', '#5e6663', '#cdd3d0'), description: 'Concreto aparente com furo de drenagem. 12 cm de altura.' },
  { sku: 'BRISA-006', name: 'Luminária Cúpula Nuvem', category: 'casa', price: 249, stock: 14, shape: 'lamp', image: 'luminaria-cupula.svg', colors: palette('#f3eee8', '#e2d6c9', '#efe6d8', '#5d4a3a', '#fff6e2'), description: 'Cúpula em tecido e base em madeira. Bivolt, lâmpada E27.' },
  { sku: 'BRISA-007', name: 'Relógio Minimal Areia', category: 'acessorios', price: 329, stock: 12, shape: 'watch', image: 'relogio-areia.svg', colors: palette('#f1ece4', '#ded2c2', '#c9b79c', '#3b332a', '#f8f4ee'), description: 'Caixa de 38 mm em aço, pulseira de couro e resistência à água 5 ATM.' },
  { sku: 'BRISA-008', name: 'Fone Over-ear Neblina', category: 'acessorios', price: 459, stock: 9, shape: 'headphones', image: 'fone-neblina.svg', colors: palette('#e9ecef', '#cfd6dd', '#8796a5', '#2c3640', '#dfe5ea'), description: 'Bluetooth 5.3, 40 horas de bateria e almofadas em espuma viscoelástica.' },
  { sku: 'BRISA-009', name: 'Óculos de Sol Âmbar', category: 'acessorios', price: 189, stock: 22, shape: 'sunglasses', image: 'oculos-ambar.svg', colors: palette('#fbf1e3', '#f1d9b8', '#c8822f', '#3a2412', '#f3c78f'), description: 'Armação em acetato e lentes com proteção UV400.' },
  { sku: 'BRISA-010', name: 'Mochila Urbana Musgo', category: 'acessorios', price: 299, stock: 18, shape: 'backpack', image: 'mochila-musgo.svg', colors: palette('#edf0e9', '#d6ddcc', '#6b7a4f', '#353f24', '#a7b58a'), description: 'Lona encerada, compartimento para notebook de 15" e fundo impermeável.' },
  { sku: 'BRISA-011', name: 'Garrafa Térmica 500 ml', category: 'cozinha', price: 119, stock: 48, shape: 'bottle', image: 'garrafa-termica.svg', colors: palette('#e8f1f1', '#cfe2e1', '#3f8c88', '#1d4644', '#bfe0de'), description: 'Aço inox de parede dupla: 12 h quente, 24 h gelado.' },
  { sku: 'BRISA-012', name: 'Banqueta Madeira Clara', category: 'casa', price: 389, stock: 7, shape: 'stool', image: 'banqueta-madeira.svg', colors: palette('#f5efe6', '#e6d9c6', '#d8b98c', '#8a6a42', '#efdcc0'), description: 'Pinus de reflorestamento com acabamento em verniz à base de água. 45 cm.' },
  { sku: 'BRISA-013', name: 'Prato Raso Esmaltado', category: 'cozinha', price: 64.9, stock: 60, shape: 'plate', image: 'prato-esmaltado.svg', colors: palette('#eef2f1', '#d7e1df', '#f4f1ea', '#4d6b66', '#a9c4bf'), description: 'Cerâmica de alta temperatura, 27 cm. Borda reativa em verde-água, vai à lava-louças.' },
  { sku: 'BRISA-014', name: 'Bule de Ferro Fundido', category: 'cozinha', price: 279, stock: 11, shape: 'teapot', image: 'bule-ferro.svg', colors: palette('#eeece9', '#d9d4cd', '#3d3a37', '#1f1d1b', '#7a746c'), description: 'Ferro fundido esmaltado por dentro, infusor de inox e capacidade de 800 ml.' },
  { sku: 'BRISA-015', name: 'Tábua de Corte Freijó', category: 'cozinha', price: 139, stock: 26, shape: 'board', image: 'tabua-freijo.svg', colors: palette('#f6efe5', '#e8d8c1', '#b98a55', '#6e4b26', '#d6b282'), description: 'Madeira maciça de freijó com canaleta para líquidos. 40 x 25 cm.' },
  { sku: 'BRISA-016', name: 'Jarra de Vidro Canelada', category: 'cozinha', price: 89.9, stock: 34, shape: 'pitcher', image: 'jarra-canelada.svg', colors: palette('#eaf2f4', '#d2e3e8', '#bcdbe3', '#3f6f7c', '#f2fafc'), description: 'Vidro soprado canelado, 1,2 litro, com bico que não pinga.' },
  { sku: 'BRISA-017', name: 'Manta de Tricô Aveia', category: 'casa', price: 219, stock: 15, shape: 'blanket', image: 'manta-trico.svg', colors: palette('#f5f0e8', '#e7ddcf', '#d9c9b0', '#8a7659', '#efe5d6'), description: 'Tricô de algodão com fio grosso, 1,30 x 1,70 m. Lavável na máquina.' },
  { sku: 'BRISA-018', name: 'Almofada Linho Terracota', category: 'casa', price: 99.9, stock: 38, shape: 'pillow', image: 'almofada-terracota.svg', colors: palette('#f7ede6', '#ecd6c8', '#c46a45', '#7a3a22', '#e7a587'), description: 'Capa de linho lavado com zíper invisível e enchimento de fibra. 45 x 45 cm.' },
  { sku: 'BRISA-019', name: 'Espelho Redondo Latão', category: 'casa', price: 349, stock: 8, shape: 'mirror', image: 'espelho-latao.svg', colors: palette('#f3efe7', '#e3dccd', '#c9a55a', '#7d6431', '#e6eef0'), description: 'Moldura fina em latão escovado, 60 cm de diâmetro, com alça de couro.' },
  { sku: 'BRISA-020', name: 'Difusor de Varetas Lavanda', category: 'bem-estar', price: 74.9, stock: 52, shape: 'diffuser', image: 'difusor-lavanda.svg', colors: palette('#f1eef6', '#ddd5ea', '#b9a8d6', '#4f4168', '#e8e1f3'), description: 'Óleo essencial de lavanda em base sem álcool. 250 ml, dura cerca de 2 meses.' },
  { sku: 'BRISA-021', name: 'Sabonete Artesanal Argila', category: 'bem-estar', price: 29.9, stock: 120, shape: 'soap', image: 'sabonete-argila.svg', colors: palette('#f4efe9', '#e6dacb', '#d7b9a0', '#7b5a43', '#f1e3d5'), description: 'Feito a frio com óleos vegetais e argila rosa. Barra de 110 g.' },
  { sku: 'BRISA-022', name: 'Toalha de Banho Waffle', category: 'bem-estar', price: 129, stock: 44, shape: 'towel', image: 'toalha-waffle.svg', colors: palette('#eef2ef', '#d8e2db', '#e9efe9', '#5f7566', '#b8c9bd'), description: 'Algodão egípcio em trama waffle que seca rápido. 70 x 140 cm.' },
  { sku: 'BRISA-023', name: 'Carteira Couro Caramelo', category: 'acessorios', price: 159, stock: 29, shape: 'wallet', image: 'carteira-caramelo.svg', colors: palette('#f6eee3', '#ead8c0', '#b5733a', '#6a3d17', '#e0a86f'), description: 'Couro curtido ao vegetal, 6 compartimentos para cartões e costura à mão.' },
  { sku: 'BRISA-024', name: 'Boné Sarja Oliva', category: 'acessorios', price: 89.9, stock: 36, shape: 'cap', image: 'bone-oliva.svg', colors: palette('#eff1ea', '#dbe0cf', '#6f7a4c', '#3a4225', '#b2bc8d'), description: 'Sarja de algodão lavada, aba curva e regulagem em fivela de metal.' },
]

/**
 * Orders by a demo buyer, by SKU and quantity, and the status each one is taken to by the seller.
 * PENDING orders keep their stock reserved until they expire (ORDER_RESERVATION_TTL_MINUTES).
 */
export const orders = [
  { items: [['BRISA-001', 2], ['BRISA-011', 1]], status: 'DELIVERED' },
  { items: [['BRISA-007', 1]], status: 'DELIVERED' },
  { items: [['BRISA-008', 1], ['BRISA-003', 2]], status: 'DELIVERED' },
  { items: [['BRISA-006', 1], ['BRISA-002', 3]], status: 'SHIPPED' },
  { items: [['BRISA-010', 1]], status: 'SHIPPED' },
  { items: [['BRISA-012', 2]], status: 'PAID' },
  { items: [['BRISA-009', 1], ['BRISA-004', 2]], status: 'PAID' },
  { items: [['BRISA-005', 3]], status: 'PAID' },
  { items: [['BRISA-002', 2], ['BRISA-001', 1]], status: 'PENDING' },
  { items: [['BRISA-011', 2]], status: 'CANCELED' },
  { items: [['BRISA-014', 1], ['BRISA-016', 1]], status: 'DELIVERED' },
  { items: [['BRISA-019', 1]], status: 'DELIVERED' },
  { items: [['BRISA-017', 1], ['BRISA-018', 2]], status: 'SHIPPED' },
  { items: [['BRISA-021', 4], ['BRISA-022', 2]], status: 'PAID' },
  { items: [['BRISA-023', 1], ['BRISA-024', 1]], status: 'PAID' },
  { items: [['BRISA-013', 6], ['BRISA-015', 1]], status: 'PAID' },
  { items: [['BRISA-020', 2]], status: 'PENDING' },
]
