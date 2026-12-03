import { StoreEditing, StoreEditorText } from '@/components/store-editor-text'
import { StoreAction } from '@/components/store-action'
import { Field } from '@/components/echo/field'
import {
  MotionMarquee,
  MotionStorefrontHero,
} from '@/components/motion-storefront'
import { PremiumProductDetails } from '@/components/premium-storefront'
import { StoreFreeElement } from '@/components/store-elements'
import { VerifiedBadge } from '@/components/verified-badge'
import { elementCss, MOBILE_FRAME_MAX_WIDTH, type FrameDevice } from '@/lib/maker-elements'
import { StoreCart, type StoreCartLine } from '@/components/store-cart'
import {
  addPreviewLine,
  setPreviewQuantity,
  previewStockLeft,
  previewSubtotal,
  type PreviewCartLine,
} from '@/lib/preview-cart'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  CreditCard,
  Image as ImageIcon,
  Lock,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react'
import { createEchoTheme } from 'echo-ui-core/theme'
import { HardwareButton } from '@/components/echo/hardware-button'
import {
  accentInk,
  ensureFullConfig,
  formatBRL,
  getStoreTemplate,
  initialConfig,
  photo,
  type LayoutConfig,
  type StoreComponent,
  type StoreProduct,
} from '@/lib/maker'
import { isSafeImageSrc } from '@/lib/safe-url'
import './store-templates.css'
import './store-template-identities.css'
import './store-commerce.css'

type ShopView = 'store' | 'product' | 'cart' | 'checkout'
const shopViews = [['store', 'Vitrine'], ['product', 'Produto'], ['cart', 'Sacola'], ['checkout', 'Finalização']] as const

interface StorePreviewProps {
  config?: LayoutConfig
  showcaseProducts?: StoreProduct[]
  mobile?: boolean
  selectedComponentId?: string | null
  onSelectComponent?: (id: string, inline?: boolean) => void
  onChangeComponent?: (id: string, patch: Partial<StoreComponent>) => void
  renderSectionTools?: (section: StoreComponent) => React.ReactNode
  renderInsert?: (beforeId?: string) => React.ReactNode
  onDropSection?: (sourceId: string, targetId: string) => void
  activeCategoryFilter?: string | null
  interactiveDemo?: boolean
  staticPreview?: boolean
  onAddPublicProduct?: (id: string) => void
  publicCart?: {
    lines: StoreCartLine[]
    remaining: (productId: string) => number
    onQuantity: (key: string, quantity: number) => void
    checkout: ReactNode
  }
  resumeCheckout?: boolean
  orderReview?: ReactNode
  onExitOrder?: () => void
  onCheckoutViewChange?: (active: boolean) => void
  catalogControls?: ReactNode
  catalogPending?: boolean
  onSelectPublicCategory?: (id: string) => void
  publicCategory?: string
  catalogFooter?: ReactNode
  previewNavigation?: boolean
  /** Extra header action of a published store, next to the bag (e.g. "Meus pedidos"). */
  headerAction?: ReactNode
  /** "Verificado Syndetis": from the public store (server-side), never from the layout config. */
  verified?: boolean
}

/** Render the Maker JSON; sample commerce runs only in the merchant's own Maker preview, real commerce only on published stores. */
export function StorePreview({
  config = initialConfig,
  showcaseProducts,
  mobile = false,
  selectedComponentId,
  onSelectComponent, onChangeComponent, renderSectionTools, renderInsert, onDropSection,
  activeCategoryFilter,
  interactiveDemo = false,
  staticPreview = false,
  onAddPublicProduct, publicCart, resumeCheckout = false, orderReview, onExitOrder, onCheckoutViewChange, catalogControls, catalogPending, onSelectPublicCategory, publicCategory, catalogFooter, previewNavigation = false, headerAction, verified = false,
}: StorePreviewProps) {
  const [search, setSearch] = useState('')
  const [demoCategory, setDemoCategory] = useState('')
  const [cart, setCart] = useState<PreviewCartLine[]>([])
  const [shoppingView, setView] = useState<ShopView>(resumeCheckout ? 'checkout' : 'store')
  const view = orderReview ? 'order' : shoppingView
  const [detailProductId, setDetailProductId] = useState<string | null>(null)
  const storefrontRef = useRef<HTMLDivElement>(null)
  const commerceRef = useRef<HTMLElement>(null)
  const reviewingOrder = view === 'order'
  // Free positions are kept per device; the storefront's own width decides which one applies.
  const [frameDevice, setFrameDevice] = useState<FrameDevice>(mobile ? 'mobile' : 'desktop')
  useLayoutEffect(() => {
    const node = storefrontRef.current
    if (!node) return
    const measure = (width: number) => setFrameDevice(mobile || (width > 0 && width <= MOBILE_FRAME_MAX_WIDTH) ? 'mobile' : 'desktop')
    measure(node.clientWidth)
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width))
    observer.observe(node)
    return () => observer.disconnect()
  }, [mobile])
  useEffect(() => {
    if (reviewingOrder) commerceRef.current?.focus()
  }, [reviewingOrder])
  const [userMotion, setUserMotion] = useState(false)
  const [motionPaused, setMotionPaused] = useState(
    () =>
      staticPreview ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      if (preference.matches) setMotionPaused(true)
    }
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])
  const raw = ensureFullConfig(config)
  const base = getStoreTemplate(raw.template)
  const validColor = (value: string | undefined, fallback: string) => value && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback
  const full = {...raw, accent: validColor(raw.accent,base.accent), branding: {...raw.branding,
    backgroundColor: validColor(raw.branding.backgroundColor,base.background),
    textColor: validColor(raw.branding.textColor,base.ink),
  }}
  const preset = getStoreTemplate(full.template)
  const layout = preset.cinematic?.layout
  const premium = !!preset.collection
  const demo = interactiveDemo
  const showNavigation = previewNavigation || !!onChangeComponent
  const isPublished = !!onAddPublicProduct
  const commerceEnabled = demo || !!publicCart || showNavigation
  const cartLines = publicCart?.lines ?? cart.map(line => ({
    key: line.key,
    name: line.product.name,
    price: line.product.price,
    image: line.product.image,
    quantity: line.quantity,
    maximum: previewStockLeft(cart, line.product, line.key),
    choices: Object.entries(line.choices).map(([label, value]) => label + ': ' + value).join(', '),
  }))
  const cartCount = cartLines.reduce((count, line) => count + line.quantity, 0)

  function goTo(next: ShopView) {
    setView(next)
    if (view === 'order') onExitOrder?.()
    if ((view === 'checkout') !== (next === 'checkout')) onCheckoutViewChange?.(next === 'checkout')
    requestAnimationFrame(() => {
      const target = next === 'store' ? storefrontRef.current : commerceRef.current
      if (storefrontRef.current) storefrontRef.current.scrollTop = 0
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'nearest' })
    })
  }

  function viewProduct(id: string) {
    setDetailProductId(id)
    goTo('product')
  }

  function addProduct(product: StoreProduct, choices: Record<string, string> = {}) {
    if (onAddPublicProduct) {
      onAddPublicProduct(product.id)
      return
    }
    setCart(previous => addPreviewLine(previous, product, choices))
    goTo('cart')
  }
  function availableFor(product?: StoreProduct) {
    if (!product) return 0
    return publicCart ? publicCart.remaining(product.id) : previewStockLeft(cart, product)
  }

  function jumpToSection(type: StoreComponent['type']) {
    const target = storefrontRef.current?.querySelector<HTMLElement>('[data-section-type="' + type + '"]')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'start' })
  }

  const headingFont = full.branding.headingFontFamily || preset.headingFont
  const bodyFont =
    full.branding.bodyFontFamily ||
    preset.bodyFont ||
    'DM Sans, Segoe UI, sans-serif'
  const theme = useMemo(() => {
    const result = createEchoTheme({
      chassis: full.branding.backgroundColor,
      paper: full.branding.textColor,
      accent: full.accent,
      radius: full.branding.radius ?? preset.radius,
      finish: 0,
      pills: false,
      fontSans: bodyFont,
    })
    return Object.fromEntries(
      Object.entries(result.values.roles).map(([key, value]) => [
        '--echo-' + key,
        value,
      ]),
    )
  }, [full.branding.backgroundColor, full.branding.textColor, full.branding.radius, preset.radius, full.accent, bodyFont])
  const headerTheme = useMemo(() => {
    if (layout !== 'immersive') return undefined
    const result = createEchoTheme({
      chassis: '#151413',
      paper: '#f6f0e6',
      accent: full.accent,
      finish: 0,
      pills: false,
    })
    return Object.fromEntries(
      Object.entries(result.values.roles).map(([key, value]) => [
        '--echo-' + key,
        value,
      ]),
    ) as CSSProperties
  }, [full.accent, layout])
  const leadProducts = showcaseProducts ?? full.products
  const editorialHeader = ['linha', 'presenca', 'ambar', 'eon'].includes(preset.id)
  const selectedCategory = isPublished
    ? publicCategory || ''
    : demo
      ? demoCategory
      : activeCategoryFilter || ''
  const canFilterCategory = !!onSelectPublicCategory || demo
  const hasOffers =
    !isPublished &&
    full.products.some((item) => (item.compareAtPrice ?? 0) > item.price)
  function selectCategory(categoryId: string) {
    const next = selectedCategory === categoryId ? '' : categoryId
    if (onSelectPublicCategory) onSelectPublicCategory(next)
    else if (demo) setDemoCategory(next)
    jumpToSection('products')
  }
  const sections = full.components.filter(section => section.visible && (!isPublished || ((section.type !== 'testimonials' || !!section.items?.length) && section.type !== 'newsletter' && (section.type !== 'categories' || full.categories.length > 0) && (section.type !== 'product-detail' || leadProducts.length > 0))))
  const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR')
  const products = full.products.filter((product) => {
    const matchesCategory =
      !selectedCategory ||
      (selectedCategory === '__offers__'
        ? (product.compareAtPrice ?? 0) > product.price
        : product.categoryId === selectedCategory)
    const matchesSearch =
      !demo ||
      !normalizedSearch ||
      product.name.toLocaleLowerCase('pt-BR').includes(normalizedSearch) ||
      (product.description || '').toLocaleLowerCase('pt-BR').includes(normalizedSearch)
    return matchesCategory && matchesSearch
  })
  const style = {
    ...theme,
    '--shop-type-scale': full.branding.typeScale ?? 1,
    '--shop-section-gap': (full.branding.spacing ?? 0) + 'px',
    '--shop-secondary': validColor(full.branding.secondaryColor,full.accent),
    '--shop-secondary-ink': accentInk(validColor(full.branding.secondaryColor,full.accent)),
    '--shop-highlight-ink': accentInk(validColor(full.branding.highlightColor,full.accent)),
    ...(full.branding.radius !== undefined ? { '--shop-radius': 'var(--echo-radius-md)' } : {}),
    '--shop-highlight': full.branding.highlightColor || full.accent,
    '--shop-action': full.accent,
    '--shop-hero-start':
      full.accent === preset.accent
        ? preset.heroStart || full.accent
        : full.accent,
    '--shop-hero-end':
      full.accent === preset.accent
        ? preset.heroEnd || full.accent
        : full.accent,
    '--shop-action-ink': accentInk(full.accent),
    '--shop-heading-font': headingFont,
    '--shop-body-font': bodyFont,
  } as CSSProperties

  function image(src?: string, alt = 'Espaço reservado para imagem') {
    const url = src ? photo(src) : ''
    return isSafeImageSrc(url) ? (
      <img className="shop-image" src={url} alt={alt} loading="lazy" decoding="async" />
    ) : (
      <div className="shop-placeholder">
        <ImageIcon size={20} aria-hidden="true" />
        <span>{onAddPublicProduct ? 'Sem foto cadastrada' : alt}</span>
      </div>
    )
  }
  function renderContent(section: StoreComponent) {
    switch (section.type) {
      case 'announcement':
        if (layout === 'cinematic')
          return (
            <MotionMarquee
              text={section.title}
              paused={motionPaused}
              userMotion={userMotion}
              onToggle={() => {
                setUserMotion(true)
                setMotionPaused((value) => !value)
              }}
            />
          )
        return <p className="shop-announcement"><StoreEditorText section={section} field="title" /></p>
      case 'hero': {
        if (preset.cinematic)
          return (
            <MotionStorefrontHero
              section={section}
              preset={preset}
              name={full.name}
              products={leadProducts}
              paused={motionPaused}
              userMotion={userMotion}
              isPublished={isPublished}
              image={image}
            />
          )
        const heroSrc = section.imageUrl || (isPublished ? leadProducts[0]?.image : undefined)
        const showHeroMedia = !!heroSrc || (!isPublished && preset.id !== 'impacto')
        return (
          <div className={'shop-hero shop-hero-' + section.variant} data-no-media={!showHeroMedia || undefined}>
            <div className="shop-hero-copy">
              <h3><StoreEditorText section={section} field="title" /></h3>
              {(section.subtitle || full.description) && (
                <p><StoreEditorText section={section} field="subtitle" fallback={full.description} /></p>
              )}
              {section.ctaText && (
                <StoreAction section={section} className="shop-action">{section.ctaText}</StoreAction>
              )}
            </div>
            {showHeroMedia && (
              <div className="shop-hero-image">
                {image(
                  heroSrc,
                  section.imageAlt || (heroSrc && leadProducts[0]?.name) || 'Imagem principal da vitrine',
                )}
              </div>
            )}
          </div>
        )
      }
      case 'categories': {
        if (onAddPublicProduct && !full.categories.length) return null
        const categoryMedia = full.categories.map((category) => {
          const rawSrc =
            category.image ||
            leadProducts.find(
              (item) => item.categoryId === category.id && item.image,
            )?.image
          const resolved = rawSrc ? photo(rawSrc) : ''
          return isSafeImageSrc(resolved) ? resolved : ''
        })
        const showPhotoCards =
          layout !== 'catalog' && categoryMedia.some(Boolean)
        return (
          <div className="shop-categories">
            <div className="shop-section-head">
              <h4><StoreEditorText section={section} field="title" /></h4>
              {section.subtitle && (
                <p className="shop-description">
                  <StoreEditorText section={section} field="subtitle" />
                </p>
              )}
            </div>
            {!full.categories.length ? (
              <p className="shop-empty">As categorias cadastradas aparecem aqui.</p>
            ) : showPhotoCards ? (
              <div
                className="shop-department-grid"
                data-count={Math.min(4, full.categories.length)}
              >
                {full.categories.map((category, index) => {
                  const active = selectedCategory === category.id
                  const mediaUrl = categoryMedia[index]
                  return (
                    <article
                      key={category.id}
                      className="shop-department-card"
                      data-active={active || undefined}
                    >
                      {mediaUrl &&
                        (canFilterCategory ? (
                          <a
                            href={'#departamento-' + encodeURIComponent(category.id)}
                            tabIndex={-1}
                            aria-label={'Ver departamento ' + category.name}
                            className="shop-department-media"
                            onClick={(event) => {
                              event.preventDefault()
                              selectCategory(category.id)
                            }}
                          >
                            <img
                              className="shop-image"
                              src={mediaUrl}
                              alt=""
                              loading="lazy"
                            />
                          </a>
                        ) : (
                          <div className="shop-department-media">
                            <img
                              className="shop-image"
                              src={mediaUrl}
                              alt=""
                              loading="lazy"
                            />
                          </div>
                        ))}
                      <div className="shop-department-caption">
                        {canFilterCategory ? (
                          <HardwareButton
                            size="sm"
                            variant="ghost"
                            held={active}
                            aria-pressed={active}
                            onClick={() => selectCategory(category.id)}
                          >
                            {category.name}
                          </HardwareButton>
                        ) : (
                          <strong className="shop-department-title">
                            {category.name}
                          </strong>
                        )}
                        {category.description && (
                          <p className="shop-department-desc">
                            {category.description}
                          </p>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className={premium ? 'shop-category-tiles' : 'shop-chips'}>
                {full.categories.map((category) =>
                  canFilterCategory ? (
                    <HardwareButton
                      key={category.id}
                      size="sm"
                      variant="ghost"
                      held={selectedCategory === category.id}
                      aria-pressed={selectedCategory === category.id}
                      onClick={() => selectCategory(category.id)}
                    >
                      {category.name}
                    </HardwareButton>
                  ) : (
                    <span key={category.id}>{category.name}</span>
                  ),
                )}
              </div>
            )}
          </div>
        )
      }
      case 'products':
        return (
          <div className="shop-catalog">
            <div className="shop-catalog-head">
              <div>
                <h4><StoreEditorText section={section} field="title" /></h4>
                {section.subtitle && (
                  <p className="shop-description"><StoreEditorText section={section} field="subtitle" /></p>
                )}
              </div>
              {!!products.length && (
                <span className="shop-catalog-count">
                  {products.length} {products.length === 1 ? 'item' : 'itens'}
                </span>
              )}
            </div>
            {catalogControls}
            {products.length ? (
              <div
                className="shop-product-grid"
                role={layout === 'immersive' ? 'region' : undefined}
                aria-label={
                  layout === 'immersive' ? 'Produtos em destaque' : undefined
                }
                tabIndex={layout === 'immersive' ? 0 : undefined}
              >
                {products.map((product) => {
                  const discountPct =
                    product.compareAtPrice &&
                    product.compareAtPrice > product.price
                      ? Math.round(
                          (1 - product.price / product.compareAtPrice) * 100,
                        )
                      : 0
                  const maxInst = !isPublished
                    ? full.settings.maxInstallments || 0
                    : 0
                  const optionValues = product.options?.[0]?.values.slice(0, 5)
                  const media = (
                    <>
                      <div className="shop-product-image">
                        {image(
                          product.image,
                          product.image ? product.name : 'Sem foto cadastrada',
                        )}
                        {(discountPct > 0 || product.badge) && (
                          <div className="shop-badges">
                            {discountPct > 0 && (
                              <span className="shop-badge shop-badge-discount">
                                -{discountPct}%
                              </span>
                            )}
                            {product.badge && (
                              <span className="shop-badge">{product.badge}</span>
                            )}
                          </div>
                        )}
                      </div>
                      <p className="shop-product-name">{product.name}</p>
                    </>
                  )
                  return (
                    <article className="shop-product" key={product.id}>
                      {commerceEnabled ? (
                        <a
                          href={'#produto-' + encodeURIComponent(product.id)}
                          className="shop-product-card-link"
                          aria-label={'Ver produto: ' + product.name}
                          onClick={(event) => {
                            event.preventDefault()
                            if (!onSelectComponent) viewProduct(product.id)
                          }}
                        >
                          {media}
                        </a>
                      ) : (
                        media
                      )}
                      {!!optionValues?.length && (
                        <p className="shop-card-options">
                          {optionValues.join(' · ')}
                        </p>
                      )}
                      <div className="shop-price-group">
                        <p className="shop-price">
                          {product.compareAtPrice &&
                          product.compareAtPrice > product.price ? (
                            <del>{formatBRL(product.compareAtPrice)}</del>
                          ) : null}
                          <strong>{formatBRL(product.price)}</strong>
                        </p>
                        {maxInst > 1 && product.price >= 60 && (
                          <p className="shop-installments">
                            {'até ' +
                              maxInst +
                              'x de ' +
                              formatBRL(product.price / maxInst) +
                              ' sem juros'}
                          </p>
                        )}
                      </div>
                      {commerceEnabled && (
                        <div className="shop-product-actions">
                          {product.options?.length ? (
                            <HardwareButton
                              size="sm"
                              variant="ghost"
                              fullWidth
                              onClick={() => {
                                if (!onSelectComponent) viewProduct(product.id)
                              }}
                            >
                              Escolher opções
                            </HardwareButton>
                          ) : (
                            <HardwareButton
                              size="sm"
                              variant="ghost"
                              fullWidth
                              disabled={availableFor(product) < 1}
                              onClick={() => addProduct(product)}
                            >
                              {product.stock === 0
                                ? 'Produto indisponível'
                                : 'Adicionar ao pedido'}
                            </HardwareButton>
                          )}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            ) : !catalogPending && (
              <div className="shop-empty">
                {selectedCategory || normalizedSearch || full.products.length
                  ? 'Nenhum produto encontrado neste filtro.'
                  : onAddPublicProduct ? 'Nenhum produto encontrado.' : 'Seu catálogo está vazio. Adicione produtos na aba Produtos.'}
              </div>
            )}
            {catalogFooter}
          </div>
        )
      case 'product-detail': {
        const productId = section.productId
        const product = productId
          ? leadProducts.find((item) => item.id === productId)
          : leadProducts[0]
        return (
          <PremiumProductDetails
            key={product?.id || section.id}
            product={product}
            section={section}
            publicCommerce={!!onAddPublicProduct}
            demo={demo}
            available={availableFor(product)}
            image={image}
            onAdd={addProduct}
          />
        )
      }
      case 'editorial-banner':
        return (
          <div className="shop-story" data-has-image={!!section.imageUrl || undefined}>
            {section.imageUrl && (
              <div className="shop-story-media">
                {image(section.imageUrl, section.imageAlt || section.title || full.name)}
              </div>
            )}
            <div className="shop-story-body">
              <h4><StoreEditorText section={section} field="title" /></h4>
              <div>
                <p><StoreEditorText section={section} field="subtitle" /></p>
                {section.ctaText && (
                  <StoreAction section={section} className="shop-story-link">{section.ctaText}</StoreAction>
                )}
              </div>
            </div>
          </div>
        )
      case 'benefits': {
        const icons = [CreditCard, Truck, RefreshCw, ShieldCheck]
        const labels = [
          'Pagamento facilitado',
          'Entrega rápida',
          'Troca fácil',
          'Compra segura',
        ]
        return (
          <div className="shop-benefits" aria-label={section.title}>
            {section.subtitle
              .split('\n')
              .filter(Boolean)
              .map((text, index) => {
                const Icon = icons[index % icons.length]
                return (
                  <div className="shop-benefit-item" key={index}>
                    <span className="shop-benefit-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <div>
                      <strong>{labels[index] || section.title}</strong>
                      <p>{text}</p>
                    </div>
                  </div>
                )
              })}
          </div>
        )
      }
      case 'footer':
        return (
          <footer className="shop-footer">
            <div className="shop-footer-columns">
              <div className="shop-footer-brand">
                <strong>{section.title || full.name}</strong>
                {section.subtitle ? (
                  <p><StoreEditorText section={section} field="subtitle" /></p>
                ) : full.description ? (
                  <p>{full.description}</p>
                ) : null}
                {full.settings.supportEmail && (
                  <p>{full.settings.supportEmail}</p>
                )}
                {full.settings.whatsapp && (
                  <p>Atendimento: {full.settings.whatsapp}</p>
                )}
              </div>
              {full.categories.length > 0 ? (
                <div>
                  <strong>Departamentos</strong>
                  <nav
                    className="shop-footer-links"
                    aria-label="Departamentos no rodapé"
                  >
                    {full.categories.slice(0, 5).map((category) => (
                      <a
                        key={category.id}
                        href="#produtos"
                        onClick={(event) => {
                          event.preventDefault()
                          selectCategory(category.id)
                        }}
                      >
                        {category.name}
                      </a>
                    ))}
                  </nav>
                </div>
              ) : !isPublished ? (
                <div>
                  <strong>Sobre a loja</strong>
                  <p>
                    {full.description ||
                      'Informações institucionais e canais de atendimento.'}
                  </p>
                </div>
              ) : null}
              <div>
                <strong>Atendimento</strong>
                {isPublished && full.settings.deliveryInstructions && (
                  <p>{full.settings.deliveryInstructions}</p>
                )}
                {!isPublished && full.settings.freeShippingThreshold > 0 && (
                  <p>
                    Frete grátis em compras acima de{' '}
                    {formatBRL(full.settings.freeShippingThreshold)}.
                  </p>
                )}
                <nav
                  className="shop-footer-links"
                  aria-label="Atendimento e políticas"
                >
                  {isPublished ? (
                    <>
                      <a
                        href={
                          '#/lojas/' +
                          encodeURIComponent(full.settings.slug) +
                          '/pedidos'
                        }
                      >
                        Acompanhar pedido
                      </a>
                      <a href="#/legal/privacidade">Privacidade</a>
                    </>
                  ) : (
                    <>
                      <a
                        href="#sacola"
                        onClick={(event) => {
                          event.preventDefault()
                          if (commerceEnabled) goTo('cart')
                        }}
                      >
                        Minha sacola
                      </a>
                      <a
                        href="#produtos"
                        onClick={(event) => {
                          event.preventDefault()
                          jumpToSection('products')
                        }}
                      >
                        Entregas e trocas
                      </a>
                    </>
                  )}
                </nav>
              </div>
              <div>
                <strong>Pagamento e segurança</strong>
                <div
                  className="shop-payment-tags"
                  aria-label="Meios de pagamento aceitos"
                >
                  <span>Pix</span>
                  <span>Cartão de crédito</span>
                  {!isPublished && full.settings.maxInstallments > 1 && (
                    <span>Até {full.settings.maxInstallments}x</span>
                  )}
                </div>
                <p className="shop-security-note">
                  <Lock size={13} aria-hidden="true" />
                  <span>Ambiente criptografado · Mercado Pago</span>
                </p>
              </div>
            </div>
            <div className="shop-footer-bar">
              <span>© {new Date().getFullYear()} {section.title || full.name}. Todos os direitos reservados.</span>
              <span>Tecnologia Syndetis Commerce</span>
            </div>
          </footer>
        )
      case 'newsletter':
        return (
          <div className="shop-extra">
            <h4><StoreEditorText section={section} field="title" /></h4>
            <p><StoreEditorText section={section} field="subtitle" /></p>
            {section.ctaText && (
              <StoreAction section={section} className="shop-action">{section.ctaText}</StoreAction>
            )}
          </div>
        )
      default:
        return <StoreFreeElement section={section} image={image} editing={!!onChangeComponent} paused={motionPaused} />
    }
  }
  function renderSection(section: StoreComponent) {
    return (
      <section
        key={section.id}
        className="shop-section"
        data-section-type={section.type}
        data-section-id={section.id}
        tabIndex={isPublished || demo ? -1 : undefined}
        onDragOver={onDropSection ? event => { event.preventDefault(); event.currentTarget.dataset.dropTarget = 'true' } : undefined}
        onDragLeave={onDropSection ? event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) delete event.currentTarget.dataset.dropTarget } : undefined}
        onDrop={onDropSection ? event => { event.preventDefault(); delete event.currentTarget.dataset.dropTarget; const id = event.dataTransfer.getData('application/x-syndetis-section'); if (id) onDropSection(id, section.id) } : undefined}
        data-selected={selectedComponentId === section.id || undefined}
        style={elementCss(section, frameDevice)}
      >
        {onSelectComponent && (
          <div className="shop-section-edit">
            <HardwareButton
              size="sm"
              iconOnly
              icon={<Pencil size={14} />}
              aria-label={'Editar ' + section.title.replace(/\n/g, ' ')}
              onClick={() => onSelectComponent(section.id)}
            />
          </div>
        )}
        {renderSectionTools?.(section)}
        {renderContent(section)}
      </section>
    )
  }
  const editing = onSelectComponent && onChangeComponent ? { select: (id: string) => onSelectComponent(id, true), change: onChangeComponent } : null
  const withInsert = (section: StoreComponent) => <div className="shop-editor-section-wrap" key={section.id}>{renderInsert?.(section.id)}{renderSection(section)}</div>
  const productSection = sections.find(section => section.type === 'product-detail')
  const detailProduct = full.products.find(item => item.id === detailProductId) ??
    leadProducts.find(item => item.id === detailProductId) ??
    leadProducts.find(item => item.id === productSection?.productId) ?? leadProducts[0]
  const detailContent = productSection ?? { id: 'product-page', type: 'product-detail' as const, title: 'Sobre o produto', subtitle: '', visible: true, variant: 'editorial' as const }
  const screenLabel = view === 'product' ? 'Detalhes do produto' : view === 'cart' ? 'Sua sacola' : view === 'order' ? 'Seu pedido' : 'Finalizar compra'
  return (
    <StoreEditing.Provider value={editing}>
      <div
        ref={storefrontRef}
        className="store-preview shop-template"
        role="region"
        aria-label={'Prévia visual de ' + full.name}
        tabIndex={0}
        data-store-template={preset.id}
        data-collection={preset.collection}
        data-custom-secondary={!!full.branding.secondaryColor || undefined}
        data-custom-highlight={!!full.branding.highlightColor || undefined}
        data-motion-layout={layout}
        data-mobile={mobile || undefined}
        data-frame-device={frameDevice}
        onClickCapture={event => { if(onSelectComponent && (event.target as HTMLElement).closest('a')) event.preventDefault() }}
        style={style}
      >
        <div className="shop-viewport">
          {showNavigation && <nav className="shop-commerce-nav" aria-label="Telas da prévia">
            {shopViews.map(([value, label]) => <HardwareButton key={value} size="sm"
              held={view === value} aria-current={view === value ? 'page' : undefined}
              onClick={() => goTo(value)}>{label}</HardwareButton>)}
          </nav>}
          {sections
            .filter((section) => section.type === 'announcement')
            .map(onChangeComponent ? withInsert : renderSection)}
          <header
            className="shop-header"
            data-header-mode={editorialHeader ? 'editorial' : 'retail'}
            style={headerTheme}
          >
            {view === 'store' && editorialHeader && (isPublished || demo) ? (
              <nav className="shop-header-links" aria-label="Navegação da loja">
                {([
                  ['categories', 'Departamentos'],
                  ['products', 'Coleção'],
                  ['footer', 'Atendimento'],
                ] as const)
                  .filter(([type]) =>
                    sections.some((section) => section.type === type),
                  )
                  .map(([type, label]) => (
                    <a
                      key={type}
                      href={'#secao-' + type}
                      className="shop-nav-link"
                      onClick={(event) => {
                        event.preventDefault()
                        jumpToSection(type)
                      }}
                    >
                      {label}
                    </a>
                  ))}
              </nav>
            ) : view === 'store' && editorialHeader && !isPublished ? (
              <div className="shop-header-links" aria-hidden="true">
                <span className="shop-nav-link">Novidades</span>
                <span className="shop-nav-link">Coleção</span>
              </div>
            ) : null}
            <strong className="shop-brand" data-verified={verified || undefined}>
              {isSafeImageSrc(full.branding.logoUrl) ? (
                <img src={full.branding.logoUrl} alt={full.name} decoding="async" />
              ) : (
                full.name
              )}
              {verified && <VerifiedBadge size="sm" />}
            </strong>
            {view === 'store' && demo && (
              <div className="showcase-search">
                <Field
                  type="search"
                  aria-label="Buscar produtos no modelo"
                  placeholder="O que você procura hoje?"
                  value={search}
                  onValueChange={setSearch}
                  size="sm"
                />
              </div>
            )}
            {view === 'store' && !demo && !isPublished && !editorialHeader && (
              <div className="shop-search-cue" aria-hidden="true">
                <Search size={15} />
                <span>Buscar por produto, departamento ou marca...</span>
              </div>
            )}
            {view === 'store' && !editorialHeader && isPublished && (
              <nav className="shop-header-links" aria-label="Navegação da loja">
                {([
                  ['categories', 'Departamentos'],
                  ['products', 'Produtos'],
                  ['footer', 'Atendimento'],
                ] as const)
                  .filter(([type]) =>
                    sections.some((section) => section.type === type),
                  )
                  .map(([type, label]) => (
                    <a
                      key={type}
                      href={'#secao-' + type}
                      className="shop-nav-link"
                      onClick={(event) => {
                        event.preventDefault()
                        jumpToSection(type)
                      }}
                    >
                      {label}
                    </a>
                  ))}
              </nav>
            )}
            {commerceEnabled ? (
              <div className="shop-bag">
                {headerAction}
                <HardwareButton
                  size="sm"
                  variant="ghost"
                  icon={<ShoppingBag size={17} />}
                  onClick={() => goTo('cart')}
                >
                  {'Sacola (' + cartCount + ')'}
                </HardwareButton>
              </div>
            ) : (
              <span className="shop-bag">
                <ShoppingBag size={17} aria-hidden="true" />
                <span>Sacola (0)</span>
              </span>
            )}
          </header>
          {view === 'store' &&
            full.categories.length > 0 &&
            layout !== 'catalog' && (
              <nav
                className="shop-department-bar"
                aria-label="Departamentos"
                style={headerTheme}
              >
                <a
                  href="#produtos"
                  className="shop-dept-link"
                  data-active={!selectedCategory || undefined}
                  aria-current={
                    !selectedCategory && canFilterCategory ? 'true' : undefined
                  }
                  onClick={(event) => {
                    event.preventDefault()
                    if (onSelectPublicCategory) onSelectPublicCategory('')
                    else if (demo) setDemoCategory('')
                    jumpToSection('products')
                  }}
                >
                  Novidades
                </a>
                {full.categories.map((category) => {
                  const active = selectedCategory === category.id
                  return (
                    <a
                      key={category.id}
                      href="#produtos"
                      className="shop-dept-link"
                      data-active={active || undefined}
                      aria-current={active ? 'true' : undefined}
                      onClick={(event) => {
                        event.preventDefault()
                        selectCategory(category.id)
                      }}
                    >
                      {category.name}
                    </a>
                  )
                })}
                {hasOffers && (
                  <a
                    href="#produtos"
                    className="shop-dept-link shop-dept-offers"
                    data-active={
                      selectedCategory === '__offers__' || undefined
                    }
                    aria-current={
                      selectedCategory === '__offers__' ? 'true' : undefined
                    }
                    onClick={(event) => {
                      event.preventDefault()
                      selectCategory('__offers__')
                    }}
                  >
                    Ofertas
                  </a>
                )}
              </nav>
            )}
          {view === 'store' ? <>
            {sections.filter(section => section.type !== 'announcement').map(onChangeComponent ? withInsert : renderSection)}
            {renderInsert?.()}
          </> : <><section className="shop-commerce-page" ref={commerceRef} tabIndex={-1} aria-label={screenLabel}>
            <div><HardwareButton variant="ghost" onClick={() => goTo(view === 'checkout' ? 'cart' : 'store')}>
              {view === 'checkout' ? 'Voltar à sacola' : 'Voltar à vitrine'}
            </HardwareButton></div>
            {(view !== 'product' || !detailProduct) && <h2>{screenLabel}</h2>}
            {!publicCart && <p>Prévia da jornada de compra</p>}
            {view === 'order' && orderReview}
            {view === 'product' && <PremiumProductDetails key={detailProduct?.id || 'empty'} product={detailProduct}
              section={detailContent} page demo={!publicCart} publicCommerce={!!publicCart}
              available={availableFor(detailProduct)}
              image={image} onAdd={addProduct} />}
            {view === 'cart' && <StoreCart lines={cartLines} image={image} threshold={publicCart ? undefined : full.settings.freeShippingThreshold}
              onQuantity={publicCart?.onQuantity ?? ((key, quantity) => setCart(previous => setPreviewQuantity(previous, key, quantity)))}
              onBrowse={() => goTo('store')} onCheckout={() => goTo('checkout')} />}
            {view === 'checkout' && (cartLines.length ? publicCart?.checkout ?? (
              <div className="shop-commerce-columns">
                <section className="shop-commerce-panel" aria-label="Entrega de exemplo">
                  <h3>Entrega</h3><p>Endereço de exemplo</p><strong>Rua da Vitrine, 120 · São Paulo/SP</strong>
                  <h3>Pagamento</h3><p>O pagamento é realizado no ambiente seguro do Mercado Pago.</p>
                </section>
                <aside className="shop-commerce-panel" aria-label="Resumo do pedido de exemplo">
                  <h3>Seu pedido</h3>
                  <ul className="line-list">{cartLines.map(line => <li key={line.key}>
                    <span>{line.quantity} × {line.name}</span><strong>{formatBRL(line.price * line.quantity)}</strong>
                  </li>)}</ul>
                  <p className="shop-commerce-total"><span>Subtotal</span><strong>{formatBRL(previewSubtotal(cart))}</strong></p>
                  <HardwareButton disabled fullWidth>Revisar pedido e pagar</HardwareButton>
                  <p>Esta prévia não cria pedidos nem cobranças.</p>
                </aside>
              </div>
            ) : <div className="shop-empty"><p>Adicione um produto para ver o resumo do pedido.</p>
              <HardwareButton onClick={() => goTo('store')}>Ver produtos</HardwareButton></div>)}
          </section>
          {sections.filter(section => section.type === 'footer').map(renderSection)}
          </>}
        </div>
      </div>
    </StoreEditing.Provider>
  )
}
