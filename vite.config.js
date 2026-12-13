import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { handleChat, handleHealth } from './server/chat.js'

// Serves /api/chat during `npm run dev`, the same as server.js does in production.
// GROQ_API_KEY has no VITE_ prefix, so Vite never puts it in the browser bundle.
const chatApi = (apiKey) => ({
  name: 'chat-api',
  configureServer(server) {
    server.middlewares.use('/api/chat', (req, res) => handleChat(req, res, apiKey))
    server.middlewares.use('/api/health', handleHealth)
  },
  configurePreviewServer(server) {
    server.middlewares.use('/api/chat', (req, res) => handleChat(req, res, apiKey))
    server.middlewares.use('/api/health', handleHealth)
  },
})

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), chatApi(env.GROQ_API_KEY || process.env.GROQ_API_KEY)],
  }
})
