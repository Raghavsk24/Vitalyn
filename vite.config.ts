import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { createHandler } from './supabase/functions/expert-reply/handler.ts';

/** On the development server, answers `/api/expert-reply` with the key from `.env.local`. */
function expertReply(): Plugin {
  return {
    name: 'vitalyn-expert-reply',
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, '');
      const handle = createHandler({
        apiKey: env.GEMINI_API_KEY?.trim() || undefined,
        model: env.GEMMA_MODEL?.trim() || undefined,
        fetch,
      });
      server.middlewares.use('/api/expert-reply', (request, response) => {
        // Only this computer may spend the key, even if the server is opened to the network.
        const address = request.socket.remoteAddress ?? '';
        if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address)) {
          response.writeHead(403).end();
          return;
        }
        const chunks: Buffer[] = [];
        request.on('data', (chunk: Buffer) => chunks.push(chunk));
        request.on('end', () => {
          const body = request.method === 'POST' ? Buffer.concat(chunks).toString() : undefined;
          const incoming = new Request('http://localhost/api/expert-reply', {
            method: request.method,
            body,
          });
          void handle(incoming)
            .then(async (result) => {
              response.writeHead(result.status, { 'Content-Type': 'application/json' });
              response.end(await result.text());
            })
            .catch(() => response.writeHead(500).end());
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), expertReply()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173 },
  build: {
    rolldownOptions: {
      output: {
        // React changes rarely, so browsers can keep it between releases.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    // A developer's `.env.local` must not switch the tests over to Gemma.
    env: { VITE_EXPERT_AI: '' },
    include: [
      'src/**/*.test.{ts,tsx}',
      'supabase/**/*.test.ts',
      'data/**/*.test.ts',
    ],
    setupFiles: ['./src/test-setup.ts'],
    restoreMocks: true,
    // The database tests start an embedded Postgres, which is slow on a cold run.
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
