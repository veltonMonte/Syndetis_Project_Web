# Mídia de lojas

Módulo do hub porque armazenamento e transformação são integrações de I/O; o core continua guardando somente URLs. Desabilitado por padrão (`MEDIA_ENABLED=false`). Não aceita arquivo por multipart no processo HTTP do hub: a transferência usa PUT pré-assinado direto para S3 compatível.

## Contrato

Todas as rotas usam o JWT global do hub, role SELLER/ADMIN e confirmação de acesso via `GET {CORE_SERVICE_URL}/api/stores/{storeId}`, encaminhando o Bearer do usuário ao `StoreAccessGuard` existente. Falha do core não concede acesso. Nenhuma credencial interna substitui a identidade do vendedor.

- `POST /media/stores/{storeId}/uploads`, corpo `{"contentType":"image/jpeg","bytes":12345}`: retorna `id`, `uploadUrl`, `expiresAt`, tamanho e cabeçalho Content-Type. PUT deve enviar exatamente os bytes declarados (Content-Length é assinado) e o Content-Type retornado. Não enviar Authorization do aplicativo ao S3. Nomes e chaves enviados pelo cliente são recusados pela validação global.
- Enviar Blob/arquivo por PUT para `uploadUrl`, antes de `expiresAt` (120 s por padrão, máximo 300 s).
- `POST /media/stores/{storeId}/uploads/{id}/finalize`: 200 com estado PENDING/READY/REJECTED. Finalizar antes do vencimento. READY retorna `url` e `thumbnailUrl`, sempre WebP; REJECTED retorna motivo e nenhuma URL. Finalizações concorrentes retornam 409; fila local ocupada, 429. Erros transitórios do armazenamento mantêm PENDING para repetição; uma resposta READY é idempotente.
- `GET /media/stores/{storeId}/uploads/{id}`: consulta o resultado autorizado. Um PENDING vencido é recusado ao finalizar; sua reserva já não bloqueia novos uploads. Metadados temporários expiram após 24 h. Não há endpoint de resgate para cupom neste módulo.

Chave original: `stores/{UUID da loja}/{UUID gerado}`. Não deriva de nome/extensão do cliente. Resultados: `processed/stores/{loja}/{id}/{geração}/web.webp` e `thumbnail.webp`; geração por tentativa evita sobrescrita por um worker atrasado. O original nunca vira uma URL pública. O download é limitado enquanto lê o stream; magic bytes e decoder precisam concordar com jpeg/png/webp. SVG, GIF e demais formatos são recusados. sharp limita pixels/dimensões, aplica orientação e recodifica sem metadados/EXIF/ICC/XMP. Web até 1920 px, miniatura até 320 px, sem ampliar imagens pequenas.

## Cota e persistência

`MEDIA_STORE_QUOTA` limita a quantidade de imagens READY mais reservas PENDING ainda válidas por loja. Tamanho de cada upload: `MEDIA_MAX_BYTES`; dimensões e área: `MEDIA_MAX_DIMENSION` e `MEDIA_MAX_PIXELS`. A cota é de imagens, não de bytes acumulados. Não foi criada uma regra de plano, pois não há limite de mídia contratado no documento de planos.

Redis compartilha reservas e estados entre réplicas: Lua reserva/conta atomicamente, lock de processamento com token e prazo, commit condicionado ao token e à reserva não vencida. READY persiste sem TTL. REJECTED libera a vaga; reservas vencidas são removidas ao reservar novamente. Use Redis persistente com política **noeviction** e AOF/backup: perder o ledger perde a contagem; não usar um Redis descartável como fonte de cota em produção. Transformação limitada a dois jobs simultâneos por processo; não bloqueia os controles JWT/rate limit existentes.

## Configuração de armazenamento (pendente de infraestrutura)

Exemplos em `.env.example`, repassados pelo Compose. `S3_ENDPOINT` vazio usa AWS; endpoint customizado usa path style. `S3_REGION`, `S3_BUCKET`, `S3_PUBLIC_BASE_URL`; credenciais por `S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY` ou cadeia IAM do SDK. HTTPS obrigatório, exceto localhost/127.0.0.1/minio no desenvolvimento. A origem do CDN é configurada pelo operador, nunca pelo cliente.

Antes de habilitar:

1. Bucket privado; identidade do hub com Get/Put/DeleteObject. Nenhum acesso público a `stores/`. CDN/leitura pública restrita a `processed/`, sem permissão de escrita pública. Não torne o bucket inteiro público.
2. CORS do bucket para a origem exata do frontend, PUT e Content-Type, Content-Length quando exigido pelo cliente; expor somente cabeçalhos necessários. A API de assinatura não cria bucket ou política automaticamente.
3. Lifecycle de expiração do prefixo `stores/` após um dia, inclusive versões não correntes se versionamento estiver ativo: clientes podem repetir o PUT até o prazo expirar e processos podem falhar antes do delete. O caminho feliz apaga o original; falhas de remoção são registradas sem revogar um resultado já READY. Configurar monitoramento desses avisos e limpeza de gerações órfãs de processamento interrompido. Não expirar automaticamente resultados READY.
4. Gateway: as três rotas (`POST /api/integrations/media/stores/{id}/uploads`, `POST .../{upload}/finalize`, `GET .../{upload}`) exigem JWT e são encaminhadas sem o prefixo `/api/integrations`; criação e finalização têm limite próprio, `MEDIA_RATE_LIMIT` (60 por minuto). Falta incluir as variáveis de mídia em ConfigMap/Secret no Kubernetes.

## Testes sem provedor real

Foi usado **cliente S3 falso**, com sharp real e JWT assinado localmente, conforme a alternativa permitida; nenhum upload real, AWS, MinIO remoto ou API de negócio foi chamado. A assinatura S3 é gerada localmente pelo SDK com credenciais fictícias e verifica prazo e cabeçalhos. MinIO não foi adicionado ao Compose.

```powershell
cd services/integration-hub
npm ci
npm test
docker run --rm -d --name sol-media-redis-test -p 127.0.0.1:56387:6379 redis:7-alpine
$env:SOL_TEST_REDIS_URL='redis://127.0.0.1:56387'
npm run test:e2e
npm run lint
npm run build
docker stop sol-media-redis-test
```

Sem `SOL_TEST_REDIS_URL`, os três testes de Lua/Redis são explicitamente ignorados; o restante funciona sem Docker usando fakes. Na validação desta entrega, os três também foram executados e passaram no Redis local isolado.
