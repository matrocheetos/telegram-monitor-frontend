import { useEffect, useRef } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useI18n } from '../../lib/i18n'

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000

export function PwaUpdatePrompt() {
  const { t } = useI18n()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(swUrl, registration) {
      if (!registration) return

      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current)
      }

      intervalRef.current = setInterval(() => {
        void (async () => {
          if (registration.installing || typeof navigator === 'undefined') {
            return
          }

          if ('connection' in navigator && !navigator.onLine) {
            return
          }

          try {
            const response = await fetch(swUrl, {
              cache: 'no-store',
              headers: {
                cache: 'no-store',
                'cache-control': 'no-cache',
              },
            })

            if (response.status === 200) {
              await registration.update()
            }
          } catch {
            // Ignore transient offline or network failures during background SW checks.
          }
        })()
      }, UPDATE_CHECK_INTERVAL_MS)
    },
  })

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [])

  if (!needRefresh) {
    return null
  }

  return (
    <div
      role="status"
      aria-live="polite"
      style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}
      className="fixed right-4 z-50 w-[calc(100vw-2rem)] max-w-sm bg-slate-900 text-white border border-slate-700 rounded-xl p-4 shadow-2xl flex flex-col gap-3"
    >
      <div className="flex items-start gap-3">
        <div
          className="w-9 h-9 rounded-lg bg-blue-600/20 border border-blue-500/40 text-sky-400 flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <svg
            className="w-5 h-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
        </div>

        <div className="flex flex-col gap-0.5 min-w-0">
          <p className="text-sm font-bold text-white leading-snug">{t.pwa.updateTitle}</p>
          <p className="text-xs text-slate-300 leading-relaxed">{t.pwa.updateDescription}</p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          className="h-10 px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
        >
          {t.pwa.updateLater}
        </button>
        <button
          type="button"
          onClick={() => {
            void updateServiceWorker(true)
          }}
          className="h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
        >
          {t.pwa.updateAction}
        </button>
      </div>
    </div>
  )
}
