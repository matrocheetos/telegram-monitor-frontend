import { bindings, defineConfig } from 'cf/config'
import * as entrypoint from './src/worker/index.ts' with { type: 'cf-worker' }

export default defineConfig(({ mode }) => ({
  worker: {
    name: 'telegram-monitor-frontend',
    compatibilityDate: '2026-11-10',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint,
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*'],
    },
    env: {
      ASSETS: bindings.assets(),
      BACKEND_ORIGIN: bindings.text(
        mode === 'development'
          ? 'http://localhost:8080'
          : 'https://api.promos.matrochares.qzz.io',
      ),
    },
    domains: ['promos.matrochares.qzz.io'],
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        headSamplingRate: 1,
      },
      traces: {
        enabled: true,
        headSamplingRate: 0.01,
      },
    },
    workersDev: false,
    previewUrls: false,
  },
}))
