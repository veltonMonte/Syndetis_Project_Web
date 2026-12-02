import { useEffect, useId, useRef, useState } from 'react'
import { Field } from '@/components/echo/field'
import { Textarea } from '@/components/echo/textarea'
import { HardwareButton } from '@/components/echo/hardware-button'
import { Stack } from '@/components/echo/layout'
import { Select } from '@/components/echo/select'
import { Pagination } from '@/components/echo/pagination'
import { core, json, money } from '@/lib/api'
import { useAction, useResource } from '@/lib/hooks'
import { slugify } from '@/lib/maker'
import type { Inventory, Page, Product } from '@/lib/types'

type Category = { id:string; name:string; slug:string; position:number }
const empty = {name:'',sku:'',price:'',description:'',imageUrl:'',categoryId:'',active:true}
export function StoreCatalog({storeId}:{storeId:string}) {
  const [page,setPage]=useState(1)
  const products=useResource<Page<Product>>(`/stores/${storeId}/products?page=${page-1}`)
  const categories=useResource<Category[]>(`/stores/${storeId}/categories`)
  const inventory=useResource<Inventory[]>(`/stores/${storeId}/inventory`)
  const [form,setForm]=useState(empty)
  const [showProductForm,setShowProductForm]=useState(false)
  const productFormRef=useRef<HTMLHeadingElement>(null)
  const [editing,setEditing]=useState<string|null>(null)
  const [categoryName,setCategoryName]=useState('')
  const [units,setUnits]=useState<Record<string,string>>({})
  const [message,setMessage]=useState('')
  // Input mistakes are said on the field that has them, which also gets focus; the alert is for the server.
  const [priceError,setPriceError]=useState<string>()
  const [unitErrors,setUnitErrors]=useState<Record<string,string|undefined>>({})
  const priceInput=useRef<HTMLInputElement>(null)
  const unitInputs=useRef<Record<string,HTMLInputElement|null>>({})
  const action=useAction()
  const uid=useId()
  useEffect(()=>{
    if(showProductForm)productFormRef.current?.focus()
  },[showProductForm,editing])
  const refresh=()=>{products.reload();inventory.reload()}
  return <Stack gap={9}>
    <h2>Produtos e estoque</h2>
    <p>Gerencie os produtos à venda e as unidades disponíveis para pedidos.</p>
    <Stack direction="row" gap={6}>
      <HardwareButton variant="primary" disabled={showProductForm && !editing} onClick={()=>{setForm(empty);setEditing(null);setShowProductForm(true)}}>Novo produto</HardwareButton>
      <HardwareButton variant="ghost" href="#/criar">Voltar ao Maker</HardwareButton>
    </Stack>
    {showProductForm && <section aria-labelledby="catalog-product-form">
      <h3 id="catalog-product-form" tabIndex={-1} ref={productFormRef}>{editing ? 'Editar produto' : 'Cadastrar produto'}</h3>
      <form onSubmit={event=>{event.preventDefault()
        const price=Number(form.price.replace(',','.'))
        if(!Number.isFinite(price) || price<=0){setPriceError('Informe um preço maior que zero, como 49,90.');priceInput.current?.focus();return}
        void action.run(async()=>{
        await core(`/stores/${storeId}/products${editing ? '/'+editing : ''}`,{method:editing?'PUT':'POST',body:json({...form,name:form.name.trim(),sku:form.sku.trim(),price,imageUrl:form.imageUrl || null,categoryId:form.categoryId || null})})
        setForm(empty);setEditing(null);setShowProductForm(false);setMessage('Produto salvo. Confira as unidades disponíveis para venda.');refresh()
      })}}><Stack gap={6}>
        <Field label="Nome do produto no catálogo" required minLength={2} maxLength={160} value={form.name} onValueChange={name=>setForm({...form,name})}/>
        <Field label="SKU do produto" required maxLength={100} value={form.sku} onValueChange={sku=>setForm({...form,sku})}/>
        <Field ref={priceInput} label="Preço de venda (R$)" inputMode="decimal" required value={form.price} error={priceError} onValueChange={price=>{setForm({...form,price});setPriceError(undefined)}}/>
        <Field label="Foto do produto (URL)" type="url" maxLength={2048} value={form.imageUrl} onValueChange={imageUrl=>setForm({...form,imageUrl})}/>
        <Textarea label="Descrição do produto" maxLength={10000} value={form.description} onValueChange={description=>setForm({...form,description})}/>
        <div><span className="control-label" id={uid + "-category"}>Categoria do produto</span><Select aria-labelledby={uid + "-category"} value={form.categoryId || 'none'} options={[{value:'none',label:'Sem categoria'},...(categories.data||[]).map(item=>({value:item.id,label:item.name}))]} onValueChange={value=>setForm({...form,categoryId:value==='none'?'':value || ''})}/></div>
        <div><span className="control-label" id={uid + "-status"}>Disponibilidade do produto</span><Select aria-labelledby={uid + "-status"} value={form.active?'active':'inactive'} options={[{value:'active',label:'Ativo na loja'},{value:'inactive',label:'Inativo'}]} onValueChange={value=>setForm({...form,active:value==='active'})}/></div>
        <HardwareButton type="submit" variant="primary" disabled={action.busy}>{editing?'Salvar produto':'Cadastrar produto real'}</HardwareButton>
        <HardwareButton variant="ghost" onClick={()=>{setEditing(null);setForm(empty);setShowProductForm(false)}}>Cancelar</HardwareButton>
      </Stack></form>
    </section>}
    {(action.error || products.error || categories.error || inventory.error) && <div role="alert"><p>{action.error || products.error || categories.error || inventory.error}</p><HardwareButton onClick={()=>{refresh();categories.reload()}}>Tentar carregar catálogo novamente</HardwareButton></div>}
    <p role="status">{message}</p>
    {products.loading ? <p role="status">Carregando catálogo…</p> : !products.data?.content.length && <p>Nenhum produto cadastrado nesta página.</p>}
    {(products.data?.content || []).map(product=><section key={product.id}>
      <h3>{product.name}</h3><p>{money(product.price)} · {product.active===false?'Inativo':'Ativo'} · Disponíveis: {inventory.data?.find(item=>item.productId===product.id)?.available ?? 'Não informado'}</p>
      <HardwareButton onClick={()=>{setEditing(product.id);setForm({name:product.name,sku:product.sku,price:String(product.price),description:product.description || '',imageUrl:product.imageUrl || '',categoryId:product.categoryId || '',active:product.active!==false});setShowProductForm(true)}}>Editar {product.name}</HardwareButton>
      <form onSubmit={event=>{event.preventDefault()
        const delta=Number(units[product.id])
        if(!Number.isInteger(delta)||delta<1||delta>100000){setUnitErrors({...unitErrors,[product.id]:'Informe de 1 a 100.000 unidades inteiras.'});unitInputs.current[product.id]?.focus();return}
        void action.run(async()=>{
        await core(`/stores/${storeId}/inventory/${product.id}/movements`,{method:'POST',body:json({delta,reason:'Entrada pelo painel do lojista'})})
        setUnits({...units,[product.id]:''});setMessage('Estoque atualizado.');inventory.reload()
      })}}><Stack gap={6}>
        <Field ref={node=>{unitInputs.current[product.id]=node}} label={'Adicionar unidades de '+product.name} inputMode="numeric" required value={units[product.id] || ''} error={unitErrors[product.id]} onValueChange={value=>{setUnits({...units,[product.id]:value});setUnitErrors({...unitErrors,[product.id]:undefined})}}/>
        <HardwareButton type="submit" disabled={action.busy}>Adicionar estoque</HardwareButton>
      </Stack></form>
    </section>)}
    <Pagination page={page} count={products.data?.totalPages || 1} onPageChange={setPage} aria-label="Páginas do catálogo"/>
    <section aria-labelledby="catalog-categories">
      <h3 id="catalog-categories">Categorias da loja</h3>
      <form onSubmit={event=>{event.preventDefault();void action.run(async()=>{
        await core(`/stores/${storeId}/categories`,{method:'POST',body:json({name:categoryName.trim(),slug:slugify(categoryName),position:categories.data?.length || 0})})
        setCategoryName('');setMessage('Categoria cadastrada.');categories.reload()
      })}}><Stack gap={6}>
        <Field label="Nova categoria" value={categoryName} onValueChange={setCategoryName} required minLength={2} maxLength={100}/>
        <HardwareButton type="submit" disabled={action.busy}>Cadastrar categoria</HardwareButton>
      </Stack></form>
    </section>
  </Stack>
}
