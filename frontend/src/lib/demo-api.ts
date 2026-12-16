/**
 * Modo demonstração — só em desenvolvimento (`npm run dev`).
 *
 * Um botão no login entra numa conta fictícia e, a partir daí, as chamadas a `/api/*` são respondidas
 * aqui, no próprio navegador, com dados de exemplo guardados no localStorage. Serve para ver e testar as
 * telas logadas (Painel, catálogo, Maker, vitrine) sem backend. Nada disso entra no build de produção:
 * `main.tsx` só chama `installDemoApi` atrás de `import.meta.env.DEV`, e o Vite descarta o módulo.
 */
import type { Category, Inventory, Layout, Order, Product, Store } from './types'
import { LEGAL_VERSIONS } from './legal-versions'

const FLAG_KEY = 'syndetis.demo'
const STATE_KEY = 'syndetis.demo.state.v1'
export const DEMO_EMAIL = 'lojista.demo@syndetis.test'

interface DemoState {
  store: Store | null
  products: Product[]
  categories: Category[]
  stock: Record<string, number>
  orders: Order[]
  draft: { config: Layout | Record<string, never>; version: number }
  published: Layout | null
  uploads: number
}

const image = (name: string) => `/images/demo/${name}.svg`
const product = (id: string, name: string, price: number, file: string, categoryId: string, description: string): Product => ({
  id, name, price, sku: id.toUpperCase(), imageUrl: image(file), categoryId, active: true, description,
})

function seed(): DemoState {
  const products = [
    product('vaso-concreto', 'Vaso de concreto', 89.9, 'vaso-concreto', 'casa', 'Vaso artesanal em concreto aparente.'),
    product('caneca-terra', 'Caneca Terra', 54.9, 'caneca-terra', 'cozinha', 'Caneca de cerâmica esmaltada, 300 ml.'),
    product('luminaria-cupula', 'Luminária Cúpula', 239, 'luminaria-cupula', 'casa', 'Luminária de mesa com cúpula de linho.'),
    product('manta-trico', 'Manta de tricô', 189.9, 'manta-trico', 'casa', 'Manta em algodão, 1,2 x 1,6 m.'),
    product('bule-ferro', 'Bule de ferro', 159, 'bule-ferro', 'cozinha', 'Bule de ferro fundido, 800 ml.'),
    product('vela-alecrim', 'Vela de alecrim', 39.9, 'vela-alecrim', 'bem-estar', 'Vela de cera vegetal com óleo de alecrim.'),
    product('sabonete-argila', 'Sabonete de argila', 24.9, 'sabonete-argila', 'bem-estar', 'Sabonete natural com argila verde.'),
    product('tabua-freijo', 'Tábua de freijó', 119, 'tabua-freijo', 'cozinha', 'Tábua de madeira maciça para servir.'),
  ]
  const day = (offset: number) => new Date(Date.now() - offset * 86400000).toISOString()
  const order = (id: string, status: Order['status'], days: number, items: [Product, number][]): Order => {
    const lines = items.map(([item, quantity]) => ({ productId: item.id, productName: item.name, quantity, unitPrice: item.price, lineTotal: +(item.price * quantity).toFixed(2) }))
    const subtotal = +lines.reduce((sum, line) => sum + line.lineTotal, 0).toFixed(2)
    return {
      id, storeId: 'demo-store', status, subtotal, shipping: 12, total: +(subtotal + 12).toFixed(2),
      createdAt: day(days), expiresAt: day(days - 1), deliveryAddress: 'Rua das Flores, 120 — São Paulo/SP',
      deliveryInstructions: 'Deixar na portaria.', paymentReviewRequired: false, items: lines,
      purchaseCode: status === 'PENDING' ? null : `${id.slice(-4).toUpperCase()}-DEMO`,
    }
  }
  return {
    store: {
      id: 'demo-store', name: 'Ateliê Aurora', slug: 'atelie-aurora', status: 'ACTIVE', shippingFee: 12,
      deliveryInstructions: 'Entregas de segunda a sexta.', ownerVerified: false,
    },
    products,
    categories: [
      { id: 'casa', name: 'Casa', slug: 'casa', position: 0 },
      { id: 'cozinha', name: 'Cozinha', slug: 'cozinha', position: 1 },
      { id: 'bem-estar', name: 'Bem-estar', slug: 'bem-estar', position: 2 },
    ],
    stock: Object.fromEntries(products.map((item, index) => [item.id, [12, 30, 4, 7, 9, 40, 55, 0][index]])),
    orders: [
      order('a41c9e02-7d1b-4c2a-9f10-000000000001', 'PAID', 0, [[products[0], 1], [products[5], 2]]),
      order('b7e2d915-3a4c-4e8b-8a21-000000000002', 'PENDING', 1, [[products[2], 1]]),
      order('c93f0a27-5b6d-4f9c-9b32-000000000003', 'SHIPPED', 3, [[products[1], 2]]),
      order('d1a8b346-6c7e-4a0d-8c43-000000000004', 'DELIVERED', 6, [[products[3], 1], [products[6], 3]]),
      order('e5c4d758-8e9f-4b1e-9d54-000000000005', 'CANCELED', 9, [[products[4], 1]]),
    ],
    draft: { config: {}, version: 1 },
    published: null,
    uploads: 0,
  }
}

function load(): DemoState {
  try {
    const stored = localStorage.getItem(STATE_KEY)
    if (stored) return JSON.parse(stored) as DemoState
  } catch { /* fresh seed below */ }
  return seed()
}
function save(state: DemoState) {
  try { localStorage.setItem(STATE_KEY, JSON.stringify(state)) } catch { /* memory only */ }
}

export const isDemoActive = () => {
  try { return localStorage.getItem(FLAG_KEY) === '1' } catch { return false }
}
export function startDemo() {
  try { localStorage.setItem(FLAG_KEY, '1') } catch { /* the mock stays off */ }
}
export function resetDemoData() {
  try { localStorage.removeItem(STATE_KEY) } catch { /* nothing kept */ }
}

function base64url(value: string) {
  return btoa(unescape(encodeURIComponent(value))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function tokens() {
  const claims = { sub: 'demo-seller', email: DEMO_EMAIL, role: 'SELLER', exp: Math.floor(Date.now() / 1000) + 3600, doc_verified: false }
  return { accessToken: `demo.${base64url(JSON.stringify(claims))}.demo`, refreshToken: 'demo-refresh', expiresIn: 3600 }
}

const reply = (body: unknown, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const page = <T,>(content: T[], index = 0, size = 12) => ({
  content: content.slice(index * size, index * size + size), page: index, totalPages: Math.max(1, Math.ceil(content.length / size)), totalElements: content.length,
})
const later = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function handle(url: URL, init: RequestInit): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase()
  const path = url.pathname
  const body = () => (typeof init.body === 'string' && init.body ? JSON.parse(init.body) : {})
  const state = load()
  const done = (value: unknown, status = 200) => { save(state); return reply(value, status) }
  await later(180)

  // Autenticação
  if (path === '/api/auth/providers') return reply({ oauth: [] })
  if (path === '/api/auth/login' || path === '/api/auth/refresh') return reply(tokens())
  if (path === '/api/auth/register/seller') return reply({}, 201)
  if (path === '/api/auth/logout') {
    try { localStorage.removeItem(FLAG_KEY) } catch { /* ignore */ }
    return reply(null, 204)
  }
  if (path === '/api/auth/me/legal') {
    const terms = LEGAL_VERSIONS.termsVersion
    const privacy = LEGAL_VERSIONS.privacyVersion
    return reply({ termsVersion: terms, privacyVersion: privacy, acceptedTermsVersion: terms, acceptedPrivacyVersion: privacy, acceptedAt: new Date().toISOString(), pending: false })
  }

  // Imagens: o envio vai para o servidor do Vite (/__demo-media), que devolve o arquivo depois.
  const media = path.match(/^\/api\/integrations\/media\/stores\/[^/]+\/uploads(?:\/([^/]+)\/finalize)?$/)
  if (media) {
    if (!media[1]) {
      const id = `demo-${Date.now()}-${++state.uploads}`
      return done({ id, status: 'PENDING', uploadUrl: `/__demo-media/${id}`, expiresAt: new Date(Date.now() + 600000).toISOString(), headers: { 'Content-Type': body().contentType || 'image/png' } }, 201)
    }
    return reply({ id: media[1], status: 'READY', url: `/__demo-media/${media[1]}` })
  }

  const core = path.replace(/^\/api\/core/, '')
  if (core === '/public/plans') {
    return reply({ plans: [
      { id: 'STANDARD', name: 'Standard', priceInCents: 0, activeProductLimit: 100, structuralEditing: false, aiDailyRequestLimit: 0 },
      { id: 'MAKER', name: 'Maker', priceInCents: 4900, activeProductLimit: 500, structuralEditing: true, aiDailyRequestLimit: 30 },
    ] })
  }
  const publicStore = core.match(/^\/public\/stores\/([^/]+)(\/products|\/categories)?$/)
  if (publicStore) {
    const store = state.store
    if (!store || decodeURIComponent(publicStore[1]) !== store.slug || !state.published) return reply({ detail: 'Loja não encontrada.' }, 404)
    if (publicStore[2] === '/categories') return reply(state.categories)
    if (publicStore[2] === '/products') {
      const category = url.searchParams.get('category')
      const query = (url.searchParams.get('q') || '').toLocaleLowerCase('pt-BR')
      const list = state.products
        .filter((item) => item.active !== false && (!category || item.categoryId === category) && (!query || item.name.toLocaleLowerCase('pt-BR').includes(query)))
        .map((item) => ({ ...item, available: state.stock[item.id] ?? 0 }))
      return reply(page(list, Number(url.searchParams.get('page') || 0)))
    }
    return reply({ ...store, layout: state.published, verified: false })
  }

  if (core === '/stores/me') return reply(state.store ? [state.store] : [])
  if (core === '/stores' && method === 'POST') {
    const input = body() as Partial<Store>
    state.store = { ...(state.store ?? seed().store!), ...input, id: 'demo-store', status: 'ACTIVE' } as Store
    return done(state.store, 201)
  }
  const scoped = core.match(/^\/stores\/[^/]+(\/.*)?$/)
  if (scoped && state.store) {
    const rest = scoped[1] || ''
    if (rest === '' && method === 'PATCH') { state.store = { ...state.store, ...body() }; return done(state.store) }
    if (rest === '/entitlements') {
      return reply({
        planId: 'MAKER', enforced: false, paid: true, capabilities: { structuralEditing: true, ai: false },
        products: { limit: 500, used: state.products.length, remaining: 500 - state.products.length, overLimit: false },
        ai: { limit: 30, used: 0, remaining: 30, resetsAt: new Date(Date.now() + 86400000).toISOString(), timezone: 'America/Sao_Paulo' },
        layoutAdaptationRequired: false, canRepublish: true,
      })
    }
    if (rest === '/subscription') {
      return reply({ enabled: true, sandbox: true, planId: 'MAKER', monthlyPrice: 49, status: 'ACTIVE', canPublish: true, paidUntil: new Date(Date.now() + 25 * 86400000).toISOString(), cancelled: false, payments: [] })
    }
    if (rest === '/payments/mercadopago') return reply({ available: true, connected: false })
    if (rest === '/layout' && method === 'PUT') {
      state.draft = { config: body() as Layout, version: state.draft.version + 1 }
      return done({ version: state.draft.version })
    }
    if (rest === '/layout') return reply(state.draft)
    if (rest === '/layout/publish') {
      state.published = state.draft.config as Layout
      return done({ version: state.draft.version })
    }
    const orderStatus = rest.match(/^\/orders\/([^/]+)\/status$/)
    if (orderStatus && method === 'PATCH') {
      const id = decodeURIComponent(orderStatus[1])
      state.orders = state.orders.map((item) => (item.id === id ? { ...item, status: body().status } : item))
      return done(state.orders.find((item) => item.id === id))
    }
    if (rest === '/orders') {
      const status = url.searchParams.get('status')
      return reply(page(state.orders.filter((item) => !status || item.status === status), Number(url.searchParams.get('page') || 0), 10))
    }
    if (rest === '/categories' && method === 'POST') {
      const input = body() as Partial<Category>
      const category = { id: `cat-${Date.now()}`, name: input.name || 'Categoria', slug: input.slug || 'categoria', position: state.categories.length }
      state.categories.push(category)
      return done(category, 201)
    }
    if (rest === '/categories') return reply(state.categories)
    if (rest === '/inventory') {
      return reply(state.products.map<Inventory>((item) => ({ productId: item.id, quantity: state.stock[item.id] ?? 0, reserved: 0, available: state.stock[item.id] ?? 0 })))
    }
    const movement = rest.match(/^\/inventory\/([^/]+)\/movements$/)
    if (movement) {
      const id = decodeURIComponent(movement[1])
      state.stock[id] = (state.stock[id] ?? 0) + Number(body().delta || 0)
      return done({ productId: id, quantity: state.stock[id], reserved: 0, available: state.stock[id] })
    }
    if (rest === '/products' && method === 'POST') {
      const created = { ...(body() as Product), id: `produto-${Date.now()}` }
      state.products.unshift(created)
      state.stock[created.id] = 0
      return done(created, 201)
    }
    const productPath = rest.match(/^\/products\/([^/]+)$/)
    if (productPath && method === 'PUT') {
      const id = decodeURIComponent(productPath[1])
      state.products = state.products.map((item) => (item.id === id ? { ...item, ...(body() as Product), id } : item))
      return done(state.products.find((item) => item.id === id))
    }
    if (rest === '/products') return reply(page(state.products, Number(url.searchParams.get('page') || 0)))
  }
  const orderRead = core.match(/^\/orders\/([^/]+)$/)
  if (orderRead) {
    const found = state.orders.find((item) => item.id === decodeURIComponent(orderRead[1]))
    return found ? reply({ ...found, storeSlug: state.store?.slug }) : reply({ detail: 'Pedido não encontrado.' }, 404)
  }

  return reply({ detail: 'Esta função não está disponível no modo demonstração.' }, 503)
}

let installed = false
/** Wraps fetch once; requests to /api only go to the mock while the demo account is on. */
export function installDemoApi() {
  if (installed || typeof window === 'undefined') return
  installed = true
  const real = window.fetch.bind(window)
  window.fetch = async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, window.location.href)
    const login = url.pathname === '/api/auth/login' && typeof init.body === 'string' && init.body.includes(DEMO_EMAIL)
    if (url.origin === window.location.origin && url.pathname.startsWith('/api/') && (isDemoActive() || login)) {
      if (login) startDemo()
      if (init.signal?.aborted) throw new DOMException('Aborted', 'AbortError')
      return handle(url, init)
    }
    return real(input, init)
  }
}
