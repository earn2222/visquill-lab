import { defineConfig } from 'vite'
import { demoScannerPlugin } from './plugins/vite-plugin-demo-scanner'
import { demoBundlerPlugin } from './plugins/vite-plugin-demo-bundler'
import path from 'path'

export default defineConfig({
  plugins: [

    demoScannerPlugin({
      demosDir: path.resolve(__dirname, '../blueprints/src'),
      exclude: ['node_modules', 'basics', 'lens-kit', 'utils'],
      outFile: "blueprints.json"
    }),
    demoBundlerPlugin({
      demosDir: path.resolve(__dirname, '../blueprints/src'),
      exclude: ['node_modules', 'basics', 'lens-kit', 'utils'],
      outDir: 'dist/blueprints'
    }),
    demoScannerPlugin({
      demosDir: path.resolve(__dirname, '../home-screen/src'),
      exclude: ['node_modules'],
      outFile: "home.json"
    }),
    demoBundlerPlugin({
      demosDir: path.resolve(__dirname, '../home-screen/src'),
      exclude: ['node_modules'],
      outDir: 'dist/home'
    })
  ],

  resolve: {
    alias: {
      '@visquill/visquill-blueprints': path.resolve(__dirname, '../blueprints/src/index.ts'),
      '/blueprints': path.resolve(__dirname, '../blueprints'),
      '/home-screen': path.resolve(__dirname, '../home-screen'),
    }
  },

  build: {
    outDir: 'dist',
    sourcemap: false,
    minify: false,
    rollupOptions: {
      output: {
        preserveModules: false,
        manualChunks: undefined
      }
    }
  },

  base: '/visquill-explorer/',

  server: {
    port: 3000,
    open: true,
    fs: {
      allow: ['..']
    }
  }
})