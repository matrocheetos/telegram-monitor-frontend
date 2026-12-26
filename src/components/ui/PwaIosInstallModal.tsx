import { useEffect } from 'react'
import { useI18n } from '../../lib/i18n'
import { useBodyScrollLock } from './useBodyScrollLock'

export interface PwaIosInstallModalProps {
  isOpen: boolean
  onClose: () => void
}

export function PwaIosInstallModal({ isOpen, onClose }: PwaIosInstallModalProps) {
  const { t } = useI18n()

  useBodyScrollLock(isOpen)

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) {
    return null
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-ios-install-title"
      onClick={onClose}
      className="fixed inset-0 z-50 lg:hidden flex items-center justify-center p-4 bg-slate-900/72 backdrop-blur-xs overscroll-contain overflow-y-auto pb-safe"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md bg-white border border-slate-300 rounded-xl p-5 shadow-2xl flex flex-col gap-4 my-auto text-slate-900"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-300 text-blue-700 flex items-center justify-center shrink-0"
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
                <rect x="6" y="2" width="12" height="20" rx="2" />
                <line x1="12" y1="18" x2="12.01" y2="18" />
              </svg>
            </div>

            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-bold tracking-wider uppercase text-blue-700 leading-snug">
                {t.pwa.iosModalBadge}
              </span>
              <h2
                id="pwa-ios-install-title"
                className="text-lg font-bold text-slate-900 leading-tight"
              >
                {t.pwa.iosModalTitle}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="w-11 h-11 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <ol className="flex flex-col gap-3">
          <li className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div
              className="w-8 h-8 rounded-md bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3v12" />
                <polyline points="8 7 12 3 16 7" />
                <path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
              </svg>
            </div>
            <p className="text-sm text-slate-700 leading-snug pt-1">
              <span className="font-bold text-slate-900 mr-1">1.</span>
              {t.pwa.iosStep1}
            </p>
          </li>

          <li className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div
              className="w-8 h-8 rounded-md bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <line x1="12" y1="8" x2="12" y2="16" />
                <line x1="8" y1="12" x2="16" y2="12" />
              </svg>
            </div>
            <p className="text-sm text-slate-700 leading-snug pt-1">
              <span className="font-bold text-slate-900 mr-1">2.</span>
              {t.pwa.iosStep2}
            </p>
          </li>

          <li className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div
              className="w-8 h-8 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <p className="text-sm text-slate-700 leading-snug pt-1">
              <span className="font-bold text-slate-900 mr-1">3.</span>
              {t.pwa.iosStep3}
            </p>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="h-11 w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-bold rounded-lg transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          {t.pwa.iosModalDone}
        </button>
      </div>
    </div>
  )
}
