import { useState } from 'react'
import { ImageOff, RefreshCw, Trash2 } from 'lucide-react'
import { FileUpload } from '@/components/echo/file-upload'
import { HardwareButton } from '@/components/echo/hardware-button'
import { ConfirmButton } from '@/components/echo/confirm-button'
import { IMAGE_TYPES, MAX_IMAGE_BYTES, uploadStoreImage } from '@/lib/media'
import { isSafeImageSrc } from '@/lib/safe-url'
import './image-upload.css'

/**
 * One picture for a store (logo, cover, product photo): sent from the device, never typed as an address.
 * With a picture in place it shows, at its own shape, with keys to change it or take it away;
 * changing it opens the tray, and "Manter a foto atual" backs out without losing anything.
 */
export function ImageUpload({
  label,
  value,
  onChange,
  storeId,
  shape = 'wide',
  description,
  disabled,
}: {
  label: string
  value: string
  onChange: (url: string) => void
  /** Uploads belong to a store. Without one, the tray says what is missing. */
  storeId?: string
  shape?: 'wide' | 'square'
  description?: string
  disabled?: boolean
}) {
  const [replacing, setReplacing] = useState(false)
  const [broken, setBroken] = useState('')
  const [round, setRound] = useState(0)
  // Said once a new picture lands, where the tray stood, so the change is heard as well as seen.
  const [said, setSaid] = useState('')
  const current = isSafeImageSrc(value) ? value : ''

  if (current && !replacing)
    return (
      <div className="image-upload" role="group" aria-label={label}>
        <span className="image-upload-label">{label}</span>
        <div className="image-upload-current" data-shape={shape}>
          {broken === current ? (
            <span className="image-upload-missing">
              <ImageOff size={20} aria-hidden="true" />
              Não foi possível carregar esta imagem.
            </span>
          ) : (
            <img src={current} alt="" decoding="async" onError={() => setBroken(current)} />
          )}
        </div>
        <p className="image-upload-said" role="status">
          {said}
        </p>
        {!disabled && (
          <div className="image-upload-actions">
            <HardwareButton
              size="sm"
              icon={<RefreshCw size={14} />}
              disabled={!storeId}
              onClick={() => {
                setSaid('')
                setReplacing(true)
              }}
            >
              Trocar foto
            </HardwareButton>
            <ConfirmButton
              size="sm"
              align="start"
              feel="cut"
              icon={<Trash2 size={14} />}
              confirmLabel="Remover foto"
              cancelLabel="Manter foto"
              onConfirm={() => {
                setSaid('')
                onChange('')
              }}
            >
              Remover foto
            </ConfirmButton>
          </div>
        )}
      </div>
    )

  return (
    <div className="image-upload">
      <FileUpload
        key={round}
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
          const url = await uploadStoreImage(storeId, file, report, signal)
          setReplacing(false)
          setRound((count) => count + 1)
          setSaid('Foto enviada.')
          onChange(url)
        }}
      />
      {replacing && (
        <div className="image-upload-actions">
          <HardwareButton size="sm" variant="ghost" onClick={() => setReplacing(false)}>
            Manter a foto atual
          </HardwareButton>
        </div>
      )}
    </div>
  )
}
