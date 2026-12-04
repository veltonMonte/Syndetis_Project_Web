import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

/**
 * Modo demonstração (src/lib/demo-api.ts): guarda em memória as imagens enviadas pelo navegador e as
 * devolve em /__demo-media/<id>. Existe só em `npm run dev` (apply: 'serve').
 */
function demoMedia(): Plugin {
  const files = new Map<string, { type: string; body: Buffer }>()
  return {
    name: 'syndetis-demo-media',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__demo-media/', (req, res) => {
        const id = decodeURIComponent((req.url || '').replace(/^\//, '').split('?')[0])
        if (req.method === 'PUT') {
          const chunks: Buffer[] = []
          req.on('data', (chunk: Buffer) => chunks.push(chunk))
          req.on('end', () => {
            files.set(id, { type: String(req.headers['content-type'] || 'image/png'), body: Buffer.concat(chunks) })
            res.statusCode = 200
            res.end()
          })
          return
        }
        const file = files.get(id)
        if (!file) { res.statusCode = 404; res.end(); return }
        res.setHeader('Content-Type', file.type)
        res.end(file.body)
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const gatewayUrl = env.VITE_GATEWAY_URL || 'http://127.0.0.1:8080'
  const target = new URL(gatewayUrl)
  const loopback = (hostname: string) => ['localhost', '127.0.0.1', '[::1]'].includes(hostname)
  return {
    plugins: [react(), tailwindcss(), demoMedia()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      proxy: Object.fromEntries(
        ['/api', '/oauth2', '/login/oauth2', '/.well-known'].map((path) => [
          path,
          {
            target: gatewayUrl,
            changeOrigin: false,
            configure(proxy) {
              proxy.on('proxyReq', (outgoing, incoming) => {
                // The local gateway advertises its own origin to Spring. Adapt only
                // same-origin browser requests between loopback development servers.
                // Cross-origin callers and remote gateways keep their original Origin.
                const origin = incoming.headers.origin
                const host = incoming.headers.host
                if (!origin || !host || !loopback(target.hostname)) return
                try {
                  const source = new URL(origin)
                  if (source.origin === `http://${host}` && loopback(source.hostname)) {
                    outgoing.setHeader('Origin', target.origin)
                  }
                } catch {
                  /* leave malformed origins for the gateway to reject */
                }
              })
            },
          },
        ]),
      ) as import('vite').ServerOptions['proxy'],
    },
  }
})
