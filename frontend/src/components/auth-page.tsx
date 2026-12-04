import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Layers3,
  Store,
  User,
  Wallet,
} from 'lucide-react'
import { HardwareButton } from '@/components/echo/hardware-button'
import { MerchantDocumentFields } from '@/components/merchant-document-fields'
import { LEGAL_CONSENT_REQUIRED, LegalConsent } from '@/components/legal-acceptance'
import { rememberLegalIntent } from '@/lib/legal-api'
import { LEGAL_VERSIONS } from '@/lib/legal-versions'
import { validateDocument, type DocumentErrors } from '@/lib/tax-id'
import { Field } from '@/components/echo/field'
import { DEMO_EMAIL } from '@/lib/demo-api'
import { Stack } from '@/components/echo/layout'
import { useToast } from '@/components/echo/toast'
import {
  errorMessage,
  exchangeOAuthCallbackCode,
  loginWithCredentials,
  registerUserAccount,
  fetchOAuthProviders,
  startOAuthRedirect,
  type AuthSession,
  type OAuthProvider,
} from '@/lib/api'

function GithubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.64 3.01 8.57 7.18 9.96.53.1.72-.23.72-.5v-1.78c-2.92.64-3.54-1.41-3.54-1.41-.48-1.2-1.17-1.52-1.17-1.52-.95-.65.07-.64.07-.64 1.06.07 1.61 1.08 1.61 1.08.94 1.6 2.46 1.14 3.06.87.09-.68.37-1.14.67-1.4-2.33-.27-4.78-1.16-4.78-5.18 0-1.14.41-2.08 1.08-2.81-.11-.27-.47-1.34.1-2.79 0 0 .88-.28 2.89 1.07a10.03 10.03 0 0 1 5.26 0c2.01-1.35 2.89-1.07 2.89-1.07.57 1.45.21 2.52.1 2.79.67.73 1.08 1.67 1.08 2.81 0 4.03-2.46 4.91-4.8 5.17.38.33.72.97.72 1.96v2.91c0 .28.19.61.73.5A10.51 10.51 0 0 0 22.5 12c0-5.8-4.7-10.5-10.5-10.5Z" />
    </svg>
  )
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21.8 12.23c0-.72-.06-1.41-.19-2.08H12v3.94h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.5Z"
        fill="currentColor"
        opacity="0.95"
      />
      <path
        d="M12 22.2c2.76 0 5.07-.91 6.76-2.47l-3.3-2.56c-.91.62-2.08.99-3.46.99-2.66 0-4.92-1.8-5.73-4.22H2.86v2.64A10.2 10.2 0 0 0 12 22.2Z"
        fill="currentColor"
        opacity="0.82"
      />
      <path
        d="M6.27 13.94a6.12 6.12 0 0 1 0-3.88V7.42H2.86a10.2 10.2 0 0 0 0 9.16l3.41-2.64Z"
        fill="currentColor"
        opacity="0.68"
      />
      <path
        d="M12 5.84c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.06 2.79 14.76 1.8 12 1.8 8.01 1.8 4.55 4.08 2.86 7.42l3.41 2.64c.81-2.42 3.07-4.22 5.73-4.22Z"
        fill="currentColor"
        opacity="0.9"
      />
    </svg>
  )
}

interface AuthPageProps {
  mode: 'login' | 'register' | 'callback'
  notice?: string
  onAuthenticated: (session: AuthSession, redirectTo: string) => void
}

function oauthCallbackParams() {
  return new URLSearchParams(window.location.search || window.location.hash.split('?')[1] || '')
}

export function AuthPage({ mode, notice, onAuthenticated }: AuthPageProps) {
  const toast = useToast()
  const callbackStarted = useRef(false)
  const submitting = useRef(false)
  const nameInput = useRef<HTMLInputElement>(null)
  const emailInput = useRef<HTMLInputElement>(null)
  const passwordInput = useRef<HTMLInputElement>(null)
  const legalBox = useRef<HTMLButtonElement>(null)
  const [firstName, setFirstName] = useState('')
  const [storeName, setStoreName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [taxDocument, setTaxDocument] = useState('')
  const documentInput = useRef<HTMLInputElement>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [acceptedLegal, setAcceptedLegal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState<OAuthProvider | null>(null)
  // Only the social logins this deployment configured; null while asking.
  const [providers, setProviders] = useState<OAuthProvider[] | null>(null)
  useEffect(() => {
    if (mode === 'callback') return
    let alive = true
    void fetchOAuthProviders().then(list => { if (alive) setProviders(list) })
    return () => { alive = false }
  }, [mode])
  const [formError, setFormError] = useState(() => mode === 'callback' && oauthCallbackParams().has('error')
    ? 'O login social falhou. Tente novamente ou entre com e-mail e senha.'
    : '')
  const [errors, setErrors] = useState<{
    firstName?: string
    email?: string
    password?: string
    legal?: string
  } & DocumentErrors>({})

  useEffect(() => {
    if (mode !== 'callback' || callbackStarted.current) return
    callbackStarted.current = true
    const params = oauthCallbackParams()
    const code = params.get('code') || ''
    // Strip the single-use code from the URL immediately (docs/integrations/oauth-google-github.md)
    window.history.replaceState(null, '', '/#/auth/callback')

    if (params.has('error')) return

    exchangeOAuthCallbackCode(code)
      .then((session) => {
        toast({
          title: 'Autenticação concluída',
          body: `Olá de novo, ${session.user.firstName}.`,
        })
        onAuthenticated(session, '/dashboard')
      })
      .catch((err) => {
        const msg = errorMessage(err)
        setFormError(msg)
        toast({
          title: 'Falha no login social',
          body: msg,
        })
      })
  }, [mode, onAuthenticated, toast])

  function handleOAuth(provider: OAuthProvider) {
    // Mercado Pago's button is always shown (product decision); until the auth-service offers that login, pressing it
    // says so here instead of opening an error page.
    if (!providers?.includes(provider)) {
      setFormError('O login com Mercado Pago ainda não está ativo. Entre com seu e-mail ou com outra conta.')
      return
    }
    // Creating an account with Mercado Pago, Google or GitHub accepts the same texts as the form below.
    if (mode === 'register') {
      if (!acceptedLegal) {
        setErrors(current => ({ ...current, legal: LEGAL_CONSENT_REQUIRED }))
        return
      }
      rememberLegalIntent()
    }
    setOauthLoading(provider)
    startOAuthRedirect(provider)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (submitting.current || oauthLoading) return
    setFormError('')
    const nextErrors: {
      firstName?: string
      email?: string
      password?: string
      legal?: string
    } & DocumentErrors = mode === 'register' ? validateDocument(taxDocument) : {}
    if (mode === 'register' && firstName.trim().length < 2) {
      nextErrors.firstName = 'Informe seu nome ou nome do responsável (mínimo 2 caracteres).'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Informe um endereço de e-mail válido.'
    }
    if (
      mode === 'register' &&
      (password.length < 8 || new TextEncoder().encode(password).length > 72)
    ) {
      nextErrors.password =
        'Use pelo menos 8 caracteres e no máximo 72 bytes (acentos e emojis ocupam mais de um byte).'
    } else if (mode === 'login' && password.length < 1) {
      nextErrors.password = 'Informe sua senha.'
    }
    if (mode === 'register' && !acceptedLegal) {
      nextErrors.legal = LEGAL_CONSENT_REQUIRED
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      if (nextErrors.firstName) nameInput.current?.focus()
      else if (nextErrors.document) documentInput.current?.focus()
      else if (nextErrors.email) emailInput.current?.focus()
      else if (nextErrors.password) passwordInput.current?.focus()
      else if (nextErrors.legal) legalBox.current?.focus()
      return
    }
    setErrors({})
    submitting.current = true
    setLoading(true)
    try {
      if (mode === 'register') {
        const session = await registerUserAccount(firstName, email, password, storeName, 'seller', taxDocument ? { document: taxDocument } : undefined, LEGAL_VERSIONS)
        toast({
          title: 'Conta criada com sucesso',
          body: `Conta criada, ${session.user.firstName}. Seus acessos estão no painel.`,
        })
        onAuthenticated(session, '/criar')
      } else {
        const session = await loginWithCredentials(email, password)
        toast({
          title: 'Sessão iniciada',
          body: `Olá de novo, ${session.user.firstName}.`,
        })
        onAuthenticated(session, '/dashboard')
      }
    } catch (err) {
      const msg = errorMessage(err)
      setFormError(msg)
      toast({
        title: mode === 'register' ? 'Não foi possível criar a conta' : 'Falha na autenticação',
        body: msg,
      })
    } finally {
      submitting.current = false
      setLoading(false)
    }
  }

  if (mode === 'callback') {
    return (
      <section className="shell auth-section">
        <div className="auth-split">
          <AuthArt>
            <p className="auth-art__title">
              Sua vitrine,
              <br />
              <em>sempre em movimento.</em>
            </p>
          </AuthArt>
          <div className="auth-form-column">
            <div className="auth-form-inner auth-callback" role="status">
              <ShieldCheck size={28} aria-hidden="true" />
              <h1>{formError ? 'Não foi possível concluir o login' : 'Concluindo o login…'}</h1>
              <p>{formError || 'Aguarde enquanto confirmamos sua conta.'}</p>
              {formError && (
                <HardwareButton href="#/entrar" variant="primary">
                  Voltar ao login
                </HardwareButton>
              )}
            </div>
          </div>
        </div>
      </section>
    )
  }

  const isRegister = mode === 'register'

  return (
    <section className="shell auth-section">
      <div className="auth-split">
        <AuthArt>
          <h1 className="auth-art__title">
            {isRegister ? (
              <>
                Crie sua conta.
                <br />
                <em>Construa sua loja.</em>
              </>
            ) : (
              <>
                Sua vitrine,
                <br />
                <em>sempre em movimento.</em>
              </>
            )}
          </h1>
          <p className="auth-art__lede">
            {isRegister
              ? 'Grátis durante a fase de testes.'
              : 'Volte ao Maker ou acompanhe os pedidos da sua loja.'}
          </p>

        </AuthArt>

        <div className="auth-form-column">
          <div className="auth-form-inner">
          <div className="auth-card-header">
            <div
              className="auth-mode-switch"
              role="group"
              aria-label="Alternar entre entrar e criar conta"
            >
              <HardwareButton size="sm" variant={!isRegister ? 'primary' : 'ghost'} href="#/entrar" aria-current={!isRegister ? 'page' : undefined}>
                Entrar
              </HardwareButton>
              <HardwareButton
                size="sm"
                variant={isRegister ? 'primary' : 'ghost'}
                href="#/cadastro"
                aria-current={isRegister ? 'page' : undefined}
              >
                Criar conta
              </HardwareButton>
            </div>
          </div>

          <div className="auth-card-title">
            <h2>{isRegister ? 'Começar na Syndetis' : 'Entrar na sua conta'}</h2>
          </div>

          {providers && <>
          <div className="oauth-buttons-grid">
            <div className="oauth-button-wide"><HardwareButton
              size="md"
              fullWidth
              icon={<Wallet size={16} />}
              loading={oauthLoading === 'mercadopago'}
              disabled={loading || oauthLoading !== null}
              onClick={() => handleOAuth('mercadopago')}
            >
              Continuar com Mercado Pago
            </HardwareButton></div>
            {providers.includes('github') && <HardwareButton
              size="md"
              fullWidth
              icon={<GithubIcon />}
              loading={oauthLoading === 'github'}
              disabled={loading || oauthLoading !== null}
              onClick={() => handleOAuth('github')}
            >
              Continuar com GitHub
            </HardwareButton>}
            {providers.includes('google') && <HardwareButton
              size="md"
              fullWidth
              icon={<GoogleIcon />}
              loading={oauthLoading === 'google'}
              disabled={loading || oauthLoading !== null}
              onClick={() => handleOAuth('google')}
            >
              Continuar com Google
            </HardwareButton>}
          </div>

          <div className="auth-divider">
            <span>ou continue com seu e-mail</span>
          </div>
          </>}

          {notice && (
            <p className="auth-notice" role="status">
              {notice}
            </p>
          )}
          {formError && (
            <p className="auth-notice" role="alert">
              {formError}
            </p>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <Stack gap={8}>
              {isRegister && (
                <>
                  <Field
                    ref={nameInput}
                    disabled={loading}
                    label="Seu nome"
                    placeholder="Ex.: Marina Vasconcelos"
                    autoComplete="given-name"
                    start={<User size={15} />}
                    value={firstName}
                    onValueChange={(v) => {
                      setFirstName(v)
                      if (errors.firstName) setErrors({ ...errors, firstName: undefined })
                    }}
                    error={errors.firstName}
                  />
                  <Field
                    disabled={loading}
                    label="Nome da sua loja (opcional)"
                    placeholder="Ex.: Atelier Monolith"
                    start={<Store size={15} />}
                    value={storeName}
                    onValueChange={setStoreName}
                  />
                  <MerchantDocumentFields
                    document={taxDocument}
                    onDocumentChange={(v) => {
                      setTaxDocument(v)
                      if (errors.document) setErrors({ ...errors, document: undefined })
                    }}
                    errors={errors}
                    disabled={loading}
                    documentRef={documentInput}
                    optional
                  />
                </>
              )}

              <Field
                ref={emailInput}
                disabled={loading}
                label="E-mail profissional"
                type="email"
                placeholder="voce@sua-marca.com.br"
                autoComplete="email"
                start={<Mail size={15} />}
                value={email}
                onValueChange={(v) => {
                  setEmail(v)
                  if (errors.email) setErrors({ ...errors, email: undefined })
                }}
                error={errors.email}
              />

              <Field
                ref={passwordInput}
                disabled={loading}
                label="Senha de acesso"
                type={showPassword ? 'text' : 'password'}
                placeholder={isRegister ? 'Mínimo de 8 caracteres' : 'Sua senha'}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                start={<Lock size={15} />}
                end={
                  <HardwareButton
                    size="sm"
                    variant="ghost"
                    iconOnly
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    icon={showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    onClick={() => setShowPassword((s) => !s)}
                  />
                }
                value={password}
                onValueChange={(v) => {
                  setPassword(v)
                  if (errors.password) setErrors({ ...errors, password: undefined })
                }}
                error={errors.password}
              />

              {isRegister && (
                <LegalConsent
                  checked={acceptedLegal}
                  onCheckedChange={(next) => {
                    setAcceptedLegal(next)
                    if (next && errors.legal) setErrors({ ...errors, legal: undefined })
                  }}
                  error={errors.legal}
                  disabled={loading}
                  boxRef={legalBox}
                />
              )}

              <div className="auth-submit-row">
                <HardwareButton
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={loading}
                  type="submit"
                  disabled={oauthLoading !== null}
                >
                  {isRegister ? 'Criar minha conta' : 'Entrar na minha conta'}
                </HardwareButton>
              </div>
            </Stack>
          </form>

          {isRegister && (
            <ul className="auth-highlights">
              <li>
                <Layers3 size={16} />
                <span><strong>Maker visual.</strong> Monte a vitrine a partir de um modelo.</span>
              </li>
              <li>
                <Store size={16} />
                <span><strong>Um só painel.</strong> Produtos, estoque e pedidos no mesmo lugar.</span>
              </li>
              <li>
                <ShieldCheck size={16} />
                <span><strong>Sem comissão.</strong> A Syndetis não cobra nada sobre as suas vendas.</span>
              </li>
            </ul>
          )}
          {import.meta.env.DEV && (
            <div className="auth-demo">
              <HardwareButton
                variant="ghost"
                fullWidth
                disabled={loading || oauthLoading !== null}
                onClick={async () => {
                  setLoading(true)
                  try {
                    const session = await loginWithCredentials(DEMO_EMAIL, 'demonstracao')
                    toast({ title: 'Modo demonstração', body: 'Conta fictícia com dados de exemplo. Nada é enviado ao servidor.' })
                    onAuthenticated(session, '/dashboard')
                  } catch (err) {
                    setFormError(errorMessage(err))
                  } finally {
                    setLoading(false)
                  }
                }}
              >
                Entrar com conta de demonstração
              </HardwareButton>
              <p>Só no ambiente de desenvolvimento: dados de exemplo, sem backend.</p>
            </div>
          )}
          </div>
        </div>
      </div>
    </section>
  )
}

/**
 * The liquid-metal photograph, shown whole as a framed piece beside the form: no veil over it, only a
 * deep violet shade at its foot so the white heading reads. The image is decorative (a CSS background).
 */
function AuthArt({ children }: { children: ReactNode }) {
  return (
    <div className="auth-art">
      <div className="auth-art__caption">{children}</div>
    </div>
  )
}
