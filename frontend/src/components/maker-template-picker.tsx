import { Dialog } from '@base-ui/react/dialog'
import { Modal } from '@/components/echo/modal'
import { HardwareButton } from '@/components/echo/hardware-button'
import { Card } from '@/components/echo/card'
import { Grid, Stack } from '@/components/echo/layout'
import { StorePreviewFrame } from '@/components/store-preview-frame'
import { templateShowcase } from '@/lib/store-templates'
import { templateCollections, type Template } from '@/lib/maker'

export function MakerTemplatePicker({ name, current, onChoose, disabled = false }: { disabled?: boolean; name: string; current: string; onChoose: (id: Template) => void }) {
  return <Modal size="lg" title="Trocar visual da loja" description="Confira a composição de cada modelo. A troca aplica cores, fontes e estrutura do modelo; seus textos personalizados, logo e catálogo são preservados. Você pode desfazer a troca." trigger={<HardwareButton disabled={disabled}>Trocar visual</HardwareButton>}>
    <Stack gap={9}>{templateCollections.map(collection => <section key={collection.id}>
      <h3>{collection.title}</h3>
      <Grid minItemWidth="16rem" gap={8}>{collection.templates.map(template => <Card key={template.id} variant="screen" headingLevel={4} title={template.name + (current === template.id ? ' · atual' : '')} description={template.category}
        media={<div className="template-thumbnail" inert aria-hidden="true"><StorePreviewFrame config={templateShowcase(template.id, name)} staticPreview /></div>}
        footer={<Dialog.Close render={<HardwareButton fullWidth onClick={() => onChoose(template.id)}>Usar {template.name}</HardwareButton>} />} />)}</Grid>
    </section>)}</Stack>
  </Modal>
}
