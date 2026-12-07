import { Agent as HttpAgent } from 'node:http'
import { Agent as HttpsAgent } from 'node:https'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.TRANSMISSION_ORIGIN || 'http://127.0.0.1:9091'
  const Agent = target.startsWith('https:') ? HttpsAgent : HttpAgent
  const proxy = {
    '/transmission/rpc': { target, changeOrigin: true, agent: new Agent({ proxyEnv: process.env }) },
  }
  return { base: './', plugins: [react()], server: { proxy }, preview: { proxy } }
})
