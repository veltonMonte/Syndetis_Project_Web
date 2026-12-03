import { useEffect, useRef, useState } from 'react'
import { Eye } from 'lucide-react'
import { Card } from '@/components/echo/card'
import { HardwareButton } from '@/components/echo/hardware-button'
import { Modal } from '@/components/echo/modal'
import { Segmented } from '@/components/echo/segmented'
import { Stack } from '@/components/echo/layout'
import { StorePreviewFrame } from '@/components/store-preview-frame'
import { templateShowcase } from '@/lib/store-templates'
import { type LayoutConfig, type StoreTemplate } from '@/lib/maker'

export function TemplateCard({
  template,
  onChoose,
  name,
  headingLevel = 3,
}: {
  template: StoreTemplate
  onChoose: () => void
  name?: string
  headingLevel?: 2 | 3 | 4
}) {
  const [device, setDevice] = useState<'desktop' | 'phone'>(() =>
    window.matchMedia('(max-width: 760px)').matches ? 'phone' : 'desktop',
  )
  const showcase = templateShowcase(template.id, name)
  return (
    <Card
      variant="screen"
      headingLevel={headingLevel}
      title={template.name}
      description={
        <span className="template-card-description">{template.category}</span>
      }
      media={
        <TemplateThumbnail config={showcase} />
      }
      footer={
        <div className="template-card-actions">
          <HardwareButton fullWidth onClick={onChoose}>
            Usar {template.name}
          </HardwareButton>
          <Modal
            size="lg"
            title={'Prévia de ' + template.name}
            description="Vitrine demonstrativa. Ao usar este modelo, sua loja começa limpa para cadastrar seus próprios produtos, categorias e imagens no Maker."
            trigger={
              <HardwareButton
                variant="ghost"
                icon={<Eye size={16} />}
                aria-label={'Pré-visualizar ' + template.name}
              >
                Pré-visualizar
              </HardwareButton>
            }
          >
            <Stack gap={8}>
              <Segmented
                aria-label="Tamanho da prévia"
                value={device === 'desktop' ? 0 : 1}
                onValueChange={(value) =>
                  setDevice(value === 0 ? 'desktop' : 'phone')
                }
                options={['Computador', 'Celular']}
              />
              <TemplateViewport device={device} config={showcase} />
              <HardwareButton fullWidth onClick={onChoose}>
                {'Usar ' + template.name + ' no Maker'}
              </HardwareButton>
            </Stack>
          </Modal>
        </div>
      }
    />
  )
}

/**
 * A whole storefront drawn small. The gallery has twelve, so each one is built only when it comes near the
 * screen, and stays once built; the frame keeps its height meanwhile, so the grid never shifts.
 */
function TemplateThumbnail({config}: {config: LayoutConfig}) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const element = ref.current
    if (near || !element) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setNear(true); observer.disconnect() }
    }, { rootMargin: '600px 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [near])
  return <div ref={ref} className="template-thumbnail" data-template={config.template} aria-hidden="true" inert>
    {near && <StorePreviewFrame config={config} staticPreview />}
  </div>
}
function TemplateViewport({device,config}: {device:'desktop'|'phone'; config: LayoutConfig}) {
  return <div className="template-inspection" data-device={device}>
    <StorePreviewFrame config={config} device={device} interactiveDemo previewNavigation />
  </div>
}
