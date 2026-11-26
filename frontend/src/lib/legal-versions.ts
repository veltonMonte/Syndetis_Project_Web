/**
 * The legal texts in force (docs/legal/README.md). Each version is the date printed on the text in src/legal and
 * must match auth.legal.* in the auth-service's application.properties: a signup that sends any other version
 * is refused, and every merchant whose acceptance is older is asked to accept again.
 */
export const LEGAL_VERSIONS = {
  termsVersion: '2026-11-26',
  privacyVersion: '2026-11-26',
} as const

/**
 * Who offers the platform, shown in the footer and on the legal index (Decreto nº 7.962/2013, art. 2º). The
 * project has no CNPJ or business address yet; when it does, add them here and in src/legal/*.md.
 */
export const SYNDETIS_COMPANY = {
  name: 'Projeto Syndetis',
  status: 'Projeto acadêmico em fase de testes',
  email: 'contato@syndetis.online',
} as const

/** The public pages, in the order the index and the footer list them. */
export const LEGAL_SLUGS = [
  'termos-de-uso',
  'privacidade',
  'cookies',
  'assinatura',
  'modelo-para-lojas',
] as const

export type LegalSlug = (typeof LEGAL_SLUGS)[number]

export const isLegalSlug = (value: string): value is LegalSlug => (LEGAL_SLUGS as readonly string[]).includes(value)
