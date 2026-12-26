import { useState, useRef, useEffect } from 'react'
import type { SubmitEvent } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  dashboardQueries,
  useAddInterestMutation,
  useUpdateInterestMutation,
  useDeleteInterestMutation,
} from '../../lib/api/queries'
import { PageHeader } from '../../components/layout/PageHeader'
import { EditIcon, TrashIcon } from '../../components/ui/ActionIcons'
import { CopyButton } from '../../components/ui/CopyButton'
import { EmptyState } from '../../components/ui/EmptyState'
import { NtfyInfoModal } from '../../components/ui/NtfyInfoModal'
import {
  InterestInlineEditCard,
  InterestInlineEditRow,
} from '../../components/dashboard/InterestInlineEdit'
import { useI18n } from '../../lib/i18n'
import { ApiError } from '../../lib/api/client'
import type { UserInterestDTO } from '../../lib/api/types'

export const Route = createFileRoute('/_authenticated/dashboard')({
  component: DashboardPage,
})

function parsePriceInput(raw: string): number | null | 'invalid' {
  const trimmed = raw.trim()
  if (!trimmed) return null

  let normalized: string
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(trimmed)) {
    normalized = trimmed.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(trimmed)) {
    normalized = trimmed.replace(/,/g, '')
  } else if (trimmed.includes(',') && trimmed.includes('.')) {
    const lastComma = trimmed.lastIndexOf(',')
    const lastDot = trimmed.lastIndexOf('.')
    normalized =
      lastComma > lastDot
        ? trimmed.replace(/\./g, '').replace(',', '.')
        : trimmed.replace(/,/g, '')
  } else {
    normalized = trimmed.replace(',', '.')
  }

  const val = Number(normalized)
  if (!Number.isFinite(val) || val <= 0) {
    return 'invalid'
  }
  return Math.round(val * 100) / 100
}

function formatPriceForInput(maxPrice: number | null, locale: string): string {
  if (maxPrice === null) return ''
  const fixed = maxPrice.toFixed(2)
  return locale === 'pt-BR' ? fixed.replace('.', ',') : fixed
}

function DashboardPage() {
  const { t, locale } = useI18n()
  const { data, isLoading, error } = useQuery(dashboardQueries.data())

  const addInterestMutation = useAddInterestMutation()
  const updateInterestMutation = useUpdateInterestMutation()
  const deleteInterestMutation = useDeleteInterestMutation()

  const [term, setTerm] = useState('')
  const [excludedTerms, setExcludedTerms] = useState('')
  const [maxPriceInput, setMaxPriceInput] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [infoModalVariant, setInfoModalVariant] = useState<'product' | 'coupon' | null>(null)

  const [editingInterestId, setEditingInterestId] = useState<number | null>(null)
  const [editTerm, setEditTerm] = useState('')
  const [editExcludedTerms, setEditExcludedTerms] = useState('')
  const [editMaxPriceInput, setEditMaxPriceInput] = useState('')
  const [editError, setEditError] = useState<string | null>(null)

  const termInputRef = useRef<HTMLInputElement>(null)
  const maxPriceInputRef = useRef<HTMLInputElement>(null)
  const desktopEditTermRef = useRef<HTMLInputElement>(null)
  const desktopEditPriceRef = useRef<HTMLInputElement>(null)
  const mobileEditTermRef = useRef<HTMLInputElement>(null)
  const mobileEditPriceRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editingInterestId === null) return

    const focusTarget =
      desktopEditTermRef.current && desktopEditTermRef.current.offsetParent !== null
        ? desktopEditTermRef.current
        : mobileEditTermRef.current && mobileEditTermRef.current.offsetParent !== null
          ? mobileEditTermRef.current
          : desktopEditTermRef.current ?? mobileEditTermRef.current
    focusTarget?.focus()

    const handleGlobalEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingInterestId(null)
        setEditError(null)
      }
    }
    window.addEventListener('keydown', handleGlobalEscape)
    return () => window.removeEventListener('keydown', handleGlobalEscape)
  }, [editingInterestId])

  const username = data?.userTopic ? (data.userTopic.split('/').pop() ?? 'user') : 'user'
  const userNormalizedTopic =
    data?.userNormalizedTopic ??
    (data?.userTopic ? data.userTopic.replace(/\//g, '-') : `promo-user-${username}`)
  const couponsNormalizedTopic =
    data?.couponsTopic ? data.couponsTopic.replace(/\//g, '-') : 'promo-cupom'

  const userPublicUrl = data?.userPublicUrl ?? ''
  const couponsPublicUrl = data?.couponsPublicUrl ?? ''
  const fallbackBaseUrl = userPublicUrl
    ? userPublicUrl.substring(0, userPublicUrl.lastIndexOf('/'))
    : couponsPublicUrl
      ? couponsPublicUrl.substring(0, couponsPublicUrl.lastIndexOf('/'))
      : ''
  const ntfyServerUrl = data?.ntfyBaseUrl ?? fallbackBaseUrl

  const handleAddInterest = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFormError(null)

    const trimmedTerm = term.trim()
    if (!trimmedTerm) {
      termInputRef.current?.focus()
      return
    }

    const parsedMaxPrice = parsePriceInput(maxPriceInput)
    if (parsedMaxPrice === 'invalid') {
      setFormError(t.apiErrors.unprocessable)
      maxPriceInputRef.current?.focus()
      return
    }

    const trimmedExclusions = excludedTerms.trim()

    addInterestMutation.mutate(
      {
        term: trimmedTerm,
        ...(trimmedExclusions ? { excludedTerms: trimmedExclusions } : {}),
        maxPrice: parsedMaxPrice,
      },
      {
        onSuccess: () => {
          setTerm('')
          setExcludedTerms('')
          setMaxPriceInput('')
        },
      },
    )
  }

  const handleStartEdit = (item: UserInterestDTO) => {
    setEditingInterestId(item.id)
    setEditTerm(item.rawTerm)
    setEditExcludedTerms(item.negativeTokens.join(', '))
    setEditMaxPriceInput(formatPriceForInput(item.maxPrice, locale))
    setEditError(null)
  }

  const handleCancelEdit = () => {
    setEditingInterestId(null)
    setEditError(null)
  }

  const handleSaveEdit = (e: SubmitEvent<HTMLFormElement>, id: number) => {
    e.preventDefault()
    setEditError(null)

    const trimmedTerm = editTerm.trim()
    if (!trimmedTerm) {
      setEditError(t.apiErrors.unprocessable)
      const target =
        desktopEditTermRef.current && desktopEditTermRef.current.offsetParent !== null
          ? desktopEditTermRef.current
          : mobileEditTermRef.current ?? desktopEditTermRef.current
      target?.focus()
      return
    }

    const parsedMaxPrice = parsePriceInput(editMaxPriceInput)
    if (parsedMaxPrice === 'invalid') {
      setEditError(t.apiErrors.unprocessable)
      const target =
        desktopEditPriceRef.current && desktopEditPriceRef.current.offsetParent !== null
          ? desktopEditPriceRef.current
          : mobileEditPriceRef.current ?? desktopEditPriceRef.current
      target?.focus()
      return
    }

    updateInterestMutation.mutate(
      {
        id,
        data: {
          term: trimmedTerm,
          excludedTerms: editExcludedTerms.trim(),
          maxPrice: parsedMaxPrice,
        },
      },
      {
        onSuccess: () => {
          setEditingInterestId(null)
          setEditError(null)
        },
        onError: (err) => {
          setEditError(err instanceof ApiError ? err.message : t.apiErrors.genericError)
        },
      },
    )
  }

  const handleDelete = (id: number) => {
    if (editingInterestId === id) {
      setEditingInterestId(null)
      setEditError(null)
    }
    deleteInterestMutation.mutate(id)
  }

  const formatPrice = (maxPrice: number | null) => {
    if (maxPrice === null) {
      return t.dashboard.noLimit
    }
    const formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'BRL',
    }).format(maxPrice)
    return t.dashboard.upTo(formatted)
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-'
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString(locale, {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      <PageHeader title={t.dashboard.title} />

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm font-semibold text-red-600">
          {error instanceof ApiError ? error.message : t.apiErrors.genericError}
        </div>
      )}

      {/* Ntfy Channel Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
        {/* User Notifications Channel Card */}
        <div className="bg-white border-2 border-blue-200 rounded-xl p-5 shadow-xs flex flex-col justify-between gap-3.5">
          <div className="flex items-start justify-between gap-3 min-w-0">
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-bold text-blue-700 tracking-wider uppercase select-none">
                {t.dashboard.notificationChannel}
              </span>
              <span
                className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight truncate mt-1"
                translate="no"
              >
                {data?.userTopic ?? 'promo/user/…'}
              </span>
              <span
                className="text-[12px] text-slate-600 font-normal truncate mt-0.5"
                title={ntfyServerUrl}
              >
                {t.dashboard.serverLabel}{' '}
                <span translate="no">{ntfyServerUrl || 'https://…'}</span>
              </span>
            </div>

            {/* Info Button for Mobile (top-right) */}
            <button
              type="button"
              onClick={() => setInfoModalVariant('product')}
              className="lg:hidden w-10 h-10 rounded-lg bg-blue-50 hover:bg-blue-100 active:bg-blue-200 border border-blue-300 text-blue-700 flex items-center justify-center transition-colors cursor-pointer flex-shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
              aria-label={t.aria.ntfyInfoButton}
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <circle cx="12" cy="7.5" r="1.2" fill="currentColor" />
                <path d="M12 11v6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="flex flex-wrap lg:flex-nowrap lg:items-center gap-2 lg:gap-2.5 flex-shrink-0">
            {/* Info Button for Desktop */}
            <button
              type="button"
              onClick={() => setInfoModalVariant('product')}
              className="hidden lg:flex w-9 h-9 rounded-lg bg-blue-50 hover:bg-blue-100 active:bg-blue-200 border border-blue-300 text-blue-700 items-center justify-center transition-colors cursor-pointer flex-shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
              aria-label={t.aria.ntfyInfoButton}
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <circle cx="12" cy="7.5" r="1.2" fill="currentColor" />
                <path d="M12 11v6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </button>

            <CopyButton
              text={userNormalizedTopic}
              label={t.common.copyTopic}
              copiedLabel={t.common.topicCopied}
              variant="blue-outline"
              compact
              className="h-11 sm:h-10 flex-1 min-w-fit lg:flex-initial touch-manipulation whitespace-nowrap"
            />
            <CopyButton
              text={ntfyServerUrl}
              label={t.common.copyServerUrl}
              copiedLabel={t.common.serverUrlCopied}
              variant="blue"
              compact
              className="h-11 sm:h-10 flex-1 min-w-fit lg:flex-initial touch-manipulation whitespace-nowrap"
            />
          </div>
        </div>

        {/* Global Coupons Channel Card */}
        <div className="bg-white border-2 border-emerald-300 rounded-xl p-5 shadow-xs flex flex-col justify-between gap-3.5">
          <div className="flex items-start justify-between gap-3 min-w-0">
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-bold text-emerald-700 tracking-wider uppercase select-none">
                {t.dashboard.couponsChannel}
              </span>
              <span
                className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight truncate mt-1"
                translate="no"
              >
                {data?.couponsTopic ?? 'promo/cupom'}
              </span>
              <span
                className="text-[12px] text-slate-600 font-normal truncate mt-0.5"
                title={ntfyServerUrl}
              >
                {t.dashboard.serverLabel}{' '}
                <span translate="no">{ntfyServerUrl || 'https://…'}</span>
              </span>
            </div>

            {/* Info Button for Mobile (top-right) */}
            <button
              type="button"
              onClick={() => setInfoModalVariant('coupon')}
              className="lg:hidden w-10 h-10 rounded-lg bg-green-50 hover:bg-emerald-100 active:bg-emerald-200 border border-green-300 text-green-700 flex items-center justify-center transition-colors cursor-pointer flex-shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1"
              aria-label={t.aria.ntfyInfoButton}
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <circle cx="12" cy="7.5" r="1.2" fill="currentColor" />
                <path d="M12 11v6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="flex flex-wrap lg:flex-nowrap lg:items-center gap-2 lg:gap-2.5 flex-shrink-0">
            {/* Info Button for Desktop */}
            <button
              type="button"
              onClick={() => setInfoModalVariant('coupon')}
              className="hidden lg:flex w-9 h-9 rounded-lg bg-green-50 hover:bg-emerald-100 active:bg-emerald-200 border border-green-300 text-green-700 items-center justify-center transition-colors cursor-pointer flex-shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1"
              aria-label={t.aria.ntfyInfoButton}
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <circle cx="12" cy="7.5" r="1.2" fill="currentColor" />
                <path d="M12 11v6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </button>

            <CopyButton
              text={couponsNormalizedTopic}
              label={t.common.copyTopic}
              copiedLabel={t.common.topicCopied}
              variant="green-outline"
              compact
              className="h-11 sm:h-10 flex-1 min-w-fit lg:flex-initial touch-manipulation whitespace-nowrap"
            />
            <CopyButton
              text={ntfyServerUrl}
              label={t.common.copyServerUrl}
              copiedLabel={t.common.serverUrlCopied}
              variant="green"
              compact
              className="h-11 sm:h-10 flex-1 min-w-fit lg:flex-initial touch-manipulation whitespace-nowrap"
            />
          </div>
        </div>
      </div>

      {/* Add Interest Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs">
        <h2 className="text-[15px] sm:text-base font-bold text-slate-900 mb-3.5 sm:mb-4 select-none">
          {t.dashboard.addInterestTitle}
        </h2>

        {formError && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 font-semibold"
          >
            {formError}
          </div>
        )}

        {addInterestMutation.error && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 font-semibold"
          >
            {addInterestMutation.error instanceof ApiError
              ? addInterestMutation.error.message
              : t.apiErrors.genericError}
          </div>
        )}

        <form
          onSubmit={handleAddInterest}
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_180px_auto] gap-3.5 items-end"
        >
          <div className="flex flex-col gap-1.5 min-w-0">
            <label htmlFor="interest-term" className="text-xs font-semibold text-slate-700">
              {t.dashboard.termFieldLabel}{' '}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </label>
            <input
              ref={termInputRef}
              id="interest-term"
              name="term"
              type="text"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={t.dashboard.termPlaceholder}
              required
              autoComplete="off"
              spellCheck={false}
              className="w-full h-11 px-3 bg-slate-50 border border-slate-300 rounded-lg text-base sm:text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 transition-colors"
            />
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <label htmlFor="interest-exclusions" className="text-xs font-semibold text-slate-700">
              {t.dashboard.exclusionsFieldLabel}
            </label>
            <input
              id="interest-exclusions"
              name="excludedTerms"
              type="text"
              value={excludedTerms}
              onChange={(e) => setExcludedTerms(e.target.value)}
              placeholder={t.dashboard.exclusionsPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className="w-full h-11 px-3 bg-slate-50 border border-slate-300 rounded-lg text-base sm:text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 transition-colors"
            />
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <label htmlFor="interest-max-price" className="text-xs font-semibold text-slate-700">
              {t.dashboard.maxPriceFieldLabel}
            </label>
            <div className="w-full h-11 px-3 bg-slate-50 border border-slate-300 rounded-lg flex items-center gap-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-colors">
              <span aria-hidden="true" className="text-sm font-semibold text-slate-500 select-none">
                {t.dashboard.currencyPrefix}
              </span>
              <input
                ref={maxPriceInputRef}
                id="interest-max-price"
                name="maxPrice"
                type="text"
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                placeholder={t.dashboard.maxPricePlaceholder}
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                className="w-full h-full bg-transparent text-base sm:text-sm text-slate-900 tabular-nums focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={addInterestMutation.isPending}
            className="w-full lg:w-auto h-11 px-5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer touch-manipulation disabled:opacity-50 whitespace-nowrap shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {addInterestMutation.isPending ? '…' : t.dashboard.addInterestButton}
          </button>
        </form>
      </div>

      {/* Monitored Terms Section */}
      {deleteInterestMutation.error && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm font-semibold text-red-600"
        >
          {deleteInterestMutation.error instanceof ApiError
            ? deleteInterestMutation.error.message
            : t.apiErrors.genericError}
        </div>
      )}

      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 font-medium">
          …
        </div>
      ) : !data || data.interests.length === 0 ? (
        <EmptyState type="interests" />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-3 sm:mb-4 select-none tabular-nums">
            {t.dashboard.monitoredTermsTitle(data.interests.length)}
          </h2>

          {/* Mobile Card List (< md) */}
          <div className="md:hidden flex flex-col gap-2.5">
            {data.interests.map((item) =>
              editingInterestId === item.id ? (
                <InterestInlineEditCard
                  key={item.id}
                  interest={item}
                  term={editTerm}
                  excludedTerms={editExcludedTerms}
                  maxPriceInput={editMaxPriceInput}
                  error={editError}
                  isPending={updateInterestMutation.isPending}
                  formattedLastAlert={item.lastAlertAt ? formatDate(item.lastAlertAt) : null}
                  termInputRef={mobileEditTermRef}
                  maxPriceInputRef={mobileEditPriceRef}
                  onTermChange={setEditTerm}
                  onExcludedTermsChange={setEditExcludedTerms}
                  onMaxPriceChange={setEditMaxPriceInput}
                  onSubmit={(e) => handleSaveEdit(e, item.id)}
                  onCancel={handleCancelEdit}
                />
              ) : (
                <div
                  key={item.id}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 flex flex-col gap-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[13px] font-bold text-slate-900 truncate">
                      {item.rawTerm}
                    </span>
                    <span className="text-xs font-bold tabular-nums flex-shrink-0 text-emerald-700">
                      {formatPrice(item.maxPrice)}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500">
                    {item.negativeTokens.length > 0 ? (
                      <span className="flex items-center gap-1 flex-wrap">
                        <span className="font-medium text-slate-600">
                          {t.dashboard.exclusionLabel}
                        </span>
                        {item.negativeTokens.map((neg) => (
                          <span
                            key={neg}
                            className="bg-red-50 border border-red-200 text-red-700 text-[10px] font-medium px-1.5 py-0.5 rounded"
                          >
                            -{neg}
                          </span>
                        ))}
                      </span>
                    ) : (
                      <span className="text-slate-500">{t.dashboard.freeTokensSynonyms}</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    {item.lastAlertAt ? (
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {formatDate(item.lastAlertAt)}
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500">{t.dashboard.noAlerts}</span>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        disabled={deleteInterestMutation.isPending}
                        aria-label={t.common.edit}
                        title={t.common.edit}
                        className="w-11 h-11 inline-flex items-center justify-center rounded-lg bg-blue-50 hover:bg-blue-100 active:bg-blue-200 border border-blue-200 text-blue-700 transition-colors cursor-pointer touch-manipulation disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
                      >
                        <EditIcon />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={deleteInterestMutation.isPending}
                        aria-label={t.common.remove}
                        title={t.common.remove}
                        className="w-11 h-11 inline-flex items-center justify-center rounded-lg bg-red-50 hover:bg-red-100 active:bg-red-200 border border-red-200 text-red-600 transition-colors cursor-pointer touch-manipulation disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-1"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                </div>
              ),
            )}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block">
            <div className="bg-slate-100 border border-slate-200 rounded-lg px-4 py-2.5 mb-2 grid grid-cols-[minmax(0,1.25fr)_minmax(0,1.15fr)_136px_112px_84px] items-center gap-4 text-[11px] font-bold text-slate-600 uppercase tracking-wider select-none">
              <span className="min-w-0">{t.dashboard.termHeader}</span>
              <span className="min-w-0 text-left">{t.dashboard.rulesHeader}</span>
              <span className="text-center">{t.dashboard.targetPriceHeader}</span>
              <span className="text-center">{t.dashboard.lastAlertHeader}</span>
              <span className="text-right">{t.dashboard.actionHeader}</span>
            </div>

            <div className="divide-y divide-slate-100">
              {data.interests.map((item) =>
                editingInterestId === item.id ? (
                  <InterestInlineEditRow
                    key={item.id}
                    interest={item}
                    term={editTerm}
                    excludedTerms={editExcludedTerms}
                    maxPriceInput={editMaxPriceInput}
                    error={editError}
                    isPending={updateInterestMutation.isPending}
                    formattedLastAlert={item.lastAlertAt ? formatDate(item.lastAlertAt) : null}
                    termInputRef={desktopEditTermRef}
                    maxPriceInputRef={desktopEditPriceRef}
                    onTermChange={setEditTerm}
                    onExcludedTermsChange={setEditExcludedTerms}
                    onMaxPriceChange={setEditMaxPriceInput}
                    onSubmit={(e) => handleSaveEdit(e, item.id)}
                    onCancel={handleCancelEdit}
                  />
                ) : (
                  <div
                    key={item.id}
                    className="py-3.5 px-4 grid grid-cols-[minmax(0,1.25fr)_minmax(0,1.15fr)_136px_112px_84px] items-center gap-4 hover:bg-slate-50/70 transition-colors rounded-lg"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-semibold text-slate-900 truncate" title={item.rawTerm}>
                        {item.rawTerm}
                      </span>
                    </div>

                    <div className="min-w-0 text-left flex items-center gap-1.5 flex-wrap">
                      {item.negativeTokens.length > 0 ? (
                        item.negativeTokens.map((neg) => (
                          <span
                            key={neg}
                            className="bg-red-50 border border-red-200 text-red-700 text-[11px] font-medium px-2 py-0.5 rounded-md"
                          >
                            -{neg}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500 font-normal">
                          {t.dashboard.freeTokensSynonyms}
                        </span>
                      )}
                    </div>

                    <div className="text-center">
                      <span className="text-sm font-semibold tabular-nums text-emerald-700">
                        {formatPrice(item.maxPrice)}
                      </span>
                    </div>

                    <div className="text-center text-xs">
                      {item.lastAlertAt ? (
                        <span className="text-slate-500 tabular-nums">
                          {formatDate(item.lastAlertAt)}
                        </span>
                      ) : (
                        <span className="text-slate-500">{t.dashboard.noAlerts}</span>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        disabled={deleteInterestMutation.isPending}
                        aria-label={t.common.edit}
                        title={t.common.edit}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-blue-50 hover:bg-blue-100 active:bg-blue-200 border border-blue-200 text-blue-700 transition-colors cursor-pointer touch-manipulation disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
                      >
                        <EditIcon />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={deleteInterestMutation.isPending}
                        aria-label={t.common.remove}
                        title={t.common.remove}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-red-50 hover:bg-red-100 active:bg-red-200 border border-red-200 text-red-600 transition-colors cursor-pointer touch-manipulation disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-1"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      )}

      {infoModalVariant && (
        <NtfyInfoModal
          isOpen={true}
          onClose={() => setInfoModalVariant(null)}
          variant={infoModalVariant}
          username={username}
          topic={infoModalVariant === 'product' ? userNormalizedTopic : couponsNormalizedTopic}
          publicUrl={infoModalVariant === 'product' ? userPublicUrl : couponsPublicUrl}
          ntfyBaseUrl={ntfyServerUrl || undefined}
          otherTopic={infoModalVariant === 'product' ? couponsNormalizedTopic : userNormalizedTopic}
        />
      )}
    </div>
  )
}
