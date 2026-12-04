import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { safeUrl } from '@/lib/editor-document'
import { TemplateCard } from '@/components/template-card'
import { HardwareButton } from '@/components/echo/hardware-button'
import { Field } from '@/components/echo/field'
import { ImageUpload } from '@/components/image-upload'
import { Select } from '@/components/echo/select'
import { Grid, Stack } from '@/components/echo/layout'
import { templateCollections, type Template } from '@/lib/maker'

export interface CreationDetails { name: string; logo: string; segment: string }
export const SEGMENTS = [
  {value:'general',label:'Multimarcas ou outro segmento'},
  {value:'fashion',label:'Moda e acessórios'},
  {value:'home',label:'Casa e decoração'},
  {value:'care',label:'Beleza e cuidados'},
  {value:'food',label:'Alimentos e bebidas'},
  {value:'technology',label:'Tecnologia e utilidades'},
]
export const SEGMENT_COPY: Record<string,{title:string;subtitle:string}> = {
  fashion:{title:'Encontre o seu próximo favorito.',subtitle:'Modelagens, tecidos e tamanhos disponíveis para pronta-entrega.'},
  home:{title:'Peças para viver a casa.',subtitle:'Objetos funcionais para mesa, sala e rotina diária.'},
  care:{title:'Rotina diária de cuidado.',subtitle:'Fórmulas e itens essenciais com composição e modo de uso detalhados.'},
  food:{title:'Produção fresca em pequenos lotes.',subtitle:'Ingredientes selecionados e preparo artesanal.'},
  technology:{title:'Equipamentos e acessórios do dia a dia.',subtitle:'Especificações técnicas completas e estoque atualizado.'},
}
export function MakerCreationGuide({ initialName, intent, storeId, onFinish, onExit }: { initialName: string; intent?: Template | null; storeId?: string; onFinish: (template:Template,details:CreationDetails)=>void; onExit: () => void }) {
  const [step,setStep] = useState(1)
  const [segment,setSegment] = useState('general')
  const [template,setTemplate] = useState<Template | null>(intent || null)
  const [name,setName] = useState(initialName === 'Minha loja' ? '' : initialName)
  const [logo,setLogo] = useState('')
  const [error,setError] = useState('')
  function finish() {
    if(name.trim().length<2) { setError('Informe um nome com pelo menos 2 caracteres.'); return }
    if(!safeUrl.safeParse(logo).success) { setError('Não foi possível usar o logo enviado. Envie a imagem de novo.'); return }
    if(template) onFinish(template,{name:name.trim(),logo,segment})
  }
  return <Stack gap={9}>
    {/* One way back, always in the same place: the previous step, or the options before the guide. */}
    <div><HardwareButton variant="ghost" icon={<ArrowLeft size={16} />} onClick={()=>step===1 ? onExit() : setStep(step-1)}>{step===1 ? 'Voltar às opções' : step===2 ? 'Voltar ao segmento' : 'Voltar aos visuais'}</HardwareButton></div>
    <ol className="maker-guide-steps" aria-label="Etapas de criação">{['O que você vende','Escolha um visual','Nome e logo'].map((label,index)=><li key={label} aria-current={step===index+1 ? 'step' : undefined}><span>{index+1}</span>{label}</li>)}</ol>
    {step===1 && <Stack gap={8}>
      <h2>O que você vende?</h2><p>O segmento ajuda a preparar os textos. Qualquer visual serve, e tudo muda depois.</p>
      <Select aria-label="Segmento da loja" value={segment} options={SEGMENTS} onValueChange={value=>{if(value)setSegment(value)}}/>
      <p>Os exemplos aparecem somente na prévia. Seu catálogo real começa vazio.</p>
      <HardwareButton variant="primary" onClick={()=>setStep(2)}>Escolher visual</HardwareButton>
    </Stack>}
    {step===2 && <>
      <div>{templateCollections.map(collection=><section className="template-collection" key={collection.id}><h2>{collection.title}</h2><p>{collection.description}</p><Grid minItemWidth="max(18rem, calc((100% - var(--echo-space-9) * 2) / 3))" gap={9}>{collection.templates.map(item=><TemplateCard key={item.id} template={item} name={name || 'Sua marca'} onChoose={()=>{setTemplate(item.id);setStep(3)}}/>)}</Grid></section>)}</div>
    </>}
    {step===3 && <Stack gap={8}>
      <h2>Agora, a sua marca</h2><p>Visual escolhido: {templateCollections.flatMap(collection=>collection.templates).find(item=>item.id===template)?.name}</p>
      <Field label="Nome da sua loja" value={name} onValueChange={value=>{setName(value);setError('')}} maxLength={60} autoComplete="organization" placeholder="Digite o nome da sua marca"/>
      <ImageUpload label="Logo da loja (opcional)" shape="square" storeId={storeId} value={logo} onChange={value=>{setLogo(value);setError('')}} description="JPG, PNG ou WebP, até 8 MB. Dá para adicionar depois."/>
      {error && <p role="alert">{error}</p>}
      <HardwareButton variant="primary" onClick={finish}>Abrir minha loja no Maker</HardwareButton>
    </Stack>}
  </Stack>
}
