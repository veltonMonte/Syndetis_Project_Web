## Direção visual solicitada pelo usuário

A referência atual é o modo liquid-refract do glasscn: https://glasscn-components.vercel.app/ e https://github.com/kostyniuk/glasscn-components. A aparência deve vir da refração da imagem atrás do botão. Não usar halos, preenchimento violeta emissivo, varredura de brilho ou massas coloridas internas. Essa solicitação prevalece sobre a gramática de plástico e iluminação descrita no bloco Echo gerado.

O HardwareButton mantém seus controles e semântica Echo, mas sua superfície é uma lente transparente. LiquidLens gera um mapa geométrico para uma cápsula; um filtro SVG desloca o backdrop na borda curva, deixando o centro plano. O backdrop-filter fica no próprio controle, antes da pintura da borda: aplicá-lo num filho refrata a própria borda e cria contornos duplicados. A curvatura tem um único perfil suave e a mola do ponteiro altera sua intensidade com uma pequena ondulação do fundo. O rótulo permanece nítido sobre a lente. O suporte óptico é usado em navegadores Chromium; outros mecanismos recebem vidro transparente com desfoque leve. Movimento reduzido conserva a lente estática, com opção explícita de ativar a animação na sessão.

A paleta da página continua preto azulado, azul-violeta e lavanda. A textura fornecida pelo usuário está em public/images/liquid-chrome.png. Sua presença atrás de parte das ações permite perceber a refração; ela pertence ao fundo da página, não é uma luz emitida pelo botão. Modelos de loja preservam suas paletas próprias editáveis.

O hover acompanha o cursor com deslocamento curto, pequena elasticidade e ondulação da refração; a posição é medida pela base imóvel para não haver oscilação na borda. Pressionar comprime o controle e soltar devolve a forma. Translação e escala ficam separadas do mecanismo de som/ativação do Echo. Não há camada specular, faixa luminosa nem halo.

Os aparelhos do hero apresentam uma direção editorial própria para a Oliva Studio: coleção no Mac e detalhe do Vaso Raiz no iPhone. A fotografia de cerâmica foi gerada para o protótipo e está em public/images/oliva-ceramics.png. Coleção, produtos e preços são demonstrativos. As telas continuam HTML nativo; somente a moldura do Mac é SVG. A moldura do telefone usa proporções de cantos consistentes em cada tamanho e metal neutro.

<!-- echo-ui:start -->
<!-- written by echo-ui-cli 0.3.2 from seed {"accent":"#6554e8","chassis":"#08051c","paper":"#f5f3ff","finish":0.7,"pills":true,"fontSans":"\"Segoe UI\", system-ui, sans-serif"} -->
# Design

This project's interface is **Echo UI**: tactile React components in `src\components\echo/`, on the grammar in the `echo-ui-core` package. This file is its look in Echo's terms. **In this codebase, build with those components; don't rebuild them from this file.** `npx echo-ui-cli which "<the job>"` names the part for a job, `npx echo-ui-cli docs <name>` shows it.

## Overview

A device, not a skin: molded plastic lit by one key light from the upper left, screens that glow, keys that travel when pressed. The grammar is fixed (the light, what each material is for, state without hue, motion as physics, sound as feedback, WCAG 2.2 AA). The vocabulary below (colour, type, radius, density, finish) comes from this project's seed, and its pale or dark chassis makes this a dark device.

## Colors

| Role | Value | For |
| --- | --- | --- |
| `--echo-surface` | #08051c | The molded chassis base. |
| `--echo-cap` | #262540 | Neutral button-cap plastic. |
| `--echo-cap-highlight` | #3f3e5e | The lit top rim of a bevel. |
| `--echo-cap-shadow` | #020011 | A cap's underside and side wall. |
| `--echo-well` | #000005 | Recesses: the shade a cap sits in. |
| `--echo-accent` | #6857eb | The one saturated colour — emissive marks: LEDs, LCD digits, the lit rail. |
| `--echo-accent-highlight` | #9baaee | Top-lit gloss on an active cap. |
| `--echo-accent-pressed` | #5346bf | The pressed or recording accent. |
| `--echo-accent-glow` | #7d73ff | What's lit: an LED, the current rail. On a light device, 3:1 on every ground. |
| `--echo-accent-ink` | #b0b2ff | What's lit, printed: a readout, a count, a current tab's text, and the focus ring. The glow on a dark device, a step deeper on a light one; AA on every ground. |
| `--echo-primary-cap-top` | #685be6 | Top of the primary cap's gradient. Guaranteed AA against its label, primary-cap-ink. |
| `--echo-primary-cap-mid` | #5e50d3 | Middle of the primary cap's gradient. |
| `--echo-primary-cap-base` | #4b3fae | Base of the primary cap's gradient. |
| `--echo-primary-cap-ink` | #f5f3ff | The label on the primary cap: the text on a dark device, near-white on a light one. |
| `--echo-pour-top` | #685be6 | The liquid a cap or slider fills with, under a label that also sits on the unlit plastic. AA against text. |
| `--echo-pour-mid` | #5e50d3 | Middle of the pour. |
| `--echo-pour-base` | #4b3fae | Base of the pour. |
| `--echo-accent-fill-top` | #abaefa | A bright accent fill that carries dark text. Emitted for your own use; no component paints it. |
| `--echo-accent-fill-base` | #7d73ff | Base of that fill. |
| `--echo-lcd` | #000003 | The screen field: dark glass, or paper glass on a light device. |
| `--echo-lcd-glow` | #7d73ff | Emissive tint on the screen. |
| `--echo-text` | #f5f3ff | Primary text. |
| `--echo-text-dim` | #b1afba | Secondary text. Still AA on every ground it is used on. |
| `--echo-seam` | #000002 | Panel seams and the darkest hairline. |

One saturated colour, with two jobs only: a lit cap (the primary action, the current page) and something emitting light (LEDs, LCD digits, the rail). A state is said in words and shape, never by hue: there's no success green or danger red.

## Typography

- `--echo-font-machine`: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif
- `--echo-font-sans`: "Segoe UI", system-ui, sans-serif
- `--echo-font-mono`: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace
- `--echo-font-lcd`: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace
- Text styles, as `font: var(--echo-type-<style>)`: machine-label, body, body-sm, caption, heading, readout, display.

## Layout

- Spacing, `--echo-space-1` to `--echo-space-12`: 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 32, 64px, at density `default`.
- Control heights: compact 32px, default 44px, large 60px. No target is smaller than 24×24px.
- Breakpoints: 560px, 640px, 900px, 1100px.

## Elevation & Depth

Raised parts catch light on their top edge and cast a shadow below; recessed parts are shaded at the top and lit at the bottom lip. Take a recipe, never a shadow written by hand:

- `--echo-shadow-well`: Set into the body: a field, a tray, the bed a cap sits in.
- `--echo-shadow-well-screen`: The glass of a screen or a readout.
- `--echo-shadow-well-deep`: A deep bezel: a large screen, a keypad's window.
- `--echo-shadow-groove`: A track cut into the body, for progress and levels.
- `--echo-shadow-edge`: Light catching the top edge of a small raised part.
- `--echo-shadow-hairline`: The lit lip under a divider.
- `--echo-shadow-chip`: A small raised part: a badge, a count.
- `--echo-shadow-key`: A low key standing on its seam.
- `--echo-shadow-cap`: A molded cap at rest.
- `--echo-shadow-cap-lit`: The lit cap, the one place the hardware turns accent.
- `--echo-shadow-panel`: A panel resting on the body.
- `--echo-shadow-lifted`: A panel lifted off the body, the way a card rises under the pointer.
- `--echo-shadow-chassis`: The device's own body.
- `--echo-shadow-tooltip`: A tooltip, the lowest thing that floats.
- `--echo-shadow-popover`: A popover or a small popup.
- `--echo-shadow-toast`: An announcement floating over the page.
- `--echo-shadow-modal`: A dialog, the highest thing that floats.
- `--echo-shadow-ring`: Keyboard focus around a raised part: a gap in the body's colour, then the accent's ink (the glow, on a dark device).
- `--echo-shadow-ring-inset`: Keyboard focus inside a well, where a ring outside would sit on the rim.
- `--echo-shadow-glow`: The glow of something lit: the current tab, the page you're on.

## Shapes

- Radius, `--echo-radius-*`: xs 2px, sm 6px, md 9px, lg 12px, xl 14px, 2xl 18px, 3xl 22px, full 999px, at this seed's radius 0.5 (0 crisp, 1 soft). Buttons and segments are pills (`pills`).
- Finish 0.7 (0 matte, 1 glossy): how brightly edges shine and how deep shadows fall.

## Motion

- Durations, `--echo-duration-*`: glitch 80ms, press 90ms, tick 120ms, swap 160ms, glide 190ms, sweep 220ms, pop 400ms, flood 700ms, each with its `--echo-ease-*`.
- Controls acknowledge you quickly; things that arrive and leave take a little longer; glass moves smoothly, pixels move in steps. Anything the hand can redirect moves on a spring. Under reduced motion, movement collapses to a fade or stops.

## Sound

- 9 tokens: tap, press, release, select, transition, notify, caution, error, celebrate. Dry and short, like a device. It confirms what you can see and never carries anything on its own; it starts muted until the person turns it on.

## Components

Installed here: accordion, card, checkbox, field, file-upload, hardware-button, layout, modal, number-field, pagination, panel, progress, roll, segmented, select, sheet, size, skeleton, table, tabs, textarea, toast. `npx echo-ui-cli which` names the rest by job.

## Do's and Don'ts

- Do use Echo's component for every job it has, and build what it lacks from Echo's parts, styled only with `var(--echo-*)`.
- Do keep one primary action per form or dialog, and put anything destructive behind a confirmation that names what happens.
- Do: every control has a name: `label`, `aria-label` or `aria-labelledby` (the types require it).
- Do: a form error goes in words, in the field's `error`; never colour alone.
- Do: announce with `toast()` from `useToast()`, under one `<Toaster>`.
- Do: never remove a focus ring, shrink a target below 24×24px, or put `aria-hidden` on something focusable.
- Don't write a colour, a shadow, a spacing or a duration by hand; don't restyle Echo from outside (a `className` it doesn't take, CSS aimed at `.echo-…`); don't show a state with colour alone.
- Don't mix another component library into an Echo screen. After changing UI, run `npx echo-ui-cli check`.
<!-- echo-ui:end -->


## Product — início do Maker

- Pedido do usuário em 29/10/2026: contas novas começam pela escolha entre criar com IA, criar sozinho e usar template. Nenhum modelo é aplicado automaticamente. No Básico, somente templates são liberados; as permissões vêm da API de assinaturas.
- Referência de composição: tela de escolha de criação do Gamma (https://help.gamma.app/en/articles/7838093-how-do-i-create-a-new-presentation-document-or-webpage-in-gamma) e fluxo de criação do Canva (https://www.canva.com/help/design-from-scratch/). A identidade violeta e os controles Liquid Glass existentes são preservados.
- Notebook e tablet são molduras do conteúdo da loja, solicitadas explicitamente pelo usuário. Aparecem somente na ação Visualizar, um dispositivo por vez. A advertência estática do Echo sobre imports de componentes em components/ui não implica trocar essas molduras por outro componente: esta é uma decisão explícita do produto, restrita à prévia.
- A edição acontece em uma área plana, sem moldura de dispositivo. Rascunhos ficam separados por conta; o catálogo começa vazio em projetos novos. Ao adequar um projeto ao Básico, preserve categorias e produtos, com uma cópia local do layout anterior.
- A geração com IA ainda não tem integração no backend. O fluxo coleta o briefing e informa essa condição; não simula geração nem debita solicitações.

## Product — aparência clara e escura

- Decisão explícita do usuário: oferecer as duas aparências nas configurações e iniciar com branco. O claro é o padrão sem preferência salva, independentemente do esquema do sistema operacional; o escuro preserva o visual anterior.
- A escolha aplica-se à interface da plataforma, incluindo painel e Maker, e fica salva por conta neste navegador. A configuração usa o mesmo componente em todas as telas de ajustes.
- O tema claro é gerado via createEchoTheme a partir da identidade violeta, com chassis branco e texto escuro. Nunca editar os papéis derivados à mão; regenerar com scripts/generate-appearance-theme.mjs. O bloco gerado acima documenta a paleta escura de origem, não o padrão da aplicação.
- Conteúdos de loja e telas de marca em dispositivos usam um escopo próprio de cores. A aparência da plataforma não reescreve o projeto da loja.


## Product — presença do fundo fluido

- Decisão do usuário em 01/12/2026, substituindo a de 62%/82%: todas as telas com fundo (início, Maker, Modelos, Sobre, Planos) usam a mesma fotografia da página inicial, de uma borda à outra da janela, por trás do cabeçalho e com a mesma intensidade (opacidade 100%). Um véu na cor da superfície protege o texto: lateral onde o texto fica à esquerda, central em Sobre e Planos, cujo texto é centralizado. A base se dissolve na página. Na galeria de modelos, a descrição fica sob o título, do lado do véu.
- A entrada do Maker, a galeria de modelos e a página Sobre compartilham esse fundo, além das telas que já o utilizavam.

- A área de abertura da página inicial estabelece um contexto próprio de empilhamento para manter o líquido atrás do conteúdo e acima do fundo da página. A textura é mais ampla, com maior presença à direita dos textos.

## Product — modelos de loja

- Referência fornecida em 30/10/2026: três composições HTML, com identidade editável e funcionamento responsivo. Os nomes exibidos são Linha, Forma e Essencial, sem associação a um segmento de lojistas.
- Linha preserva a marca central, abertura editorial em duas colunas e bloco de história. Forma usa abertura central, imagem em arco, categorias e cartões suaves. Essencial destaca busca, catálogo e informações de compra.
- A paleta e a tipografia da vitrine são independentes do tema da plataforma. As cores da referência vivem no registro de templates; controles de edição usam papéis gerados por createEchoTheme. A composição da vitrine usa papéis locais para respeitar a referência, sem alterar os controles Liquid Glass da plataforma.
- Galeria e início do Maker usam o mesmo renderer e oferecem prévia para computador e celular. A prévia usa produtos explicitamente demonstrativos. Aplicar um modelo mantém produtos e categorias vazios em uma loja nova.
- Não copiar selos de verificação, CNPJ, contatos ou condições comerciais fictícias do HTML. Textos neutros indicam conteúdo que deve ser preenchido pelo lojista.
- Os IDs linha, forma e essencial correspondem a estruturas reconhecidas pelo backend para o Standard. Conteúdo, fontes, logo, imagem e cor são editáveis; rearranjo de seções continua restrito ao Maker. O template ecommerce antigo permanece válido para rascunhos legados.
- Trocar o modelo preserva o catálogo e o conteúdo das seções compatíveis; uma cópia do projeto anterior fica salva por conta no navegador.

## Product — coleção premium

- Arquivo de referência fornecido em 30/10/2026: syndetis-modelos-premium.html. Os nomes exibidos passam a ser Presença, Impacto e Horizonte, sem associação a joalheria, moda ou cosméticos. A coleção original continua disponível.
- Presença usa Bodoni Moda/Jost, composição central e vinho; Impacto usa Barlow Condensed/Barlow, títulos expressivos, azul e bordas marcadas; Horizonte usa Instrument Serif/Figtree, superfícies arredondadas e petróleo. A identidade continua editável por loja.
- Decisão confirmada pelo usuário: todos os modelos, incluindo Presença, Impacto e Horizonte, ficam disponíveis nos dois planos. Premium identifica somente o estilo visual. O Básico de R$ 29 permite editar conteúdo, fontes, cores, logo e imagens dentro do template; o Maker de R$ 49 permite também alterar a estrutura, mantendo os limites de produtos e IA já definidos.
- A prévia da galeria premium permite testar variações, sacola lateral, quantidades, remoção e cálculo demonstrativo de frete. São estados locais da prévia: não chamam checkout, frete ou pedidos reais. A finalização de compra permanece desativada e o valor/prazo do frete é identificado como exemplo.
- Não levar ao lojista o catálogo fictício, avaliações, garantias, certificados, promessas de autenticidade, CNPJ ou contatos do HTML. Novos projetos seguem com catálogo e categorias vazios.
- A seção product-detail usa o produto selecionado do catálogo do rascunho, ou o primeiro disponível. O vínculo productId é serializado no layout e permitido dentro da estrutura fixa no Standard. A mesma seção pode ser adicionada em projetos livres no Maker.
- As ações e a sacola usam os componentes Echo existentes (HardwareButton, Field, Sheet, Accordion, NumberField e Progress). O portal da sacola fica fora da área escalada da prévia e devolve o foco ao controle que a abriu.

## Product — Coleção Movimento adicional

- Correção de escopo solicitada pelo usuário: a referência Zeleon/Born to Move dá origem a uma coleção nova, além das coleções Original e Premium. Ela não substitui as seis composições existentes. O total passa a ser 12 modelos.
- A coleção Movimento tem seis nomes neutros: Pulso, Âmbar, Aurora, Prisma, Vetor e Éon. Os tipos de produto usados nas imagens são exemplos de direção visual, sem limitar o template a um segmento.
- As seis bases têm DOM e ordem de seções diferentes: Pulso usa campanha com produtos em leque e cartão de vidro; Âmbar, editorial em duas colunas; Aurora, mosaico assimétrico; Prisma, produto central com características à esquerda e descrição à direita, seguindo a referência do patinete; Vetor começa pelo catálogo com categorias laterais e busca demonstrativa; Éon usa fotografia ampla em fundo escuro e faixa horizontal de produtos. A mesma base responsiva é usada na galeria, no Maker e nas molduras de dispositivos.
- Todas as coleções compartilham no máximo três colunas, a mesma altura de imagem (15rem) e reserva de descrição. A última coleção não aumenta seus cards para exibir o hero inteiro.
- Marquee e flutuação têm um controle comum de pausa. Movimento reduzido começa parado e pode ser retomado por escolha explícita. Miniaturas decorativas ficam paradas; somente a prévia aberta pode animar.
- As imagens de campanha são demonstrações geradas com a ferramenta integrada imagegen. As cópias finais em WebP mantêm transparência e dimensões acima de 1.000 px. Caminhos e prompts estão em docs/product/maker/motion-template-assets.md, na raiz do projeto.
- Aplicar um modelo não copia imagens, produtos ou categorias fictícios para a loja. Uma loja nova continua vazia; o lojista pode usar uma imagem de composição própria ou escolher até três produtos com foto no inspetor do hero. Fontes, textos e identidade são editáveis.
- Fotos com fundo opaco são aceitas em todas as bases: o inspetor permite Fotografia com fundo ou Produto recortado e enquadramento Mostrar imagem inteira ou Preencher quadro. Prisma permite preencher até três pares de característica e valor; dados demonstrativos não entram na loja nova.
- Os campos imageFit, imagePresentation e facts[] são conteúdo validado pelo backend. O campo productIds[] é conteúdo do hero, limitado a três identificadores textuais no Standard. O backend reconhece os seis IDs novos, preserva a estrutura fixa dos templates e mantém as permissões de edição estrutural do Maker. Não há alteração de preço, limites de produtos ou franquia de IA.
- A chamada de frete grátis da galeria é identificada como campanha demonstrativa. O conteúdo inicial da loja usa um aviso neutro, sem prometer frete, desconto ou certificações.

- Refinamento do Prisma: composição clara em três colunas, produto central ampliado e catálogo logo após o hero, conforme a referência do patinete. O título de produto da galeria é demonstrativo; o título do lojista continua editável.

## Product — Maker visual, fase 1
- Referência enviada em 30/10/2026: organização do Canva/Gamma, com ferramentas, canvas e inspetor. O editor é neutro e o chrome de marketing fica oculto durante a edição.
- Tema Echo próprio gerado por createEchoTheme, finish 0, aparência da conta e azul como ação. Preservar os botões personalizados existentes.
- Base da fase 1: tokens, conteúdo, reordenação, prévias e salvar/publicar. O refinamento abaixo acrescenta edição direta, blocos, histórico local e undo/redo; overrides por dispositivo continuam futuros.
- Rodapé de sistema protegido; checkout e sacola fora da lista editável. Nunca inventar CNPJ ou selo verificado.
- StorePreview atende editor, galeria, dispositivos e vitrine publicada pelo adaptador JSON. Contrato e critérios: docs/maker-fase-1.md.

## Product — paridade entre card e Maker
- O modelo define a estrutura e o fundo de campanha. No Pulso, o degradê azul/verde/coral não depende da cor de ação: mudar botões não transforma as três cores do fundo em uma única cor.
- Cards, inspeção e dispositivos usam StorePreviewFrame com larguras lógicas compartilhadas em STORE_VIEWPORTS. Reduzir a miniatura não aciona o layout de celular.
- Trocar de modelo aplica a identidade da base escolhida. Logo, catálogo e textos efetivamente personalizados são preservados; cópia padrão da base anterior e overrides de tema não devem contaminar a nova base. O layout anterior continua salvo na cópia de segurança por conta.
- Fotos ilustrativas da galeria continuam isoladas dos rascunhos novos. A correção solicitada foi do fundo/estilo, sem inserir produtos ou substituir imagens do lojista.

## Product — Maker simples
- Pedido do usuário: criar a loja deve ser fácil, com menos ferramentas simultâneas. A entrada recomenda templates e informa que a geração com IA ainda está em integração.
- Após o assistente de segmento, visual e marca, o editor abre em Sua página. Sua marca reúne nome, apresentação, logo, cores, fontes e cantos. O canvas ocupa a outra coluna; não há um quarto painel de propriedades.
- A capa é a seção selecionada inicialmente. Usar nomes cotidianos (Capa da loja, Imagem e texto), sem exigir conhecimento de hero, camadas ou CTA.
- Ordem das seções, enquadramento, composição com catálogo e aparência avançada começam recolhidos. Trocar visual permanece visível no cabeçalho. Ações estruturais aparecem somente para a seção selecionada e continuam sujeitas ao plano. No celular, tocar no lápis traz os controles de volta à tela.
- Formulários operacionais legados continuam acessíveis em Produtos e configurações (em três grupos: Produtos da prévia, Sua loja, Salvamento) até a migração para Gerenciamento, sem criar rotas ou módulos fictícios. Rascunhos, publicação, modelos e dados existentes continuam nos contratos atuais.
- Um controle por tarefa no painel: o seletor "Seção que você está editando" abre o inspetor e troca a seção; Ordem das seções fica abaixo dele, só para mover, ocultar e duplicar. "Adicionar seção aqui" aparece só acima e abaixo da seção selecionada. Dispositivo e zoom dividem uma única barra acima da página, com a dica de uso logo abaixo. As ferramentas da seção ficam no canto superior direito, ao lado do lápis, para não cobrir o título.


## Product — edição direta e recuperação
- Assistente de três passos com todos os 12 modelos nos dois planos. Exemplos apenas nas prévias; catálogo real vazio, decisão expressa do usuário.
- Edição de texto no canvas, ferramentas contextuais neutras, galeria visual de blocos e inserção na posição escolhida. Estrutura editável apenas no Maker.
- Desfazer/refazer de 50 ações, autosave com estado real do servidor e histórico explicitamente local. Exclusão com confirmação inline e ação Desfazer no toast, sem modal bloqueante.
- Revisão antes da publicação com conteúdo, contraste e diferenças locais. Checklist apenas do rascunho; não simular Pix/domínio/identidade configurados.
- A aparência das lojas continua derivada dos modelos compartilhados com os cards. Ferramentas do editor nunca aparecem na vitrine pública.

## Product — movimento da marca

- Decisão do usuário em 19/11/2026: a animação da logo (o bloco livre erguido, levado em arco e assentado no encaixe) e o bloco que marca a aba atual na barra de navegação do celular tocam para todos, mesmo quando o sistema pede movimento reduzido. Sem o trajeto, o bloco parecia se teletransportar. Isso vale só para esses dois movimentos, curtos e disparados pela própria pessoa (passar o mouse, focar, tocar numa aba); os demais continuam respeitando o movimento reduzido.
- Os dois movimentos animam só `transform`, num elemento HTML (não SVG), e rodam no compositor.

## Product — revisão de interface do app (01/12/2026)

- Painel: o título nomeia o contexto (Painel da loja), sem saudação nem frase de efeito. Abaixo dele, uma linha com o nome da loja e o estado da vitrine.
- O estado da vitrine é um LED: plástico apagado enquanto a vitrine não está no ar, aceso (`--echo-accent-glow`) quando está publicada. É o único lugar em que esse detalhe aparece.
- As áreas do painel (Pedidos, Produtos e estoque, Recebimentos, Plano e limites, Minha conta) usam o Tabs do Echo, com o trilho aceso na área aberta. No celular a lista rola para o lado.
- Filtro de status e Atualizar pedidos ficam na mesma linha do título da tabela. A legenda da tabela é só para leitores de tela.
- Entrada do Maker: os três cards de escolha não levam ilustrações de exemplo; o contexto (plano, loja, limite de produtos) é texto, sem pílulas.

## Product — barras de rolagem

- Decisão do usuário em 01/12/2026: nenhuma barra de rolagem visível no app, nos templates de loja ou nos cards de template. A rolagem continua funcionando por roda do mouse, toque, trackpad e teclado. Regra global em `src/index.css`.

## Product — navbar

- Decisão do usuário em 01/12/2026: a navbar é uma barra arredondada (cápsula) que flutua dentro da coluna da página, sem ocupar a largura inteira da janela. Ela fica fixa no topo ao rolar, com 12px de respiro acima; o espaço em volta deixa ver o conteúdo e não bloqueia cliques. Fundo translúcido com desfoque, linha fina e a sombra `--echo-shadow-tooltip`.

## Product — cards de modelo

- Revisão de 01/12/2026: as duas ações ficam numa linha só, abaixo da descrição. "Usar <modelo>" ocupa o espaço e "Pré-visualizar" fica ao lado, como botão discreto com ícone (o nome acessível continua "Pré-visualizar <modelo>"). A miniatura mantém a altura comum de 15rem e se dissolve na base em vez de cortar o texto da vitrine.
- As miniaturas são montadas quando chegam perto da tela (600px antes) e não são desmontadas depois. Até lá, o quadro de 15rem fica vazio, sem deslocar a grade.

## Product — face de destaque

- Títulos de página (`h1`, `h2` sem classe) e alguns títulos editoriais da plataforma usam uma serifada contra a interface em Segoe UI. O Echo não tem papel de fonte de destaque, então o projeto define `--font-display` em `src/index.css` (Georgia, 'Times New Roman', serif). Não escreva o nome da fonte nas regras; use o token.
- Os modelos de loja não leem esse token: cada loja tem as próprias fontes (`headingFont`/`bodyFont`).

## Product — refatoração visual (02/12/2026)

- Sem rótulo acima de título (eyebrow) em nenhuma tela da plataforma: o título fala sozinho. A classe `.eyebrow` saiu do CSS. Rótulos de controle (`.control-label`) usam a mesma voz dos rótulos de Field (sans, semibold), não a fonte mono.
- Um parágrafo sob o título só quando diz algo que o título e a tela não dizem. Saíram: a faixa "Ferramentas da loja" da Home (repetia a lista de passos e o botão levava aos Modelos, já no menu), o subtítulo da entrada do Maker (os três cards já explicam), a instrução repetida do painel lateral do Maker (fica só a dica sob a barra de dispositivo; no Básico, a linha do limite do plano), o kicker e o subtítulo da aba de planos do Painel, a frase de "Encerrar sessão" em Minha conta e a de "Gerencie os produtos" no catálogo.
- Uma ação principal por chamada final: Home e Planos ficam só com "Criar minha conta grátis" (o "Entrar" continua no cabeçalho e na barra do celular). O cabeçalho logado perdeu "Abrir o Maker", que levava ao mesmo lugar do link "Maker" do menu.
- Planos: sem "Início Rápido" no Standard; o selo "Mais completo" do Maker é um contorno, sem preenchimento. A linha de IA da tabela diz "Em breve", como os cards. O destaque do plano Maker usa `--echo-shadow-lifted`, sem halo violeta. As perguntas usam o Accordion do Echo. Os textos sobre gratuidade na fase de testes ficaram como estavam (pergunta em aberto com o dono).
- Painel, aba Plano e limites: o plano atual é a Card `raised`, os demais `screen`; nenhuma regra de fora mira `.echo-card`.
- Corpo de texto das páginas públicas subiu de 12–14px para 15–17px, com medida de 36 a 52 caracteres e entrelinha 1,7. Espaçamentos novos usam a escala `--echo-space-*`.
- Heróis centralizados (Sobre, Planos) no celular: o véu se mantém até o fim do texto, que antes caía sobre a parte escura da fotografia.
- O anel de foco de `<main>` após trocar de rota continua: só aparece para quem navega pelo teclado. Capturas automáticas que trocam o hash sem clique o mostram; é esperado.

## Product — imagens por upload (02/12/2026)

- Pedido do usuário: nenhuma tela pede o endereço (URL) de uma imagem. Logo (guia de criação e Sua marca), imagem de destaque das seções e foto do produto no catálogo usam `ImageUpload` (`src/components/image-upload.tsx`), sobre o `FileUpload` do Echo: o arquivo é escolhido ou solto na bandeja, a imagem atual aparece abaixo com "Remover imagem" (ConfirmButton). O "Endereço do botão" continua sendo um link, não uma imagem.
- O envio segue o contrato do módulo de mídia do integration-hub (`/api/integrations/media/stores/{id}/uploads`, PUT assinado e `finalize`), em `src/lib/media.ts`. JPG, PNG ou WebP até 8 MB; o hub devolve a URL pública em WebP, que é o que o layout e o catálogo guardam. Sem loja criada, a bandeja fica desativada e diz por quê.
- Os textos do `FileUpload` foram traduzidos para o português no próprio componente.

## Product — templates minimalistas e paridade galeria/editor (02/12/2026)

- Pedido do usuário: depois do login, "Modelos" sai da navegação (menu, barra do celular, rodapé e herói da Home). Logado, os modelos ficam dentro do Maker, em "Trocar visual". A galeria continua para visitantes.
- Um só cabeçalho de vitrine na galeria, no editor e na loja publicada: links reais (Departamentos, Coleção ou Produtos, Atendimento, conforme as seções da página) + marca + sacola. Saíram a busca de enfeite da galeria e a busca falsa do editor. A busca fica no catálogo, igual à da loja publicada (campo "Buscar produtos" + Buscar), compacta.
- No editor, cada seção fica num `.shop-editor-section-wrap`; regras de layout que dependem de filhos diretos de `.shop-viewport` precisam casar com o wrapper também (ex.: as colunas do Vetor).
- Cards de produto: foto, nome e preço. Um selo no máximo (o desconto; senão o selo do lojista). Tamanhos e parcelas ficam na página do produto. O botão do card aparece com o ponteiro em cima ou com o foco dentro do card; em telas de toque fica sempre visível.
- Camada mínima no fim de `store-templates.css`: barra de anúncio leve, linhas de 7%, nome do produto em peso normal, rodapé na cor da superfície. As identidades de cada template continuam mais específicas e mantêm a própria voz (Impacto segue em caixa alta e com bordas marcadas).

## Product — Mercado Pago no login e no Painel (02/12/2026)

- Pedido do usuário: "Continuar com Mercado Pago" no login e no cadastro, ao lado de Google e GitHub, e destaque no painel da loja. O botão vem primeiro e ocupa a linha inteira (é a conta em que a loja recebe); usa o ícone de carteira, sem desenhar o logo do Mercado Pago. Decisão do usuário em 02/12/2026: o botão aparece sempre, mesmo sem o perfil `oauth-mercadopago` ativo no auth-service; nesse caso, pressioná-lo mostra no card "O login com Mercado Pago ainda não está ativo" em vez de abrir uma página de erro. Google e GitHub continuam aparecendo só quando configurados. No cadastro, exige o mesmo aceite dos Termos que o formulário.
- O login com Mercado Pago só cria a conta Syndetis; ele não conecta os recebimentos. A conexão dos pagamentos continua na aba Recebimentos (app e escopos próprios).
- Painel: enquanto a plataforma tem o Mercado Pago ativo e a loja não conectou a conta, o cabeçalho mostra "Receber pelo Mercado Pago", que abre a aba Recebimentos. Some quando a conta está conectada.
## Product — liquid glass na plataforma (13/11/2026)
- Pedido do usuário: estruturar o front sem refatorar tudo, sem mudar a identidade e sem mexer no MacBook e no iPhone do início; levar o liquid glass e o fluido metálico do hero para nav bar, painel, Maker e caixas de texto, com upload de fotos e 100% responsivo.
- Material: `src/liquid-glass.css` define os papéis `--glass-*` misturados a partir dos papéis Echo (seguem claro, escuro e o escopo do Maker). Painel, configurações e Maker mostram `liquid-chrome-hd.jpg` fixo atrás da página, com véu da superfície para manter AA.
- Panel e Card ganharam a variante local `glass` (cópias editadas em `components/echo`). O `echo-ui-cli check` acusa essa variante como prop desconhecida porque compara com a API original; é decisão explícita deste pedido, não um desvio a corrigir.
- Caixas de texto: rótulo em caixa normal na fonte de leitura, poço de vidro com borda fina e um único anel de foco; Select, Field e Textarea com a mesma altura e canto.
- Nav bar: cápsula de vidro flutuante; o menu vira folha de vidro abaixo de 900px. O atalho "Abrir o Maker" saiu da barra porque repetia o link Maker.
- Maker: o tema azul próprio do editor foi removido; o editor usa a identidade violeta. Três áreas: barra (voltar, desfazer, visual, visualizar, publicar), painel lateral de vidro e canvas.
- Fotos: superado pelo envio via integration-hub (ver "imagens por upload"). Do seletor de 13/11 ficaram a foto no formato dela (quadrada para logo e produto, larga para capa), "Trocar foto", "Remover foto" com confirmação, "Manter a foto atual" e o aviso quando a imagem não carrega, tudo dentro do `ImageUpload`.

## Product — login e cadastro como obra emoldurada (04/12/2026)

- Pedido do usuário: o fundo animado foi recusado ("ficou horrível"); "deixe apenas a imagem", que as pessoas sintam admiração ao olhar, coerente com o resto do app. Composição escolhida por ele: "Obra emoldurada".
- `/entrar`, `/cadastro` e o retorno do OAuth são uma tela dividida: à esquerda a fotografia `public/images/liquid-waves.webp` inteira e nítida num quadro (`.auth-art`, raio `--echo-radius-3xl`, sombra `--echo-shadow-panel`, borda de vidro de 1px em `--echo-primary-cap-ink` a 24%), sem véu e sem movimento; à direita o formulário direto na superfície da página, sem card, com no máximo 400px.
- O título da página fica sobre a foto, em branco (`--echo-primary-cap-ink`), Georgia com a linha em itálico em `--echo-accent-1`, como na home. A sombra violeta (`--echo-accent-7`) mora na legenda e cresce com o texto, então só o pé da foto escurece.
- No computador o quadro é `position: sticky` na altura da janela enquanto o formulário (longo no cadastro) rola. No celular e no tablet (≤900px) a fotografia sangra até as bordas por trás do cabeçalho flutuante (cobrindo também a margem dele) e o formulário sobe sobre o pé dela como uma folha de cantos arredondados (`--echo-surface`, raio 3xl), no padrão das telas de login de apps. A faixa tem `25svh` (176–300px) além do cabeçalho, para que no 375×812 o botão de entrar fique na primeira tela, acima da barra de abas. Só o título fica na foto, alinhado ao formulário (coluna de 480px); o subtítulo some e o título do formulário cai para 24px. Pedido do usuário (04/12/2026): a faixa emoldurada anterior "não ficou tão legal" no celular.
- O cadastro lista os três pontos (Maker visual, Um só painel, Sem comissão) sob o botão, na coluna do formulário. Os links "Ainda não tem conta?"/"Já possui uma conta?" saíram: a alternância Entrar/Criar conta no topo da coluna já faz esse caminho.
- `LiquidBackdrop` e o shader WebGL foram removidos.
