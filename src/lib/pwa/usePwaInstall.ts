import { useCallback, useEffect, useState } from 'react'

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  prompt(): Promise<void>
}

export type PwaInstallMode = 'native' | 'ios' | 'installed' | 'unsupported'

export type TriggerInstallResult = 'accepted' | 'dismissed' | 'ios' | 'unsupported'

function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  const standaloneMedia =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches

  const navigatorStandalone = Boolean(
    (navigator as Navigator & { standalone?: boolean }).standalone,
  )

  return standaloneMedia || navigatorStandalone
}

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }

  const ua = navigator.userAgent || ''
  const isIosDevice =
    /iPad|iPhone|iPod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
  const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser/i.test(ua)

  return isIosDevice && /Safari/i.test(ua) && !isOtherIosBrowser
}

export function usePwaInstall(): {
  installMode: PwaInstallMode
  canInstall: boolean
  isInstalled: boolean
  triggerInstall: () => Promise<TriggerInstallResult>
} {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isStandaloneDisplayMode())
  const [iosSafari] = useState<boolean>(() => isIosSafari())

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
    }

    const handleAppInstalled = () => {
      setDeferredPrompt(null)
      setIsInstalled(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null

    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setDeferredPrompt(null)
        setIsInstalled(true)
      }
    }

    if (mediaQuery && typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleDisplayModeChange)
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
      if (mediaQuery && typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', handleDisplayModeChange)
      }
    }
  }, [])

  const installMode: PwaInstallMode = isInstalled
    ? 'installed'
    : deferredPrompt
      ? 'native'
      : iosSafari
        ? 'ios'
        : 'unsupported'

  const canInstall = installMode === 'native' || installMode === 'ios'

  const triggerInstall = useCallback(async (): Promise<TriggerInstallResult> => {
    if (isInstalled) {
      return 'unsupported'
    }

    if (deferredPrompt) {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      setDeferredPrompt(null)
      return choice.outcome
    }

    if (iosSafari) {
      return 'ios'
    }

    return 'unsupported'
  }, [deferredPrompt, iosSafari, isInstalled])

  return {
    installMode,
    canInstall,
    isInstalled,
    triggerInstall,
  }
}
