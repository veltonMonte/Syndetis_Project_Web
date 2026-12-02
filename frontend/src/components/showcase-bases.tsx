import { StoreEditorText } from '@/components/store-editor-text'
import { StoreAction } from '@/components/store-action'
import type { CSSProperties, ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import {
  formatBRL,
  type StoreComponent,
  type StoreProduct,
  type StoreTemplate,
} from '@/lib/maker'
import './showcase-bases.css'

type Props = {
  section: StoreComponent
  preset: StoreTemplate
  name: string
  products: StoreProduct[]
  isPublished?: boolean
  image: (src?: string, alt?: string) => ReactNode
}
export function ShowcaseBase({
  section,
  preset,
  name,
  products,
  isPublished = false,
  image,
}: Props) {
  const layout = preset.cinematic!.layout
  const selected = section.productIds?.[0]
    ? products.find((product) => product.id === section.productIds![0])
    : products[0]
  const src = section.imageUrl || selected?.image
  const showMedia = !!src || !isPublished
  const picture = (className: string) =>
    showMedia ? (
      <div className={'showcase-photo ' + className}>
        {image(
          src,
          section.imageAlt || selected?.name || name,
        )}
      </div>
    ) : null
  const facts = (section.facts || []).filter(
    (fact) => fact.label.trim() || fact.value.trim(),
  )
  const action = section.ctaText ? (
    <StoreAction section={section} className="showcase-action">
      {section.ctaText}
      <ArrowUpRight size={15} aria-hidden="true" />
    </StoreAction>
  ) : null
  const frameProps = {
    'data-image-mode': section.imagePresentation || 'photo',
    'data-no-media': !showMedia || undefined,
    style: {
      '--showcase-image-fit':
        section.imageFit || (layout === 'technical' ? 'contain' : 'cover'),
    } as CSSProperties,
  }
  if (layout === 'editorial')
    return (
      <div className="showcase-editorial" {...frameProps}>
        <div className="showcase-editorial-copy">
          <h3><StoreEditorText section={section} field="title" /></h3>
          {section.subtitle && <p><StoreEditorText section={section} field="subtitle" /></p>}
          {action}
        </div>
        {picture('showcase-editorial-photo')}
      </div>
    )
  if (layout === 'mosaic')
    return (
      <div className="showcase-mosaic" {...frameProps}>
        <div className="showcase-mosaic-lead">
          <h3><StoreEditorText section={section} field="title" /></h3>
          {section.subtitle && <p><StoreEditorText section={section} field="subtitle" /></p>}
          {action}
        </div>
        {picture('showcase-mosaic-photo')}
      </div>
    )
  if (layout === 'technical')
    return (
      <div className="showcase-technical" {...frameProps}>
        <div className="showcase-technical-summary">
          <h3><StoreEditorText section={section} field="title" /></h3>
          {selected && (
            <p className="showcase-technical-subtitle">{selected.name}</p>
          )}
          {(facts.length > 0 || !isPublished) && (
            <div className="showcase-technical-facts">
              <h4>Especificações</h4>
              {facts.length ? (
                <dl>
                  {facts.map((fact, index) => (
                    <div key={index}>
                      <dt>{fact.label}</dt>
                      <dd>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="showcase-hint">Adicione até 3 especificações no painel lateral.</p>
              )}
            </div>
          )}
          <div className="showcase-technical-purchase">
            {selected && <strong>{formatBRL(selected.price)}</strong>}
            {action}
          </div>
        </div>
        {picture('showcase-technical-photo')}
        {(section.subtitle || selected?.description || !isPublished) && (
          <div className="showcase-technical-description">
            <h4>Resumo</h4>
            <p>
              <StoreEditorText
                section={section}
                field="subtitle"
                fallback={selected?.description || ''}
              />
            </p>
          </div>
        )}
      </div>
    )
  if (layout === 'catalog')
    return (
      <div className="showcase-catalog-banner" {...frameProps}>
        <div>
          <h3><StoreEditorText section={section} field="title" /></h3>
          {section.subtitle && <p><StoreEditorText section={section} field="subtitle" /></p>}
          {action}
        </div>
        {picture('showcase-catalog-photo')}
      </div>
    )
  return (
    <div className="showcase-immersive" {...frameProps}>
      {picture('showcase-immersive-photo')}
      <div className="showcase-immersive-copy">
        <h3><StoreEditorText section={section} field="title" /></h3>
        {section.subtitle && <p><StoreEditorText section={section} field="subtitle" /></p>}
        {action}
      </div>
    </div>
  )
}
