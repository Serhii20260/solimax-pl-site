import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Варіант сайту: VITE_SITE=de -> solimax.de (base /de/, API /de-api).
// Без змінної — solimax.pl, рівно як було. Див. src/lib/site.ts.
const site = (process.env.VITE_SITE || loadEnv(process.env.NODE_ENV || 'production', process.cwd()).VITE_SITE) === 'de' ? 'de' : 'pl'

// Для DE: index.html без Google Fonts (жодних запитів до третіх серверів),
// мова документа de, шлях до постера під /de/. Для PL html не чіпається.
const deIndexHtml = (): Plugin => ({
  name: 'solimax-de-index-html',
  transformIndexHtml(html) {
    if (site !== 'de') return html
    return html
      .replace('<html lang="en">', '<html lang="de">')
      .replace('<title>solimax-pl</title>', '<title>Solimax – Photovoltaik, Speicher und Wärmepumpen</title>')
      .replace('href="/pl/hero-poster.webp"', 'href="/de/hero-poster.webp"')
      .replace(/\s*<link rel="preconnect" href="https:\/\/fonts\.[^>]*>/g, '')
      .replace(/\s*<!-- Barlow Condensed[\s\S]*?<\/noscript>/, '')
  },
})

export default defineConfig({
  plugins: [react(), deIndexHtml()],
  base: `/${site}/`,
  server: {
    proxy: {
      [`/${site}-api`]: {
        target: "http://127.0.0.1:4000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/(pl|de)-api/, "/api"),
      },
      "/api": {
        target: "http://127.0.0.1:4000",
        changeOrigin: true,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-router': ['react-router-dom'],
        },
      },
    },
  },
})
