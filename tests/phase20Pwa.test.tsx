import React, { useState } from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  createMemoryHistory,
} from '@tanstack/react-router'
import type { RegisterSWOptions } from 'vite-plugin-pwa/types'
import { I18nProvider, ptBR, enUS } from '../src/lib/i18n'
import { AppSidebar } from '../src/components/layout/AppSidebar'

const swMockState = {
  initialNeedRefresh: false,
  updateServiceWorker: vi.fn(async () => {}),
  capturedOptions: undefined as RegisterSWOptions | undefined,
}

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: (options?: RegisterSWOptions) => {
    swMockState.capturedOptions = options
    const [needRefresh, setNeedRefresh] = useState(swMockState.initialNeedRefresh)
    const [offlineReady, setOfflineReady] = useState(false)
    return {
      needRefresh: [needRefresh, setNeedRefresh],
      offlineReady: [offlineReady, setOfflineReady],
      updateServiceWorker: swMockState.updateServiceWorker,
    }
  },
}))

import { PwaUpdatePrompt } from '../src/components/ui/PwaUpdatePrompt'

describe('Fase 20–22: PWA Update Prompt, Install Flow, and i18n', () => {
  let queryClient: QueryClient
  const originalUserAgentDescriptor = Object.getOwnPropertyDescriptor(window.navigator, 'userAgent')
  const originalMaxTouchPointsDescriptor = Object.getOwnPropertyDescriptor(
    window.navigator,
    'maxTouchPoints',
  )
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    swMockState.initialNeedRefresh = false
    swMockState.updateServiceWorker = vi.fn(async () => {})
    swMockState.capturedOptions = undefined

    Object.defineProperty(window.navigator, 'userAgent', {
      value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
      configurable: true,
    })
    Object.defineProperty(window.navigator, 'maxTouchPoints', {
      value: 0,
      configurable: true,
    })
    Object.defineProperty(window, 'matchMedia', {
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
      configurable: true,
      writable: true,
    })

    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    if (originalUserAgentDescriptor) {
      Object.defineProperty(window.navigator, 'userAgent', originalUserAgentDescriptor)
    }
    if (originalMaxTouchPointsDescriptor) {
      Object.defineProperty(window.navigator, 'maxTouchPoints', originalMaxTouchPointsDescriptor)
    }
    window.matchMedia = originalMatchMedia
  })

  async function renderSidebar(locale: 'pt-BR' | 'en-US' = 'pt-BR') {
    const rootRoute = createRootRoute()
    const indexRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/',
      component: () => <AppSidebar role="user" username="mateus" />,
    })
    const dummyRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/$any',
      component: () => <div>Dummy</div>,
    })

    const routeTree = rootRoute.addChildren([indexRoute, dummyRoute])
    const history = createMemoryHistory({ initialEntries: ['/'] })
    const router = createRouter({ routeTree, history })
    await router.load()

    return render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider initialLocale={locale}>
          <RouterProvider router={router} />
        </I18nProvider>
      </QueryClientProvider>,
    )
  }

  describe('PwaUpdatePrompt', () => {
    it('renders nothing when needRefresh is false', () => {
      swMockState.initialNeedRefresh = false
      const { container } = render(
        <I18nProvider initialLocale="pt-BR">
          <PwaUpdatePrompt />
        </I18nProvider>,
      )

      expect(container).toBeEmptyDOMElement()
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('renders accessible toast in pt-BR and triggers updateServiceWorker(true) on reload click', () => {
      swMockState.initialNeedRefresh = true
      render(
        <I18nProvider initialLocale="pt-BR">
          <PwaUpdatePrompt />
        </I18nProvider>,
      )

      const toast = screen.getByRole('status')
      expect(toast).toBeInTheDocument()
      expect(screen.getByText('Nova versão disponível')).toBeInTheDocument()
      expect(
        screen.getByText('Atualize para carregar as melhorias mais recentes.'),
      ).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }))
      expect(swMockState.updateServiceWorker).toHaveBeenCalledWith(true)
    })

    it('renders in en-US and dismisses toast when Later is clicked', () => {
      swMockState.initialNeedRefresh = true
      render(
        <I18nProvider initialLocale="en-US">
          <PwaUpdatePrompt />
        </I18nProvider>,
      )

      expect(screen.getByText('New version available')).toBeInTheDocument()
      expect(screen.getByText('Reload to load the latest improvements.')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Later' }))
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('schedules periodic SW update checks and clears the interval on unmount', async () => {
      vi.useFakeTimers()
      const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')
      const fetchMock = vi.fn().mockResolvedValue({ status: 200 })
      vi.stubGlobal('fetch', fetchMock)

      const { unmount } = render(
        <I18nProvider initialLocale="pt-BR">
          <PwaUpdatePrompt />
        </I18nProvider>,
      )

      const updateSpy = vi.fn().mockResolvedValue(undefined)
      const fakeRegistration = {
        installing: null,
        update: updateSpy,
      } as unknown as ServiceWorkerRegistration

      swMockState.capturedOptions?.onRegisteredSW?.('/sw.js', fakeRegistration)

      await act(async () => {
        await vi.advanceTimersByTimeAsync(60 * 60 * 1000)
      })

      expect(fetchMock).toHaveBeenCalledWith('/sw.js', {
        cache: 'no-store',
        headers: {
          cache: 'no-store',
          'cache-control': 'no-cache',
        },
      })
      expect(updateSpy).toHaveBeenCalledTimes(1)

      unmount()
      expect(clearIntervalSpy).toHaveBeenCalled()
    })
  })

  describe('usePwaInstall and AppSidebar Install Flow', () => {
    it('hides the install button on desktop browsers when beforeinstallprompt has not fired', async () => {
      await renderSidebar('pt-BR')

      expect(
        screen.queryByRole('button', { name: 'Instalar aplicativo no dispositivo' }),
      ).not.toBeInTheDocument()
    })

    it('shows install button on beforeinstallprompt, invokes prompt(), and hides after appinstalled', async () => {
      await renderSidebar('pt-BR')

      const promptSpy = vi.fn().mockResolvedValue(undefined)
      const promptEvent = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
        platforms: string[]
        userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
        prompt: () => Promise<void>
      }
      promptEvent.platforms = ['web']
      promptEvent.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' })
      promptEvent.prompt = promptSpy

      act(() => {
        window.dispatchEvent(promptEvent)
      })

      expect(promptEvent.defaultPrevented).toBe(true)
      const installBtn = await screen.findByRole('button', {
        name: 'Instalar aplicativo no dispositivo',
      })
      expect(installBtn).toHaveTextContent('Instalar App')

      fireEvent.click(installBtn)
      await waitFor(() => {
        expect(promptSpy).toHaveBeenCalledTimes(1)
      })

      act(() => {
        window.dispatchEvent(new Event('appinstalled'))
      })

      expect(
        screen.queryByRole('button', { name: 'Instalar aplicativo no dispositivo' }),
      ).not.toBeInTheDocument()
    })

    it('keeps install button hidden when running in standalone display-mode', async () => {
      Object.defineProperty(window, 'matchMedia', {
        value: vi.fn().mockImplementation((query: string) => ({
          matches: query === '(display-mode: standalone)',
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
        configurable: true,
        writable: true,
      })

      Object.defineProperty(window.navigator, 'userAgent', {
        value:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        configurable: true,
      })

      await renderSidebar('pt-BR')

      expect(
        screen.queryByRole('button', { name: 'Instalar aplicativo no dispositivo' }),
      ).not.toBeInTheDocument()
    })

    it('shows install button on iOS Safari, opens PwaIosInstallModal, and closes via Escape or Got it', async () => {
      Object.defineProperty(window.navigator, 'userAgent', {
        value:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        configurable: true,
      })

      await renderSidebar('pt-BR')

      const installBtn = screen.getByRole('button', {
        name: 'Instalar aplicativo no dispositivo',
      })
      fireEvent.click(installBtn)

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument()
      })
      expect(screen.getByRole('dialog')).toHaveClass('lg:hidden')
      expect(screen.getByText('Instalar no iPhone / iPad')).toBeInTheDocument()
      expect(
        screen.getByText('Toque no botão Compartilhar na barra inferior do Safari.'),
      ).toBeInTheDocument()

      fireEvent.keyDown(window, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

      fireEvent.click(installBtn)
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument()
      })

      fireEvent.click(screen.getByRole('button', { name: 'Entendi' }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('never shows the iOS install modal trigger on desktop viewports (>= 1024px)', async () => {
      Object.defineProperty(window, 'matchMedia', {
        value: vi.fn().mockImplementation((query: string) => ({
          matches: query === '(min-width: 1024px)',
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
        configurable: true,
        writable: true,
      })

      Object.defineProperty(window.navigator, 'userAgent', {
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
        configurable: true,
      })
      Object.defineProperty(window.navigator, 'maxTouchPoints', {
        value: 5,
        configurable: true,
      })

      await renderSidebar('pt-BR')

      expect(
        screen.queryByRole('button', { name: 'Instalar aplicativo no dispositivo' }),
      ).not.toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('never opens the iOS install modal on Android browsers (with or without beforeinstallprompt)', async () => {
      Object.defineProperty(window.navigator, 'userAgent', {
        value:
          'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
        configurable: true,
      })

      await renderSidebar('pt-BR')

      expect(
        screen.queryByRole('button', { name: 'Instalar aplicativo no dispositivo' }),
      ).not.toBeInTheDocument()

      const promptSpy = vi.fn().mockResolvedValue(undefined)
      const promptEvent = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
        platforms: string[]
        userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
        prompt: () => Promise<void>
      }
      promptEvent.platforms = ['web']
      promptEvent.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' })
      promptEvent.prompt = promptSpy

      act(() => {
        window.dispatchEvent(promptEvent)
      })

      const installBtn = await screen.findByRole('button', {
        name: 'Instalar aplicativo no dispositivo',
      })
      fireEvent.click(installBtn)

      await waitFor(() => {
        expect(promptSpy).toHaveBeenCalledTimes(1)
      })
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('never classifies hybrid Android + iPhone user agents as iOS Safari', async () => {
      Object.defineProperty(window.navigator, 'userAgent', {
        value:
          'Mozilla/5.0 (Linux; Android 14; iPhone) AppleWebKit/605.1.15 Mobile Safari/604.1',
        configurable: true,
      })

      await renderSidebar('pt-BR')

      expect(
        screen.queryByRole('button', { name: 'Instalar aplicativo no dispositivo' }),
      ).not.toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  describe('PWA i18n Dictionary Parity', () => {
    it('ensures all pwa keys exist and are non-empty in both pt-BR and en-US', () => {
      const ptKeys = Object.keys(ptBR.pwa).toSorted()
      const enKeys = Object.keys(enUS.pwa).toSorted()

      expect(ptKeys).toEqual(enKeys)
      for (const key of ptKeys) {
        const typedKey = key as keyof typeof ptBR.pwa
        expect(ptBR.pwa[typedKey].trim().length).toBeGreaterThan(0)
        expect(enUS.pwa[typedKey].trim().length).toBeGreaterThan(0)
      }
    })
  })
})
