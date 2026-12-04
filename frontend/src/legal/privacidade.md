# Política de Privacidade da Syndetis

Versão 2026-12-02 · Em vigor a partir da publicação em https://syndetis.online

Esta Política explica quais dados pessoais a Syndetis trata, por quê, com quem os compartilha e como você exerce seus direitos, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, a LGPD) e o Marco Civil da Internet (Lei nº 12.965/2014).

## 1. Quem é responsável pelos seus dados

A Syndetis é o **Projeto Syndetis**, um projeto acadêmico em fase de testes, ainda sem empresa constituída, CNPJ ou endereço comercial. O projeto não indicou um encarregado (DPO); o canal para qualquer assunto de privacidade é **contato@syndetis.online**.

A Syndetis tem **dois papéis diferentes**, conforme quem você é:

| Quem você é | Papel da Syndetis | Quem decide sobre os seus dados |
| --- | --- | --- |
| Lojista (quem cria uma loja, cardápio ou bilheteria) ou visitante do site da Syndetis | Controladora | A Syndetis |
| Comprador de uma loja hospedada na Syndetis | Operadora | A loja em que você comprou, que é a controladora |

**Se você é Comprador**, a loja decide como seus dados são usados e responde pelos seus pedidos. A Syndetis só trata esses dados para operar a loja, seguindo as instruções dela (art. 39 da LGPD). Para exercer seus direitos, fale primeiro com a loja; se escrever para a Syndetis, encaminharemos o pedido à loja e a ajudaremos a responder.

## 2. Dados dos Lojistas (Syndetis como controladora)

| Dados | Para quê | Base legal (art. 7º da LGPD) |
| --- | --- | --- |
| Nome, e-mail e senha (a senha é guardada apenas como hash BCrypt) | Criar e manter a conta, autenticar o acesso | Execução de contrato (inciso V) |
| Identificador da conta Google, GitHub ou Mercado Pago, quando você entra com login social | Permitir o login social | Execução de contrato (inciso V) |
| CNPJ, quando você o informa, e a razão social, a situação cadastral e se é MEI, obtidos na Receita Federal pela BrasilAPI. Guardamos o CNPJ e um código criptográfico (HMAC) que impede o uso repetido | Confirmar que o CNPJ está ativo, mostrar o selo "Verificado Syndetis" e impedir que o mesmo CNPJ abra várias contas | Execução de contrato (inciso V) e legítimo interesse na prevenção a fraudes (inciso IX) |
| CPF mascarado (`***.428.201-**`) e código criptográfico (HMAC), apenas em contas criadas com CPF antes de 1º de dezembro de 2026. A Syndetis não pede mais CPF, não usa esses dados e os elimina a pedido | Nenhuma: não são usados desde 1º de dezembro de 2026 | Nenhuma: aguardam eliminação |
| Versão dos Termos e da Política aceita, data, hora e meio do aceite | Comprovar o aceite | Exercício regular de direitos (inciso VI) |
| Tokens de sessão (guardados apenas como hash) | Manter você conectado com segurança | Execução de contrato (inciso V) |
| Identificador e apelido da conta Mercado Pago e tokens de acesso (criptografados com AES-256-GCM) | Ligar a loja à conta Mercado Pago do Lojista | Execução de contrato (inciso V) |
| Nome da loja, layout, produtos, imagens e textos | Exibir a loja | Execução de contrato (inciso V) |
| Mensagens enviadas para contato@syndetis.online | Responder e registrar o atendimento | Execução de contrato (inciso V) e legítimo interesse (inciso IX) |

Não usamos dados pessoais para publicidade, não vendemos dados e não tomamos decisões exclusivamente automatizadas que afetem seus interesses (art. 20 da LGPD). A consulta à Receita Federal só confirma se o CNPJ está ativo; se ela recusar o seu CNPJ, você pode pedir uma revisão por contato@syndetis.online.

## 3. Dados dos Compradores (Syndetis como operadora)

Ao comprar em uma loja hospedada na Syndetis, a loja coleta, e a Syndetis guarda em seu nome:

- nome e e-mail, e a senha (como hash) se você criar uma conta para acompanhar pedidos;
- nome de quem recebe, telefone e endereço de entrega;
- itens, valores, situação e histórico dos pedidos;
- identificador do pagamento devolvido pelo Mercado Pago (a Syndetis **não** recebe nem guarda dados de cartão).

Esses dados servem para registrar o pedido, processar o pagamento e permitir que a loja atenda você. Nesta fase, os pagamentos usam o ambiente de testes do Mercado Pago, e nenhum valor real é cobrado.

## 4. Com quem compartilhamos

Compartilhamos dados somente com os fornecedores necessários para a Plataforma funcionar e com autoridades, quando a lei ou uma ordem judicial exigir.

| Fornecedor | Para quê | Dados | Onde |
| --- | --- | --- | --- |
| Cloudflare | Entrega do site e proteção contra ataques | Endereço IP e dados técnicos da requisição | Rede global, incluindo os EUA |
| Amazon Web Services (AWS) | Servidores da Plataforma | Todos os dados tratados pela Plataforma | EUA (região us-east-1) |
| Neon | Banco de dados | Todos os dados guardados pela Plataforma | EUA (região us-east-2) |
| BrasilAPI | Consulta do CNPJ na Receita Federal | Apenas o número do CNPJ | Serviço público na internet |
| Mercado Pago | Pagamento das compras nas lojas (ambiente de testes) | Dados do pedido e do Comprador necessários ao pagamento | Conforme a política do Mercado Pago |
| Asaas | Cobrança da assinatura, apenas em ambiente de testes | Nome, e-mail e documento do Lojista | Brasil |
| Google e GitHub | Login social, quando você escolhe | Dados que você autoriza na tela do provedor | EUA |
| Mercado Pago (login) | Login social, quando você escolhe entrar com a conta do Mercado Pago. Não conecta a conta para receber pagamentos | Identificador, nome e e-mail da conta, que você autoriza na tela do Mercado Pago | Conforme a política do Mercado Pago |
| Google Fonts e Unsplash | Fontes do site e imagens de demonstração | Endereço IP e dados técnicos do navegador | EUA |

A Syndetis ainda não envia e-mails nem mensagens de WhatsApp e não usa provedores de inteligência artificial. Se isso mudar, esta Política será atualizada antes.

## 5. Transferência internacional

Parte dos fornecedores guarda ou processa dados nos Estados Unidos. A transferência é feita com base no art. 33 da LGPD e nas garantias contratuais de proteção de dados oferecidas por esses fornecedores.

## 6. Por quanto tempo guardamos

| Dados | Prazo |
| --- | --- |
| Conta do Lojista, lojas e registros de aceite | Enquanto a conta existir; eliminados em até 30 dias depois do encerramento |
| Tokens de sessão | Até expirarem (30 dias) ou serem revogados |
| Dados dos Compradores | Enquanto a loja existir; eliminados em até 30 dias depois do encerramento da loja ou da conta |
| Registros técnicos de acesso | A Syndetis não mantém registros próprios de endereço IP; a Cloudflare e a AWS os guardam pelos prazos das próprias políticas |

Terminado o prazo, os dados são eliminados ou anonimizados, salvo as exceções do art. 16 da LGPD.

## 7. Seus direitos

Você pode pedir, a qualquer momento (art. 18 da LGPD):

- confirmação de que tratamos seus dados e acesso a eles;
- correção de dados incompletos, inexatos ou desatualizados;
- anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desacordo com a lei;
- portabilidade dos dados;
- informação sobre com quem compartilhamos seus dados;
- revogação do consentimento, quando ele for a base do tratamento;
- oposição a um tratamento feito com base no legítimo interesse.

Para exercer esses direitos, escreva para **contato@syndetis.online**. Podemos pedir uma confirmação de identidade para proteger você. Respondemos em até 15 dias (art. 19 da LGPD). Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD), em https://www.gov.br/anpd.

## 8. Segurança

Usamos conexões criptografadas (HTTPS), guardamos senhas apenas como hash BCrypt, guardamos tokens de sessão e códigos de login apenas como hash, criptografamos os tokens do Mercado Pago e limitamos o acesso aos dados. Nenhum sistema é totalmente imune a falhas. Se ocorrer um incidente de segurança que possa trazer risco ou dano relevante, avisaremos a ANPD e os titulares afetados, conforme o art. 48 da LGPD.

## 9. Crianças e adolescentes

A conta de Lojista é para maiores de 18 anos. A Syndetis não coleta intencionalmente dados de crianças.

## 10. Cookies

Usamos apenas cookies e armazenamento local necessários para o site funcionar. Detalhes na [Política de Cookies](#/legal/cookies).

## 11. Alterações

Quando esta Política mudar, publicaremos a nova versão nesta página, com a data. Mudanças relevantes serão avisadas no painel.
