import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  Check,
  Layers3,
  RefreshCw,
  Truck,
  Wallet,
  Wand2,
} from 'lucide-react'
import { StoreCatalog } from '@/components/store-catalog'
import { StorePaymentAccount, mercadoPagoOutcome } from '@/components/store-payment-account'
import { StoreVerification } from '@/components/store-verification'
import { VerifiedBadge } from '@/components/verified-badge'
import { AppearanceSettings } from '@/components/appearance-settings'
import { HardwareButton } from '@/components/echo/hardware-button'
import { Card } from '@/components/echo/card'
import { Panel } from '@/components/echo/panel'
import { Grid, Stack } from '@/components/echo/layout'
import { Select } from '@/components/echo/select'
import { Skeleton } from '@/components/echo/skeleton'
import { Table } from '@/components/echo/table'
import { Tabs } from '@/components/echo/tabs'
import { Pagination } from '@/components/echo/pagination'
import { useToast } from '@/components/echo/toast'
import { core, json, money, type AuthSession } from '@/lib/api'
import { useAction, useResource } from '@/lib/hooks'
import type { Order, OrderStatus, Page, PublicStore, Store } from '@/lib/types'
import './store-dashboard.css'

interface Entitlements {
  planId: string
  enforced: boolean
  paid: boolean
  capabilities: { structuralEditing: boolean; ai: boolean }
  products: {
    limit: number
    used: number
    remaining: number
    overLimit: boolean
  }
  ai: {
    limit: number
    used: number
    remaining: number
    resetsAt: string
    timezone: string
  }
  layoutAdaptationRequired: boolean
  canRepublish: boolean
}
interface Subscription {
  enabled: boolean
  sandbox: boolean
  planId: string | null
  monthlyPrice: number | null
  status: string
  canPublish: boolean
  paidUntil: string | null
  cancelled: boolean
  payments: { id: string; status: string; amount: number; dueDate: string }[]
}
interface PlanCatalog {
  plans: {
    id: string
    name: string
    priceInCents: number
    activeProductLimit: number
    structuralEditing: boolean
    aiDailyRequestLimit: number
  }[]
}
const STATUS: Record<OrderStatus, string> = {
  PENDING: 'Aguardando pagamento',
  PAID: 'Pago',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregue',
  CANCELED: 'Cancelado',
}
const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  PAID: 'SHIPPED',
  SHIPPED: 'DELIVERED',
}
const ACTION: Partial<Record<OrderStatus, string>> = {
  PAID: 'Marcar como enviado',
  SHIPPED: 'Marcar como entregue',
}
const date = (value: string | null, withTime = false) => {
  if (!value) return 'Não informado'
  const parsed = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  return Number.isNaN(parsed.getTime())
    ? 'Não informado'
    : new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'short',
        ...(withTime ? { timeStyle: 'short' as const } : {}),
      }).format(parsed)
}
const planName = (id: string | null) =>
  id === 'STANDARD' ? 'Standard' : id === 'MAKER' ? 'Maker' : 'Sem plano contratado'
const subscriptionStatus = (status: string) =>
  ({
    ACTIVE: 'Ativa',
    PREPARING: 'Preparando assinatura',
    PENDING: 'Aguardando pagamento',
    OVERDUE: 'Pagamento em atraso',
    CANCELLED: 'Cancelada',
    CANCELED: 'Cancelada',
    NONE: 'Sem assinatura',
    DISABLED: 'Cobrança desativada',
    EXPIRED: 'Expirada',
  })[status] || 'Verificação pendente'

function Feedback({
  title,
  children,
  retry,
}: {
  title: string
  children: ReactNode
  retry?: () => void
}) {
  return (
    <Panel variant="glass" className="store-panel">
      <Stack gap={8}>
        <h2 className="store-section-title">{title}</h2>
        <div className="store-feedback-message" role={retry ? 'alert' : undefined}>
          {children}
        </div>
        {retry && (
          <div>
            <HardwareButton onClick={retry} icon={<RefreshCw size={16} />}>
              Tentar novamente
            </HardwareButton>
          </div>
        )}
      </Stack>
    </Panel>
  )
}

export function StoreDashboard({ session }: { session: AuthSession }) {
  return (
    <section className="shell dashboard-page store-dashboard">
      {session.user.role === 'SELLER' || session.user.role === 'ADMIN' ? (
        <OwnedStores session={session} />
      ) : (
        <>
          <div className="dashboard-header">
            <h1>Minha conta</h1>
          </div>
          <Feedback title="Gestão de loja ainda não habilitada">
            Sua conta está cadastrada como cliente. O acesso para criar e gerenciar lojas precisa
            ser habilitado no serviço de contas.
          </Feedback>
          <Account session={session} />
        </>
      )}
    </section>
  )
}

function OwnedStores({ session }: { session: AuthSession }) {
  // Listing the stores also refreshes their badge from the token, so a newly confirmed CNPJ reloads them.
  const stores = useResource<Store[]>('/stores/me', session.user.id + ':' + String(session.user.documentVerified))
  const [selectedId, selectStore] = useState('')
  // Kept here so the open tab survives the stores reloading (for example after the CNPJ is confirmed).
  const [tab, setTab] = useState<WorkspaceTab>(() =>
    mercadoPagoOutcome() ? 'payments' : new URLSearchParams(location.hash.split('?')[1]).get('tab') === 'products' ? 'catalog' : 'orders')
  const selected = stores.data?.find((store) => store.id === selectedId) || stores.data?.[0]
  const selector = selected && stores.data!.length > 1 ? (
    <div className="store-selector">
      <label id="store-selector-label">Loja em gerenciamento</label>
      <Select
        aria-labelledby="store-selector-label"
        value={selected.id}
        onValueChange={selectStore}
        options={stores.data!.map((store) => ({
          value: store.id,
          label: store.name,
        }))}
      />
    </div>
  ) : null
  return (
    <Stack gap={10}>
      {!selected && (
        <div className="dashboard-header">
          <h1>Painel da loja</h1>
        </div>
      )}
      {stores.loading ? (
        <Skeleton lines={4} label="Carregando suas lojas" />
      ) : stores.error ? (
        <Feedback title="Não foi possível carregar suas lojas" retry={stores.reload}>
          {stores.error}
        </Feedback>
      ) : !selected ? (
        <Feedback title="Sua primeira loja começa aqui">
          Você ainda não tem lojas cadastradas. Abra o Maker e salve sua loja para começar a
          gerenciar os pedidos.
          <span className="store-empty-action">
            <HardwareButton href="#/criar" variant="primary" icon={<Wand2 size={16} />}>
              Criar minha loja
            </HardwareButton>
          </span>
        </Feedback>
      ) : (
        <StoreWorkspace key={selected.id} store={selected} session={session} selector={selector} tab={tab} setTab={setTab} />
      )}
    </Stack>
  )
}

type WorkspaceTab = 'orders' | 'plan' | 'account' | 'catalog' | 'payments'

function StoreWorkspace({ store, session, selector, tab, setTab }: {
  store: Store
  session: AuthSession
  selector: ReactNode
  tab: WorkspaceTab
  setTab: (tab: WorkspaceTab) => void
}) {
  const storefront = useResource<PublicStore>(store.status === 'ACTIVE' ? '/public/stores/' + encodeURIComponent(store.slug) : null)
  // Without a connected Mercado Pago account the store can't get paid: the header says so until it is connected.
  const payments = useResource<{ available: boolean; connected: boolean }>(`/stores/${store.id}/payments/mercadopago`)

  return (
    <Stack gap={10}>
      <div className="dashboard-header">
        <div className="dashboard-title">
          <h1>Painel da loja</h1>
          <div className="store-identity">
            <strong>{store.name}</strong>
            <span className="store-status" data-live={storefront.data ? '' : undefined}>
              <span className="store-led" aria-hidden="true" />
              <span role="status">
                {store.status === 'INACTIVE'
                  ? 'Loja inativa, vitrine fora do ar'
                  : storefront.loading
                    ? 'Verificando a vitrine…'
                    : storefront.data
                      ? 'Vitrine no ar'
                      : 'Vitrine ainda não publicada'}
              </span>
            </span>
            {storefront.data ? (
              <a className="text-link" href={'#/lojas/' + encodeURIComponent(store.slug)}>
                Abrir vitrine <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            ) : store.status !== 'INACTIVE' && !storefront.loading ? (
              <a className="text-link" href="#/criar">
                Publicar no Maker <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            ) : null}
            {payments.data?.available && !payments.data.connected && tab !== 'payments' && (
              <HardwareButton size="sm" variant="ghost" icon={<Wallet size={15} />} onClick={() => setTab('payments')}>
                Receber pelo Mercado Pago
              </HardwareButton>
            )}
            {store.ownerVerified ? (
              <VerifiedBadge size="sm" />
            ) : (
              <HardwareButton size="sm" variant="ghost" onClick={() => setTab('account')}>
                Cadastre seu CNPJ para ganhar o selo
              </HardwareButton>
            )}
          </div>
        </div>
        {selector}
      </div>
      <Tabs value={tab} onValueChange={(value) => setTab(value as WorkspaceTab)}>
        <div className="store-tabs-scroll">
        <Tabs.List aria-label="Áreas do painel">
          <Tabs.Tab value="orders">Pedidos</Tabs.Tab>
          <Tabs.Tab value="catalog">Produtos e estoque</Tabs.Tab>
          <Tabs.Tab value="payments">Recebimentos</Tabs.Tab>
          <Tabs.Tab value="plan">Plano e limites</Tabs.Tab>
          <Tabs.Tab value="account">Minha conta</Tabs.Tab>
        </Tabs.List>
        </div>
        <Tabs.Panel value="orders" className="store-tab-panel">{tab === 'orders' && <Orders store={store} />}</Tabs.Panel>
        <Tabs.Panel value="catalog" className="store-tab-panel">{tab === 'catalog' && <StoreCatalog storeId={store.id} />}</Tabs.Panel>
        <Tabs.Panel value="payments" className="store-tab-panel">{tab === 'payments' && <StorePaymentAccount store={store} />}</Tabs.Panel>
        <Tabs.Panel value="plan" className="store-tab-panel">{tab === 'plan' && <Plan store={store} />}</Tabs.Panel>
        <Tabs.Panel value="account" className="store-tab-panel">{tab === 'account' && <Account session={session} store={store} />}</Tabs.Panel>
      </Tabs>
    </Stack>
  )
}

const countLabel = (total: number) => `${total.toLocaleString('pt-BR')} ${total === 1 ? 'pedido' : 'pedidos'}`

function Orders({ store }: { store: Store }) {
  const [filter, setFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [selectedId, selectOrder] = useState<string | null>(null)
  const focusBack = useRef<HTMLButtonElement | null>(null)
  const details = useRef<HTMLDivElement>(null)
  const query = `?page=${page - 1}&size=10${filter === 'ALL' ? '' : `&status=${filter}`}`
  const orders = useResource<Page<Order>>(`/stores/${encodeURIComponent(store.id)}/orders${query}`)
  const selected =
    !orders.loading && !orders.error
      ? orders.data?.content.find((order) => order.id === selectedId)
      : undefined
  const detailId = selected?.id
  useEffect(() => {
    if (detailId) details.current?.focus({ preventScroll: true })
  }, [detailId])
  const closeDetails = () => selectOrder(null)
  return (
    <Stack gap={10}>
      <Panel variant="glass" className="store-panel">
        <div className="orders-panel-head">
          <div>
            <h2 className="store-section-title">Pedidos da loja</h2>
            <p>
              {orders.loading
                ? 'Consultando pedidos…'
                : orders.data
                  ? `${countLabel(orders.data.totalElements)} ${filter === 'ALL' ? 'no total' : 'com este status'}`
                  : 'Acompanhe pagamentos e entregas.'}
            </p>
          </div>
          <div className="orders-panel-tools">
          <div className="store-filter">
          <label id="order-status-label">Status do pedido</label>
          <Select
            aria-labelledby="order-status-label"
            value={filter}
            options={[
              { value: 'ALL', label: 'Todos os status' },
              ...Object.entries(STATUS).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
            onValueChange={(value) => {
              setFilter(value)
              setPage(1)
              closeDetails()
            }}
          />
          </div>
          <HardwareButton
            onClick={() => {
              closeDetails()
              orders.reload()
            }}
            disabled={orders.loading}
            icon={<RefreshCw size={16} />}
          >
            Atualizar pedidos
          </HardwareButton>
          </div>
        </div>
        {orders.loading ? (
          <Skeleton lines={5} label="Carregando pedidos" />
        ) : orders.error ? (
          <div className="store-feedback">
            <p role="alert">{orders.error}</p>
            <HardwareButton onClick={orders.reload}>Tentar novamente</HardwareButton>
          </div>
        ) : !orders.data?.content.length ? (
          <div className="store-feedback">
            <h3>{filter === 'ALL' ? 'Ainda não há pedidos' : 'Nenhum pedido com este status'}</h3>
            <p>
              {filter === 'ALL'
                ? 'Os pedidos recebidos pela sua loja vão aparecer aqui.'
                : 'Escolha outro status para consultar os demais pedidos.'}
            </p>
            {filter !== 'ALL' && (
              <HardwareButton
                onClick={() => {
                  setFilter('ALL')
                  setPage(1)
                }}
              >
                Ver todos os pedidos
              </HardwareButton>
            )}
          </div>
        ) : (
          <Stack gap={8}>
            <Table caption={`Pedidos de ${store.name}`} hideCaption>
              <Table.Head>
                <Table.Row>
                  <Table.HeaderCell>Pedido</Table.HeaderCell>
                  <Table.HeaderCell>Data</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell align="end">Total</Table.HeaderCell>
                  <Table.HeaderCell>Detalhes</Table.HeaderCell>
                </Table.Row>
              </Table.Head>
              <Table.Body>
                {orders.data.content.map((order) => (
                  <Table.Row key={order.id}>
                    <Table.HeaderCell scope="row">
                      <span title={order.id}>#{order.id.slice(0, 8)}</span>
                    </Table.HeaderCell>
                    <Table.Cell>{date(order.createdAt, true)}</Table.Cell>
                    <Table.Cell>
                      <span
                        className="status-chip"
                        data-tone={order.status === 'PAID' || order.status === 'SHIPPED' ? 'live' : undefined}
                      >
                        {STATUS[order.status]}
                      </span>
                      {order.paymentReviewRequired && (
                        <small className="store-review">Pagamento em revisão</small>
                      )}
                    </Table.Cell>
                    <Table.Cell numeric>{money(order.total)}</Table.Cell>
                    <Table.Cell>
                      <HardwareButton
                        size="sm"
                        aria-label={`Ver pedido ${order.id.slice(0, 8)}`}
                        onClick={(event) => {
                          focusBack.current = event.currentTarget
                          selectOrder(order.id)
                        }}
                      >
                        Ver pedido
                      </HardwareButton>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
            {orders.data.totalPages > 1 && (
              <Pagination
                label="Páginas de pedidos"
                previousLabel="Página anterior"
                nextLabel="Próxima página"
                page={page}
                count={orders.data.totalPages}
                onPageChange={(next) => {
                  setPage(next)
                  closeDetails()
                }}
              />
            )}
          </Stack>
        )}
      </Panel>
      {selected && (
        <div
          ref={details}
          tabIndex={-1}
          className="store-order-detail"
          role="region"
          aria-label={`Detalhes do pedido ${selected.id.slice(0, 8)}`}
        >
          <OrderDetails
            key={`${selected.id}-${selected.status}`}
            order={selected}
            store={store}
            onUpdated={() => {
              closeDetails()
              orders.reload()
            }}
            onClose={() => {
              closeDetails()
              focusBack.current?.focus()
            }}
          />
        </div>
      )}
    </Stack>
  )
}

function OrderDetails({
  order,
  store,
  onUpdated,
  onClose,
}: {
  order: Order
  store: Store
  onUpdated: () => void
  onClose: () => void
}) {
  const action = useAction()
  const toast = useToast()
  const [confirm, setConfirm] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const next = NEXT[order.status]
  const canCancelUnderReview =
    order.paymentReviewRequired && (order.status === 'PENDING' || order.status === 'PAID')
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  async function update() {
    if (!next) return
    await action.run(async () => {
      await core<Order>(
        `/stores/${encodeURIComponent(store.id)}/orders/${encodeURIComponent(order.id)}/status`,
        { method: 'PATCH', body: json({ status: next }) },
      )
      if (!alive.current) return
      toast({
        title: 'Pedido atualizado',
        body: `${store.name}: pedido ${order.id.slice(0, 8)} ${next === 'SHIPPED' ? 'enviado' : 'entregue'}.`,
      })
      onUpdated()
    })
  }
  async function cancelUnderReview() {
    await action.run(async () => {
      await core<Order>(
        `/stores/${encodeURIComponent(store.id)}/orders/${encodeURIComponent(order.id)}/status`,
        { method: 'PATCH', body: json({ status: 'CANCELED' }) },
      )
      if (!alive.current) return
      toast({
        title: 'Pedido cancelado',
        body: `${store.name}: pedido ${order.id.slice(0, 8)} cancelado e estoque devolvido.`,
      })
      onUpdated()
    })
  }
  return (
    <Card
      headingLevel={2}
      variant="glass"
      title={`Pedido #${order.id.slice(0, 8)}`}
      description={`${STATUS[order.status]} · ${date(order.createdAt, true)}`}
      action={
        <HardwareButton size="sm" onClick={onClose} disabled={action.busy}>
          Fechar detalhes
        </HardwareButton>
      }
    >
      <Stack gap={9}>
        <Table caption="Itens do pedido">
          <Table.Head>
            <Table.Row>
              <Table.HeaderCell>Produto</Table.HeaderCell>
              <Table.HeaderCell align="end">Quantidade</Table.HeaderCell>
              <Table.HeaderCell align="end">Unitário</Table.HeaderCell>
              <Table.HeaderCell align="end">Subtotal</Table.HeaderCell>
            </Table.Row>
          </Table.Head>
          <Table.Body>
            {order.items.map((item) => (
              <Table.Row key={item.productId}>
                <Table.HeaderCell scope="row">{item.productName}</Table.HeaderCell>
                <Table.Cell numeric>{item.quantity}</Table.Cell>
                <Table.Cell numeric>{money(item.unitPrice)}</Table.Cell>
                <Table.Cell numeric>{money(item.lineTotal)}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
        <Grid minItemWidth="15rem" gap={9}>
          <div>
            <h3 className="store-subtitle">Entrega</h3>
            <p className="store-wrap">
              {order.deliveryAddress || 'Endereço não informado neste pedido.'}
            </p>
            {order.deliveryInstructions && <p>{order.deliveryInstructions}</p>}
          </div>
          <dl className="store-facts">
            <div>
              <dt>Produtos</dt>
              <dd>{money(order.subtotal)}</dd>
            </div>
            <div>
              <dt>Frete</dt>
              <dd>{money(order.shipping)}</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{money(order.total)}</dd>
            </div>
          </dl>
        </Grid>
        {order.paymentReviewRequired && (
          <p role="status">
            Este pagamento precisa de revisão. Confira a situação na sua conta do Mercado Pago antes
            de continuar ou cancelar o pedido.
          </p>
        )}
        {order.status === 'PENDING' && (
          <p>
            O pagamento ainda não foi confirmado. A confirmação é recebida pelo serviço de
            pagamentos.
          </p>
        )}
        {action.error && <p role="alert">{action.error}</p>}
        {canCancelUnderReview &&
          (confirmCancel ? (
            <Stack gap={8}>
              <p>
                Cancelar este pedido devolve os itens ao estoque da loja. Se precisar devolver o
                valor ao comprador, faça o estorno diretamente na sua conta do Mercado Pago.
              </p>
              <Stack direction="row" gap={6}>
                <HardwareButton
                  variant="primary"
                  loading={action.busy}
                  onClick={cancelUnderReview}
                >
                  Confirmar cancelamento
                </HardwareButton>
                <HardwareButton disabled={action.busy} onClick={() => setConfirmCancel(false)}>
                  Voltar
                </HardwareButton>
              </Stack>
            </Stack>
          ) : (
            <div>
              <HardwareButton onClick={() => setConfirmCancel(true)} disabled={action.busy}>
                Cancelar pedido
              </HardwareButton>
            </div>
          ))}
        {next &&
          !order.paymentReviewRequired &&
          (confirm ? (
            <Stack gap={8}>
              <p>
                Confirmar que este pedido foi {next === 'SHIPPED' ? 'enviado' : 'entregue'}? Esta
                alteração será salva na loja.
              </p>
              <Stack direction="row" gap={6}>
                <HardwareButton variant="primary" loading={action.busy} onClick={update}>
                  Confirmar {next === 'SHIPPED' ? 'envio' : 'entrega'}
                </HardwareButton>
                <HardwareButton disabled={action.busy} onClick={() => setConfirm(false)}>
                  Voltar
                </HardwareButton>
              </Stack>
            </Stack>
          ) : (
            <div>
              <HardwareButton
                variant="primary"
                icon={<Truck size={16} />}
                onClick={() => setConfirm(true)}
              >
                {ACTION[order.status]}
              </HardwareButton>
            </div>
          ))}
      </Stack>
    </Card>
  )
}

function Plan({ store }: { store: Store }) {
  const catalog = useResource<PlanCatalog>('/public/plans')
  const entitlements = useResource<Entitlements>(
    `/stores/${encodeURIComponent(store.id)}/entitlements`,
  )
  const subscription = useResource<Subscription>(
    `/stores/${encodeURIComponent(store.id)}/subscription`,
  )
  const limits = entitlements.data
  const billing = subscription.data
  return (
    <Stack gap={10}>
      <section className="store-plans-showcase" aria-labelledby="store-plans-title">
        <header className="store-plans-hero">
          <h2 id="store-plans-title">Planos para sua loja</h2>
        </header>
        {catalog.loading ? (
          <Skeleton lines={4} label="Carregando planos" />
        ) : catalog.error ? (
          <Feedback title="Não foi possível carregar os planos" retry={catalog.reload}>
            {catalog.error}
          </Feedback>
        ) : catalog.data?.plans.length ? (
          <ul className="store-plan-grid" aria-label="Planos disponíveis">
            {catalog.data.plans.map(plan => {
              const subscribed = billing?.enabled && billing.planId === plan.id
              const current = subscribed && limits?.paid
              const Icon = plan.structuralEditing ? Wand2 : Layers3
              const features = [
                `Até ${plan.activeProductLimit} produtos ativos`,
                'Edição de textos, fontes, cores, logo e imagens',
                plan.structuralEditing ? 'Adicione, mova e remova seções' : 'Estrutura definida pelo template',
                plan.aiDailyRequestLimit > 0 ? `${plan.aiDailyRequestLimit} solicitações de IA por dia para layout e imagens` : 'Sem franquia de IA',
              ]
              return <li key={plan.id} className="store-plan-option" data-current={current || undefined}>
                <Card size="lg" variant={current ? 'raised' : 'screen'} title={<span className="store-plan-name"><Icon size={20} aria-hidden="true" />{plan.name}</span>}
                  description={plan.structuralEditing ? 'Mais controle sobre a estrutura da vitrine.' : 'Personalização dentro da estrutura do template.'}
                  action={subscribed ? <span className="store-plan-badge">{current ? 'Plano atual' : 'Sua assinatura'}</span> : undefined}>
                  <p className="store-plan-price"><strong>{money(plan.priceInCents / 100)}</strong> <span>por mês</span></p>
                  <ul className="store-plan-features">
                    {features.map(feature => <li key={feature}><Check size={16} aria-hidden="true" /><span>{feature}</span></li>)}
                  </ul>
                </Card>
              </li>
            })}
          </ul>
        ) : <p>Nenhum plano disponível para comparação.</p>}
      </section>
      {entitlements.loading ? (
        <Skeleton lines={4} label="Carregando limites do plano" />
      ) : entitlements.error ? (
        <Feedback title="Não foi possível consultar os limites" retry={entitlements.reload}>
          {entitlements.error}
        </Feedback>
      ) : (
        limits && (
          <>
            <h2 className="store-section-title">Uso da sua loja</h2>
            {!limits.enforced && (
              <p role="status">
                As regras de assinatura estão desativadas neste ambiente de testes.
              </p>
            )}
            <Grid minItemWidth="15rem" gap={8}>
              <Card variant="glass" title="Produtos" description="Uso do catálogo">
                <p className="store-readout">
                  {limits.products.used}{' '}
                  <small>
                    {limits.enforced ? `de ${limits.products.limit}` : 'produtos cadastrados'}
                  </small>
                </p>
                <p>
                  {limits.products.overLimit
                    ? 'Acima do limite: adeque o catálogo antes de adicionar produtos.'
                    : limits.enforced
                      ? `${limits.products.remaining} espaço(s) disponível(is).`
                      : 'Contagem atual de produtos cadastrados.'}
                </p>
              </Card>
              <Card variant="glass" title="Personalização" description={planName(limits.planId)}>
                <p>
                  {limits.capabilities.structuralEditing
                    ? 'Pode mover, remover e configurar componentes.'
                    : 'Personalize textos, fontes, cores, logo e imagens dentro dos templates.'}
                </p>
                {limits.layoutAdaptationRequired && (
                  <p>Seu layout precisa ser adequado ao plano antes de republicar.</p>
                )}
              </Card>
              <Card
                variant="glass"
                title="Uso de IA"
                description={
                  limits.capabilities.ai ? 'Franquia diária' : 'Indisponível neste plano'
                }
              >
                {limits.capabilities.ai ? (
                  <>
                    <p className="store-readout">
                      {limits.ai.remaining} <small>de {limits.ai.limit} restantes</small>
                    </p>
                    <p>
                      {limits.ai.used} solicitação(ões) utilizada(s). Renovação:{' '}
                      {date(limits.ai.resetsAt, true)} (horário de Brasília).
                    </p>
                    <p>A disponibilidade da geração depende da integração de IA.</p>
                  </>
                ) : (
                  <p>Seu plano não inclui solicitações de IA.</p>
                )}
              </Card>
            </Grid>
          </>
        )
      )}
      {subscription.loading ? (
        <Skeleton lines={3} label="Carregando assinatura" />
      ) : subscription.error ? (
        <Feedback title="Não foi possível consultar a assinatura" retry={subscription.reload}>
          {subscription.error}
        </Feedback>
      ) : (
        billing && (
          <Card
            headingLevel={2}
            variant="glass"
            title="Assinatura"
            description={
              billing.enabled
                ? subscriptionStatus(billing.status)
                : 'Cobrança desativada neste ambiente'
            }
          >
            <Stack gap={8}>
              {billing.sandbox && <p>Ambiente de testes do provedor de pagamentos.</p>}
              {billing.enabled && (
                <dl className="store-facts">
                  <div>
                    <dt>Plano</dt>
                    <dd>{planName(billing.planId)}</dd>
                  </div>
                  <div>
                    <dt>Mensalidade</dt>
                    <dd>
                      {billing.monthlyPrice != null
                        ? money(billing.monthlyPrice)
                        : 'Não contratada'}
                    </dd>
                  </div>
                  <div>
                    <dt>Acesso pago até</dt>
                    <dd>{date(billing.paidUntil)}</dd>
                  </div>
                  <div>
                    <dt>Publicação</dt>
                    <dd>
                      {billing.canPublish
                        ? 'Permitida pela assinatura'
                        : 'Pendente de adequação ou pagamento'}
                    </dd>
                  </div>
                </dl>
              )}
              {billing.payments.length > 0 && (
                <Table caption="Cobranças da assinatura">
                  <Table.Head>
                    <Table.Row>
                      <Table.HeaderCell>Vencimento</Table.HeaderCell>
                      <Table.HeaderCell>Situação</Table.HeaderCell>
                      <Table.HeaderCell align="end">Valor</Table.HeaderCell>
                    </Table.Row>
                  </Table.Head>
                  <Table.Body>
                    {billing.payments.map((payment) => (
                      <Table.Row key={payment.id}>
                        <Table.Cell>{date(payment.dueDate)}</Table.Cell>
                        <Table.Cell>
                          {{
                            CONFIRMED: 'Confirmado',
                            RECEIVED: 'Recebido',
                            PENDING: 'Pendente',
                            OVERDUE: 'Em atraso',
                            REFUNDED: 'Estornado',
                          }[payment.status] || 'Em processamento'}
                        </Table.Cell>
                        <Table.Cell numeric>{money(payment.amount)}</Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              )}
            </Stack>
          </Card>
        )
      )}
    </Stack>
  )
}

function Account({ session, store }: { session: AuthSession; store?: Store }) {
  return (
    <Stack gap={10}>
      {store && <StoreVerification session={session} verified={!!store.ownerVerified} />}
      <Card
        headingLevel={2}
        variant="glass"
        title="Minha conta"
        description="Identidade usada nesta sessão"
      >
        <dl className="store-facts">
          <div>
            <dt>Nome</dt>
            <dd>{session.user.firstName}</dd>
          </div>
          <div>
            <dt>E-mail</dt>
            <dd className="store-wrap">{session.user.email}</dd>
          </div>
          <div>
            <dt>Acesso</dt>
            <dd>
              {session.user.role === 'ADMIN'
                ? 'Administrador'
                : session.user.role === 'SELLER'
                  ? 'Lojista'
                  : 'Cliente'}
            </dd>
          </div>
        </dl>
      </Card>
      <AppearanceSettings />
    </Stack>
  )
}
