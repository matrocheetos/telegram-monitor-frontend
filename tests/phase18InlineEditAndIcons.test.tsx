import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  createMemoryHistory,
  Outlet,
} from '@tanstack/react-router'
import { I18nProvider } from '../src/lib/i18n'
import { Route as DashboardRoute } from '../src/routes/_authenticated/dashboard'
import { apiClient, ApiError } from '../src/lib/api/client'
import type { DashboardResponse, UserInterestDTO } from '../src/lib/api/types'

describe('Fase 18 & 19: Inline Interest Editing, SVG Action Icons & Last Alert State', () => {
  let queryClient: QueryClient

  const baseDashboard: DashboardResponse = {
    activeChannelsCount: 3,
    ntfyBaseUrl: 'https://ntfy.example.com',
    userTopic: 'promo/user/mateus',
    userNormalizedTopic: 'promo-user-mateus',
    userPublicUrl: 'https://ntfy.example.com/promo-user-mateus',
    couponsTopic: 'promo/cupom',
    couponsPublicUrl: 'https://ntfy.example.com/promo-cupom',
    interests: [
      {
        id: 1,
        rawTerm: 'mario kart world',
        positiveTokens: ['mario', 'kart', 'world'],
        negativeTokens: [],
        maxPrice: 350,
        active: true,
        lastAlertAt: '2026-11-30T14:22:00Z',
        createdAt: '2026-11-01T10:00:00Z',
      },
      {
        id: 2,
        rawTerm: 'switch 2',
        positiveTokens: ['switch', '2'],
        negativeTokens: ['capa', 'pelicula'],
        maxPrice: 2900,
        active: true,
        lastAlertAt: null,
        createdAt: '2026-11-05T10:00:00Z',
      },
    ],
  }

  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
  })

  async function renderDashboard(
    dashboardData: DashboardResponse = baseDashboard,
    locale: 'pt-BR' | 'en-US' = 'pt-BR',
  ) {
    vi.spyOn(apiClient, 'getDashboard').mockResolvedValue(dashboardData)

    const rootRoute = createRootRoute({ component: () => <Outlet /> })
    const dashRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/dashboard',
      component: DashboardRoute.options.component,
    })

    const router = createRouter({
      routeTree: rootRoute.addChildren([dashRoute]),
      history: createMemoryHistory({ initialEntries: ['/dashboard'] }),
      context: { queryClient },
    })
    await router.load()

    return render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider initialLocale={locale}>
          <RouterProvider router={router} />
        </I18nProvider>
      </QueryClientProvider>,
    )
  }

  it('renders accessible SVG-only Edit and Remove buttons on Desktop and Mobile in PT and EN', async () => {
    const { unmount } = await renderDashboard(baseDashboard, 'pt-BR')
    await screen.findAllByText('switch 2')

    const editBtnsPt = screen.getAllByRole('button', { name: 'Editar' })
    const removeBtnsPt = screen.getAllByRole('button', { name: 'Remover' })
    expect(editBtnsPt).toHaveLength(4)
    expect(removeBtnsPt).toHaveLength(4)

    for (const btn of [...editBtnsPt, ...removeBtnsPt]) {
      expect(btn.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
      expect(btn.textContent).toBe('')
    }

    unmount()

    await renderDashboard(baseDashboard, 'en-US')
    await screen.findAllByText('switch 2')

    const editBtnsEn = screen.getAllByRole('button', { name: 'Edit' })
    const removeBtnsEn = screen.getAllByRole('button', { name: 'Remove' })
    expect(editBtnsEn).toHaveLength(4)
    expect(removeBtnsEn).toHaveLength(4)
    for (const btn of [...editBtnsEn, ...removeBtnsEn]) {
      expect(btn.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
      expect(btn.textContent).toBe('')
    }
  })

  it('pre-fills inline edit inputs, saves changes via PUT /api/v1/interests/{id}, and exits edit mode', async () => {
    const updatedItem: UserInterestDTO = {
      id: 2,
      rawTerm: 'nintendo switch 2 oled',
      positiveTokens: ['nintendo', 'switch', '2', 'oled'],
      negativeTokens: ['case'],
      maxPrice: 3150.5,
      active: true,
      lastAlertAt: null,
      createdAt: '2026-11-05T10:00:00Z',
    }
    const updateSpy = vi.spyOn(apiClient, 'updateInterest').mockResolvedValueOnce(updatedItem)

    await renderDashboard(baseDashboard, 'pt-BR')
    await screen.findAllByText('switch 2')

    const desktopEditButtons = screen.getAllByRole('button', { name: 'Editar' })
    // Last button corresponds to desktop row for item id=2
    fireEvent.click(desktopEditButtons[desktopEditButtons.length - 1])

    const desktopForm = screen.getByTestId('inline-edit-row-2')
    const termInput = within(desktopForm).getByLabelText('Produto ou Termo') as HTMLInputElement
    const exclusionsInput = within(desktopForm).getByLabelText(
      'Termos Excluídos (Opcional)',
    ) as HTMLInputElement
    const priceInput = within(desktopForm).getByLabelText(
      'Preço Máximo (Opcional)',
    ) as HTMLInputElement

    expect(termInput.value).toBe('switch 2')
    expect(exclusionsInput.value).toBe('capa, pelicula')
    expect(priceInput.value).toBe('2900,00')
    expect(within(desktopForm).getByText('Sem Alertas')).toBeInTheDocument()

    // Mobile card edit mode also renders with clickable labels and text-base
    const mobileForm = screen.getByTestId('inline-edit-card-2')
    const mobileTermInput = within(mobileForm).getByLabelText(/Produto ou Termo/)
    expect(mobileTermInput).toHaveClass('text-base')

    fireEvent.change(termInput, { target: { value: 'nintendo switch 2 oled' } })
    fireEvent.change(exclusionsInput, { target: { value: 'case' } })
    fireEvent.change(priceInput, { target: { value: '3150,50' } })

    const saveBtn = within(desktopForm).getByRole('button', { name: 'Salvar' })
    fireEvent.click(saveBtn)

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(2, {
        term: 'nintendo switch 2 oled',
        excludedTerms: 'case',
        maxPrice: 3150.5,
      })
      expect(screen.queryByTestId('inline-edit-row-2')).not.toBeInTheDocument()
    })
  })

  it('clears exclusions and maxPrice (null) when saved empty', async () => {
    const updatedItem: UserInterestDTO = {
      id: 2,
      rawTerm: 'switch 2',
      positiveTokens: ['switch', '2'],
      negativeTokens: [],
      maxPrice: null,
      active: true,
      lastAlertAt: null,
      createdAt: '2026-11-05T10:00:00Z',
    }
    const updateSpy = vi.spyOn(apiClient, 'updateInterest').mockResolvedValueOnce(updatedItem)

    await renderDashboard(baseDashboard, 'pt-BR')
    await screen.findAllByText('switch 2')

    const editButtons = screen.getAllByRole('button', { name: 'Editar' })
    fireEvent.click(editButtons[1])

    const mobileForm = screen.getByTestId('inline-edit-card-2')
    fireEvent.change(within(mobileForm).getByLabelText('Termos Excluídos (Opcional)'), {
      target: { value: '' },
    })
    fireEvent.change(within(mobileForm).getByLabelText('Preço Máximo (Opcional)'), {
      target: { value: '' },
    })
    fireEvent.click(within(mobileForm).getByRole('button', { name: 'Salvar' }))

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(2, {
        term: 'switch 2',
        excludedTerms: '',
        maxPrice: null,
      })
    })
  })

  it('cancels inline edit via Cancel button and Escape key without calling API', async () => {
    const updateSpy = vi.spyOn(apiClient, 'updateInterest')

    await renderDashboard(baseDashboard, 'pt-BR')
    await screen.findAllByText('switch 2')

    const editButtons = screen.getAllByRole('button', { name: 'Editar' })
    fireEvent.click(editButtons[1])

    const desktopForm = screen.getByTestId('inline-edit-row-2')
    fireEvent.click(within(desktopForm).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByTestId('inline-edit-row-2')).not.toBeInTheDocument()

    // Reopen and cancel via Escape key
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[1])
    expect(screen.getByTestId('inline-edit-row-2')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })

    await waitFor(() => {
      expect(screen.queryByTestId('inline-edit-row-2')).not.toBeInTheDocument()
    })
    expect(updateSpy).not.toHaveBeenCalled()
  })

  it('validates empty term and invalid max price inline and surfaces API errors without closing', async () => {
    const updateSpy = vi
      .spyOn(apiClient, 'updateInterest')
      .mockRejectedValueOnce(new ApiError(400, 'empty_interest_term', 'Invalid term'))

    await renderDashboard(baseDashboard, 'pt-BR')
    await screen.findAllByText('switch 2')

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[1])
    const desktopForm = screen.getByTestId('inline-edit-row-2')
    const termInput = within(desktopForm).getByLabelText('Produto ou Termo')
    const priceInput = within(desktopForm).getByLabelText('Preço Máximo (Opcional)')

    // Empty term validation
    fireEvent.change(termInput, { target: { value: '   ' } })
    fireEvent.click(within(desktopForm).getByRole('button', { name: 'Salvar' }))
    expect(within(desktopForm).getByRole('alert')).toHaveTextContent('Dados informados inválidos.')
    expect(updateSpy).not.toHaveBeenCalled()

    // Invalid price validation
    fireEvent.change(termInput, { target: { value: 'switch 2' } })
    fireEvent.change(priceInput, { target: { value: '-10' } })
    fireEvent.click(within(desktopForm).getByRole('button', { name: 'Salvar' }))
    expect(within(desktopForm).getByRole('alert')).toHaveTextContent('Dados informados inválidos.')
    expect(updateSpy).not.toHaveBeenCalled()

    // API error keeps form open and shows server error
    fireEvent.change(priceInput, { target: { value: '2500' } })
    fireEvent.click(within(desktopForm).getByRole('button', { name: 'Salvar' }))

    expect(await within(desktopForm).findByRole('alert')).toHaveTextContent('Invalid term')
    expect(screen.getByTestId('inline-edit-row-2')).toBeInTheDocument()
  })
})
