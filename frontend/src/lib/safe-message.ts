const GENERIC_ERROR = 'Não foi possível concluir a operação.'

/**
 * When a failure carries no explanation of its own, its status still says what kind of failure it is, and
 * so what the person can do about it. A gateway with no service behind it answers 502/503/504 with no body.
 */
function fallbackFor(status: number) {
  if (status === 502 || status === 503 || status === 504)
    return 'O serviço da Syndetis não respondeu agora. Tente de novo em alguns minutos.'
  if (status === 403) return 'Sua conta não tem acesso a esta ação.'
  if (status === 404) return 'Não encontramos o que você procurava. Pode ter sido removido.'
  return GENERIC_ERROR
}

/**
 * What a failed response may show to a person. An unexpected server fault (500) never surfaces
 * its own text: it can carry internals. Other statuses keep the explanation the services write
 * for people (including 502/503 such as "A reserva expirou."), as plain text of bounded length;
 * React escapes it on render.
 */
export function safeServerMessage(
  status: number,
  body: { detail?: unknown; message?: unknown } | null,
): string {
  if (status === 500) return 'O serviço encontrou um erro inesperado. Tente novamente em instantes.'
  const raw = body?.detail ?? (Array.isArray(body?.message) ? body.message.join('; ') : body?.message)
  if (typeof raw !== 'string') return fallbackFor(status)
  const text = raw.replace(/\s+/g, ' ').trim()
  return text ? (text.length > 300 ? text.slice(0, 299) + '…' : text) : fallbackFor(status)
}
