import { useEffect, useId, useRef, useState } from 'react'
import { ImageOff, Plus } from 'lucide-react'
import { Field } from '@/components/echo/field'
import { Textarea } from '@/components/echo/textarea'
import { HardwareButton } from '@/components/echo/hardware-button'
import { Panel } from '@/components/echo/panel'
import { Stack } from '@/components/echo/layout'
import { Select } from '@/components/echo/select'
import { Pagination } from '@/components/echo/pagination'
import { ImageUpload } from '@/components/image-upload'
import { core, json, money } from '@/lib/api'
import { useAction, useResource } from '@/lib/hooks'
import { slugify } from '@/lib/maker'
import type { Inventory, Page, Product } from '@/lib/types'
import './store-catalog.css'

type Category = { id: string; name: string; slug: string; position: number }
const empty = { name: '', sku: '', price: '', description: '', imageUrl: '', categoryId: '', active: true }

export function StoreCatalog({ storeId }: { storeId: string }) {
  const [page, setPage] = useState(1)
  const products = useResource<Page<Product>>(`/stores/${storeId}/products?page=${page - 1}`)
  const categories = useResource<Category[]>(`/stores/${storeId}/categories`)
  const inventory = useResource<Inventory[]>(`/stores/${storeId}/inventory`)
  const [form, setForm] = useState(empty)
  const [showProductForm, setShowProductForm] = useState(false)
  const productFormRef = useRef<HTMLHeadingElement>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [categoryName, setCategoryName] = useState('')
  const [units, setUnits] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({})
  // Input mistakes are said on the field that has them, which also gets focus; the alert is for the server.
  const [priceError, setPriceError] = useState<string>()
  const [unitErrors, setUnitErrors] = useState<Record<string, string | undefined>>({})
  const priceInput = useRef<HTMLInputElement>(null)
  const unitInputs = useRef<Record<string, HTMLInputElement | null>>({})
  const action = useAction()
  const uid = useId()
  useEffect(() => {
    if (showProductForm) productFormRef.current?.focus()
  }, [showProductForm, editing])
  const refresh = () => {
    products.reload()
    inventory.reload()
  }
  const closeForm = () => {
    setEditing(null)
    setForm(empty)
    setPriceError(undefined)
    setShowProductForm(false)
  }
  const loadError = action.error || products.error || categories.error || inventory.error
  const list = products.data?.content || []
  return (
    <Stack gap={9}>
      <div className="catalog-head">
        <div>
          <h2 className="store-section-title">Produtos e estoque</h2>
          <p>Gerencie os produtos à venda e as unidades disponíveis para pedidos.</p>
        </div>
        <div className="catalog-head-actions">
          <HardwareButton variant="ghost" href="#/criar">
            Voltar ao Maker
          </HardwareButton>
          <HardwareButton
            variant="primary"
            icon={<Plus size={16} />}
            disabled={showProductForm && !editing}
            onClick={() => {
              setForm(empty)
              setEditing(null)
              setPriceError(undefined)
              setShowProductForm(true)
            }}
          >
            Novo produto
          </HardwareButton>
        </div>
      </div>

      {showProductForm && (
        <Panel variant="glass" className="store-panel">
          <section aria-labelledby="catalog-product-form">
            <h3 id="catalog-product-form" className="catalog-form-title" tabIndex={-1} ref={productFormRef}>
              {editing ? 'Editar produto' : 'Cadastrar produto'}
            </h3>
            <form
              className="catalog-form"
              onSubmit={(event) => {
                event.preventDefault()
                const price = Number(form.price.replace(',', '.'))
                if (!Number.isFinite(price) || price <= 0) {
                  setPriceError('Informe um preço maior que zero, como 49,90.')
                  priceInput.current?.focus()
                  return
                }
                void action.run(async () => {
                  await core(`/stores/${storeId}/products${editing ? '/' + editing : ''}`, {
                    method: editing ? 'PUT' : 'POST',
                    body: json({
                      ...form,
                      name: form.name.trim(),
                      sku: form.sku.trim(),
                      price,
                      imageUrl: form.imageUrl || null,
                      categoryId: form.categoryId || null,
                    }),
                  })
                  closeForm()
                  setMessage('Produto salvo. Confira as unidades disponíveis para venda.')
                  refresh()
                })
              }}
            >
              <div className="catalog-form-fields">
                <div className="catalog-form-wide">
                  <Field
                    label="Nome do produto no catálogo"
                    required
                    minLength={2}
                    maxLength={160}
                    value={form.name}
                    onValueChange={(name) => setForm({ ...form, name })}
                  />
                </div>
                <Field
                  ref={priceInput}
                  label="Preço de venda (R$)"
                  inputMode="decimal"
                  required
                  value={form.price}
                  error={priceError}
                  onValueChange={(price) => {
                    setForm({ ...form, price })
                    setPriceError(undefined)
                  }}
                />
                <Field
                  label="SKU do produto"
                  required
                  maxLength={100}
                  value={form.sku}
                  description="Código que identifica o produto no seu estoque."
                  onValueChange={(sku) => setForm({ ...form, sku })}
                />
                <div className="catalog-form-select">
                  <span className="control-label" id={uid + '-category'}>
                    Categoria do produto
                  </span>
                  <Select
                    aria-labelledby={uid + '-category'}
                    value={form.categoryId || 'none'}
                    options={[
                      { value: 'none', label: 'Sem categoria' },
                      ...(categories.data || []).map((item) => ({ value: item.id, label: item.name })),
                    ]}
                    onValueChange={(value) =>
                      setForm({ ...form, categoryId: value === 'none' ? '' : value || '' })
                    }
                  />
                </div>
                <div className="catalog-form-select">
                  <span className="control-label" id={uid + '-status'}>
                    Disponibilidade do produto
                  </span>
                  <Select
                    aria-labelledby={uid + '-status'}
                    value={form.active ? 'active' : 'inactive'}
                    options={[
                      { value: 'active', label: 'Ativo na loja' },
                      { value: 'inactive', label: 'Inativo' },
                    ]}
                    onValueChange={(value) => setForm({ ...form, active: value === 'active' })}
                  />
                </div>
                <div className="catalog-form-wide">
                  <Textarea
                    label="Descrição do produto"
                    maxLength={10000}
                    value={form.description}
                    onValueChange={(description) => setForm({ ...form, description })}
                  />
                </div>
              </div>
              <div className="catalog-form-photo">
                <ImageUpload
                  label="Foto do produto"
                  shape="square"
                  storeId={storeId}
                  value={form.imageUrl}
                  onChange={(imageUrl) => setForm({ ...form, imageUrl })}
                />
              </div>
              <div className="catalog-form-actions">
                <HardwareButton type="submit" variant="primary" disabled={action.busy}>
                  {editing ? 'Salvar produto' : 'Cadastrar produto real'}
                </HardwareButton>
                <HardwareButton variant="ghost" onClick={closeForm}>
                  Cancelar
                </HardwareButton>
              </div>
            </form>
          </section>
        </Panel>
      )}

      {loadError && (
        <div className="catalog-problem" role="alert">
          <p>{loadError}</p>
          <HardwareButton
            onClick={() => {
              refresh()
              categories.reload()
            }}
          >
            Tentar carregar catálogo novamente
          </HardwareButton>
        </div>
      )}
      <p className="catalog-message" role="status">
        {message}
      </p>

      {products.loading ? (
        <p role="status">Carregando catálogo…</p>
      ) : (
        !list.length && (
          <Panel variant="glass" className="store-panel catalog-empty">
            <h3>Nenhum produto cadastrado nesta página.</h3>
            <p>Use “Novo produto” para cadastrar o primeiro item da loja.</p>
          </Panel>
        )
      )}

      {list.length > 0 && (
        <ul className="catalog-grid" aria-label="Produtos cadastrados">
          {list.map((product) => {
            const available = inventory.data?.find((item) => item.productId === product.id)?.available
            const photo = product.imageUrl && !brokenPhotos[product.id] ? product.imageUrl : ''
            return (
              <li key={product.id} className="catalog-item">
                <section aria-labelledby={uid + '-product-' + product.id}>
                  <div className="catalog-thumb">
                    {photo ? (
                      <img
                        src={photo}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        onError={() => setBrokenPhotos((current) => ({ ...current, [product.id]: true }))}
                      />
                    ) : (
                      <ImageOff size={22} aria-hidden="true" />
                    )}
                  </div>
                  <div className="catalog-item-body">
                    <h3 id={uid + '-product-' + product.id}>{product.name}</h3>
                    <p>
                      {money(product.price)} · {product.active === false ? 'Inativo' : 'Ativo'} · Disponíveis:{' '}
                      {available ?? 'Não informado'}
                    </p>
                    <form
                      className="catalog-stock"
                      onSubmit={(event) => {
                        event.preventDefault()
                        const delta = Number(units[product.id])
                        if (!Number.isInteger(delta) || delta < 1 || delta > 100000) {
                          setUnitErrors({ ...unitErrors, [product.id]: 'Informe de 1 a 100.000 unidades inteiras.' })
                          unitInputs.current[product.id]?.focus()
                          return
                        }
                        void action.run(async () => {
                          await core(`/stores/${storeId}/inventory/${product.id}/movements`, {
                            method: 'POST',
                            body: json({ delta, reason: 'Entrada pelo painel do lojista' }),
                          })
                          setUnits({ ...units, [product.id]: '' })
                          setMessage('Estoque atualizado.')
                          inventory.reload()
                        })
                      }}
                    >
                      <Field
                        ref={(node) => {
                          unitInputs.current[product.id] = node
                        }}
                        size="sm"
                        label={'Adicionar unidades de ' + product.name}
                        inputMode="numeric"
                        required
                        value={units[product.id] || ''}
                        error={unitErrors[product.id]}
                        onValueChange={(value) => {
                          setUnits({ ...units, [product.id]: value })
                          setUnitErrors({ ...unitErrors, [product.id]: undefined })
                        }}
                      />
                      <HardwareButton size="sm" type="submit" disabled={action.busy}>
                        Adicionar estoque
                      </HardwareButton>
                    </form>
                    <div>
                      <HardwareButton
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditing(product.id)
                          setPriceError(undefined)
                          setForm({
                            name: product.name,
                            sku: product.sku,
                            price: String(product.price),
                            description: product.description || '',
                            imageUrl: product.imageUrl || '',
                            categoryId: product.categoryId || '',
                            active: product.active !== false,
                          })
                          setShowProductForm(true)
                        }}
                      >
                        Editar {product.name}
                      </HardwareButton>
                    </div>
                  </div>
                </section>
              </li>
            )
          })}
        </ul>
      )}
      {(products.data?.totalPages || 1) > 1 && (
        <Pagination
          page={page}
          count={products.data?.totalPages || 1}
          onPageChange={setPage}
          aria-label="Páginas do catálogo"
        />
      )}

      <Panel variant="glass" className="store-panel">
        <section aria-labelledby="catalog-categories">
          <h3 id="catalog-categories" className="catalog-form-title">
            Categorias da loja
          </h3>
          {!!categories.data?.length && (
            <ul className="catalog-categories" aria-label="Categorias cadastradas">
              {categories.data.map((item) => (
                <li key={item.id} className="status-chip" data-tone="plain">
                  {item.name}
                </li>
              ))}
            </ul>
          )}
          <form
            className="catalog-category-form"
            onSubmit={(event) => {
              event.preventDefault()
              void action.run(async () => {
                await core(`/stores/${storeId}/categories`, {
                  method: 'POST',
                  body: json({
                    name: categoryName.trim(),
                    slug: slugify(categoryName),
                    position: categories.data?.length || 0,
                  }),
                })
                setCategoryName('')
                setMessage('Categoria cadastrada.')
                categories.reload()
              })
            }}
          >
            <Field
              label="Nova categoria"
              value={categoryName}
              onValueChange={setCategoryName}
              required
              minLength={2}
              maxLength={100}
            />
            <HardwareButton type="submit" disabled={action.busy}>
              Cadastrar categoria
            </HardwareButton>
          </form>
        </section>
      </Panel>
    </Stack>
  )
}
