import { useCallback, useEffect, useState } from 'react'

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  prompt(): Promise<void>
}

export type PwaInstallMode = 'native' | 'ios' | 'installed' | 'unsupported'

export type TriggerInstallResult = 'accepted' | 'dismissed' | 'ios' | 'unsupported'

const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)'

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

function isDesktopViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }

  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches
}

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }

  const ua = navigator.userAgent || ''
  if (/Android|Windows|Linux|CrOS/i.test(ua)) {
    return false
  }

  const isIosDevice =
    /iPad|iPhone|iPod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
  const isOtherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser|Chrome/i.test(ua)

  return isIosDevice && /Safari/i.test(ua) && !isOtherBrowser
}

export function usePwaInstall(): {
  installMode: PwaInstallMode
  canInstall: boolean
  isInstalled: boolean
  triggerInstall: () => Promise<TriggerInstallResult>
} {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isStandaloneDisplayMode())
  const [isDesktop, setIsDesktop] = useState<boolean>(() => isDesktopViewport())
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

    const standaloneQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null

    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setDeferredPrompt(null)
        setIsInstalled(true)
      }
    }

    if (standaloneQuery && typeof standaloneQuery.addEventListener === 'function') {
      standaloneQuery.addEventListener('change', handleDisplayModeChange)
    }

    const desktopQuery =
      typeof window.matchMedia === 'function' ? window.matchMedia(DESKTOP_MEDIA_QUERY) : null

    const handleDesktopChange = (event: MediaQueryListEvent) => {
      setIsDesktop(event.matches)
    }

    if (desktopQuery && typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleDesktopChange)
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
      if (standaloneQuery && typeof standaloneQuery.removeEventListener === 'function') {
        standaloneQuery.removeEventListener('change', handleDisplayModeChange)
      }
      if (desktopQuery && typeof desktopQuery.removeEventListener === 'function') {
        desktopQuery.removeEventListener('change', handleDesktopChange)
      }
    }
  }, [])

  const installMode: PwaInstallMode = isInstalled
    ? 'installed'
    : deferredPrompt
      ? 'native'
      : iosSafari && !isDesktop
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

    if (iosSafari && !isDesktop) {
      return 'ios'
    }

    return 'unsupported'
  }, [deferredPrompt, iosSafari, isDesktop, isInstalled])

  return {
    installMode,
    canInstall,
    isInstalled,
    triggerInstall,
  }
}
