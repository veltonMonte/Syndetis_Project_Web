import { ApiError, json, request } from './api'

/**
 * Store images go through the integration hub's media pipeline (services/integration-hub/src/modules/media):
 * reserve an upload, PUT the bytes straight to the signed storage URL, then finalize. The hub re-encodes the
 * image to WebP without metadata and returns its public URL, which is what the layout and the catalog keep.
 */
export const IMAGE_TYPES = 'image/jpeg,image/png,image/webp'
/** The hub's default MEDIA_MAX_BYTES. The server still decides: a smaller limit there is reported in words. */
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024

interface CreatedUpload {
  id: string
  uploadUrl: string
  expiresAt: string
  headers?: Record<string, string>
}
interface UploadResult {
  id: string
  status: 'PENDING' | 'READY' | 'REJECTED'
  url?: string
  reason?: string
}

const base = (storeId: string) => `/api/integrations/media/stores/${encodeURIComponent(storeId)}/uploads`

function put(url: string, file: File, headers: Record<string, string>, report: (progress: number) => void, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    // XMLHttpRequest, not fetch: only it reports upload progress. The app's Authorization never goes to storage.
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value)
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) report(0.1 + (event.loaded / event.total) * 0.8) }
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error('O envio da imagem falhou. Tente de novo.')))
    xhr.onerror = () => reject(new Error('Não foi possível enviar a imagem. Confira sua conexão e tente de novo.'))
    xhr.onabort = () => reject(new DOMException('Envio cancelado', 'AbortError'))
    signal.addEventListener('abort', () => xhr.abort(), { once: true })
    xhr.send(file)
  })
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(new DOMException('Envio cancelado', 'AbortError')) }, { once: true })
  })

/** Uploads one image for a store and resolves with its public URL. Throws an Error whose message says what failed. */
export async function uploadStoreImage(
  storeId: string,
  file: File,
  report: (progress: number) => void = () => {},
  signal: AbortSignal = new AbortController().signal,
): Promise<string> {
  try {
    report(0.02)
    const created = await request<CreatedUpload>(base(storeId), {
      method: 'POST',
      body: json({ contentType: file.type, bytes: file.size }),
      signal,
    })
    report(0.1)
    await put(created.uploadUrl, file, created.headers ?? { 'Content-Type': file.type }, report, signal)
    // Finalizing re-encodes the image. A busy queue (429) or a transient storage error (PENDING) is retried briefly.
    for (let attempt = 0; attempt < 6; attempt++) {
      let result: UploadResult | undefined
      try {
        result = await request<UploadResult>(`${base(storeId)}/${encodeURIComponent(created.id)}/finalize`, { method: 'POST', signal })
      } catch (error) {
        if (!(error instanceof ApiError) || (error.status !== 429 && error.status !== 409)) throw error
      }
      if (result?.status === 'READY' && result.url) { report(1); return result.url }
      if (result?.status === 'REJECTED') throw new Error(result.reason ? `Imagem recusada: ${result.reason}.` : 'Imagem recusada. Use JPG, PNG ou WebP.')
      report(0.92)
      await wait(800 * (attempt + 1), signal)
    }
    throw new Error('A imagem ainda está sendo processada. Tente de novo em instantes.')
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 503))
      throw new Error('O envio de imagens ainda não está disponível neste ambiente.')
    throw error
  }
}
