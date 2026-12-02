import { FileUpload } from '@/components/echo/file-upload'
import { ConfirmButton } from '@/components/echo/confirm-button'
import { IMAGE_TYPES, MAX_IMAGE_BYTES, uploadStoreImage } from '@/lib/media'
import { isSafeImageSrc } from '@/lib/safe-url'
import './image-upload.css'

/**
 * Every store image (logo, cover, product photo) is chosen as a file, never typed as an address.
 * The label leads; the current image shows under the tray with a key to remove it; a new upload replaces it.
 */
export function ImageUpload({
  label,
  value,
  onChange,
  storeId,
  description,
  disabled,
}: {
  label: string
  value: string
  onChange: (url: string) => void
  storeId?: string
  description?: string
  disabled?: boolean
}) {
  const current = isSafeImageSrc(value) ? value : ''
  return (
    <div className="image-upload">
      <FileUpload
        label={label}
        accept={IMAGE_TYPES}
        maxSize={MAX_IMAGE_BYTES}
        locale="pt-BR"
        disabled={disabled || !storeId}
        description={
          !storeId
            ? 'Disponível depois que a loja for criada.'
            : description ?? 'JPG, PNG ou WebP, até 8 MB.'
        }
        upload={async (file, report, signal) => {
          if (!storeId) throw new Error('Crie a loja antes de enviar imagens.')
          onChange(await uploadStoreImage(storeId, file, report, signal))
        }}
      />
      {current && (
        <div className="image-upload-current">
          <img src={current} alt="" decoding="async" />
          {!disabled && (
            <ConfirmButton size="sm" align="start" feel="cut" confirmLabel="Remover" cancelLabel="Manter" onConfirm={() => onChange('')}>
              Remover imagem
            </ConfirmButton>
          )}
        </div>
      )}
    </div>
  )
}
