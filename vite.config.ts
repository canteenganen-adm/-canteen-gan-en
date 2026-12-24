import { defineConfig } from 'vite'
import path from 'path'
import fs from 'fs'
import { createHash } from 'crypto'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'


function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

/** Menulis sw.js berisi daftar semua berkas hasil build, supaya HP kasir bisa membuka aplikasi tanpa sinyal. */
function ganenServiceWorker() {
  return {
    name: 'ganen-service-worker',
    apply: 'build' as const,
    generateBundle(_opsi: unknown, bundle: Record<string, unknown>) {
      const berkas = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html').map((f) => '/' + f)
      const daftar = ['/index.html', ...berkas]
      const versi = createHash('sha1').update(daftar.join()).digest('hex').slice(0, 10)
      const source = fs.readFileSync(path.resolve(__dirname, 'src/sw.tpl.js'), 'utf8')
        .replace('__VERSI__', versi).replace('__DAFTAR__', JSON.stringify(daftar))
      ;(this as unknown as { emitFile: (f: object) => void }).emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({
  plugins: [
    figmaAssetResolver(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
    ganenServiceWorker(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
})
