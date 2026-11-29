import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In dev, Vite forwards every /api request to the Flask backend.
// We use 127.0.0.1 instead of "localhost" on purpose: on Macs, AirPlay Receiver
// also listens on port 5000 and "localhost" can reach it instead of Flask (you get a 403).
// If your backend runs elsewhere: BACKEND_URL=http://127.0.0.1:5001 npm run dev
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://127.0.0.1:5000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': BACKEND_URL,
    },
  },
})
