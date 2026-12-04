import { useEffect, useRef, type ReactNode } from 'react'
import {
  Check,
  ArrowRight,
  ShieldCheck,
  Bot,
} from 'lucide-react'
import gsap from 'gsap'
import { Accordion } from '@/components/echo/accordion'
import { HardwareButton } from '@/components/echo/hardware-button'
import { Card } from '@/components/echo/card'
import { Panel } from '@/components/echo/panel'
import { BILLING_PLANS } from '@/lib/api'

function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = ref.current
    // Under reduced motion the content is simply there: no fade, no rise.
    if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const context = gsap.context(() => {
      gsap.set(element, { opacity: 0, y: 24, scale: 0.985 })
      gsap.to(element, {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.8,
        ease: 'power3.out',
      })
    }, element)
    return () => context.revert()
  }, [])
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

interface PlansPageProps {
  isAuthenticated: boolean
}

interface FaqItem {
  question: string
  answer: string
}

const FAQS: FaqItem[] = [
  {
    question: 'A Syndetis cobra alguma coisa agora?',
    answer:
      'Não. A Syndetis está em fase de testes: nenhuma assinatura é cobrada e os pagamentos das lojas usam o ambiente de testes do Mercado Pago. Antes de começar a cobrar, avisaremos no painel com pelo menos 30 dias de antecedência.',
  },
  {
    question: 'Existe comissão sobre as minhas vendas?',
    answer: 'Não. A Syndetis não cobra comissão sobre as vendas da sua loja.',
  },
  {
    question: 'Preciso ter CNPJ?',
    answer:
      'Não. Você cria a conta e a loja só com o seu e-mail e vende normalmente. O CNPJ é opcional: se você informar um CNPJ ativo na Receita Federal (MEI também vale), no cadastro ou depois pelo painel, a loja ganha o selo Verificado Syndetis.',
  },
  {
    question: 'Como vai funcionar a IA do plano Maker?',
    answer:
      'Os recursos de IA ainda estão em desenvolvimento e não enviam seus dados a nenhum serviço externo. Quando forem lançados, o plano Maker terá 30 pedidos por dia.',
  },
]

export function PlansPage({ isAuthenticated }: PlansPageProps) {
  const targetCta = isAuthenticated ? '#/dashboard' : '#/cadastro'

  return (
    <div className="plans-page">
      {/* HERO SECTION */}
      <section className="shell plans-hero">
        <Reveal>
          <h1>
            Preço simples para
            <br />
            <em>quem quer construir e vender.</em>
          </h1>
          <p>Dois planos, sem comissão sobre as suas vendas.</p>
        </Reveal>
      </section>

      {/* PLANS CARDS SECTION */}
      <section className="shell section plans-grid-section">
        <Reveal>
          <div className="plans-cards-container">
            {BILLING_PLANS.map((plan) => {
              const isMaker = plan.code === 'MAKER'
              return (
                <div
                  key={plan.code}
                  className={`plans-card-wrapper ${isMaker ? 'is-featured' : ''}`}
                >
                  <Card
                    variant={isMaker ? 'raised' : 'screen'}
                    size="lg"
                    headingLevel={2}
                    title={<span className="plans-card-name">{plan.name}</span>}
                    action={
                      isMaker ? (
                        <span className="plans-badge">Mais completo</span>
                      ) : undefined
                    }
                    description={plan.description}
                    footer={
                      <div className="plans-card-footer">
                        <HardwareButton
                          href={targetCta}
                          size="md"
                          fullWidth
                          variant={isMaker ? 'primary' : 'neutral'}
                          icon={<ArrowRight size={15} />}
                        >
                          {isAuthenticated
                            ? `Gerenciar no Painel`
                            : isMaker
                              ? 'Começar com Maker'
                              : 'Começar com Standard'}
                        </HardwareButton>
                        <small className="plans-card-guarantee">
                          <ShieldCheck size={13} /> Gratuito durante a fase de testes
                        </small>
                      </div>
                    }
                  >
                    <div className="plans-pricing-block">
                      <div className="plans-price-row">
                        <span className="plans-currency">R$</span>
                        <span className="plans-price-amount">{plan.priceMonthly}</span>
                        <span className="plans-period">/mês</span>
                      </div>
                      <span className="plans-billing-cycle">Preço previsto · nada é cobrado nos testes</span>
                    </div>

                    <div className="plans-divider" />

                    <div className="plans-features-wrapper">
                      <strong className="plans-features-heading">O que está incluído:</strong>
                      <ul className="plan-feature-list plans-page-feature-list">
                        {plan.features.map((feature) => (
                          <li key={feature}>
                            <span className="plans-check-icon">
                              <Check size={14} />
                            </span>
                            <span>{feature}</span>
                          </li>
                        ))}
                        {isMaker ? (
                          <li>
                            <span className="plans-check-icon">
                              <Bot size={14} />
                            </span>
                            <span>IA para textos e layouts (em breve): 30 pedidos por dia</span>
                          </li>
                        ) : (
                          <li>
                            <span className="plans-check-icon">
                              <Check size={14} />
                            </span>
                            <span>Painel de pedidos</span>
                          </li>
                        )}
                      </ul>
                    </div>
                  </Card>
                </div>
              )
            })}
          </div>
        </Reveal>
      </section>

      {/* COMPARISON / SPECS MATRIX */}
      <section className="shell section plans-matrix-section">
        <Reveal>
          <div className="plans-section-heading">
            <h2>Recursos lado a lado</h2>
          </div>

          <Panel variant="screen" className="plans-matrix-panel">
            <div className="plans-table-responsive">
              <table className="plans-comparison-table">
                <thead>
                  <tr>
                    <th>Recursos</th>
                    <th>Standard</th>
                    <th className="highlight-col">Maker</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>Limite de produtos ativos</strong>
                      <small>Capacidade simultânea de itens à venda</small>
                    </td>
                    <td>100 produtos</td>
                    <td className="highlight-col"><strong>500 produtos</strong></td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Personalização visual básica</strong>
                      <small>Cores, fontes, logotipo e imagens de capa</small>
                    </td>
                    <td><Check size={16} className="table-check" /></td>
                    <td className="highlight-col"><Check size={16} className="table-check" /></td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Construtor modular Maker</strong>
                      <small>Adicionar, remover e reordenar blocos livremente</small>
                    </td>
                    <td><span className="text-dim">Estrutura fixa</span></td>
                    <td className="highlight-col">
                      <span className="table-highlight-badge">Liberdade total</span>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Assistente com Inteligência Artificial</strong>
                      <small>Geração de copys, descrições e sugestões de layout</small>
                    </td>
                    <td><span className="text-dim">—</span></td>
                    <td className="highlight-col">
                      <strong>30 pedidos por dia</strong>
                      <small>Em breve</small>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Comissão sobre vendas</strong>
                      <small>Taxa retida pela plataforma</small>
                    </td>
                    <td><strong>0%</strong></td>
                    <td className="highlight-col"><strong>0%</strong></td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Recebimentos pelo Mercado Pago</strong>
                      <small>O dinheiro de cada venda cai direto na sua conta</small>
                    </td>
                    <td><Check size={16} className="table-check" /></td>
                    <td className="highlight-col"><Check size={16} className="table-check" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
        </Reveal>
      </section>

      {/* FAQ ACCORDION SECTION */}
      <section className="shell section plans-faq-section">
        <Reveal>
          <div className="plans-section-heading">
            <h2>Perguntas sobre os planos</h2>
          </div>

          <div className="plans-faq-list">
            <Accordion>
              {FAQS.map((faq) => (
                <Accordion.Item key={faq.question} value={faq.question}>
                  <Accordion.Trigger>{faq.question}</Accordion.Trigger>
                  <Accordion.Panel>{faq.answer}</Accordion.Panel>
                </Accordion.Item>
              ))}
            </Accordion>
          </div>

          <p className="section-footnote">
            Nesta fase de testes, nada é cobrado.{' '}
            <a href="#/legal/assinatura">Veja as regras da assinatura</a>.
          </p>
        </Reveal>
      </section>

      {/* FINAL CALL TO ACTION */}
      <Reveal className="shell final-cta plans-final-cta">
        <h2>
          Pronto para colocar sua ideia
          <br />
          <em>no ar com a Syndetis?</em>
        </h2>
        <div className="plans-cta-actions">
          <HardwareButton href={targetCta} variant="primary" size="lg">
            {isAuthenticated ? 'Acessar meu Painel' : 'Criar minha conta grátis'}
          </HardwareButton>
        </div>
      </Reveal>
    </div>
  )
}
