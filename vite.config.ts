import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('three/build/three.core')) return 'math'
          if (id.includes('three/')) return 'three'
        },
      },
    },
  },
})
