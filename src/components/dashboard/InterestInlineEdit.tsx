import type { FormEvent, KeyboardEvent, RefObject } from 'react'
import type { UserInterestDTO } from '../../lib/api/types'
import { useI18n } from '../../lib/i18n'
import { CheckIcon, CloseIcon } from '../ui/ActionIcons'

export interface InterestInlineEditProps {
  interest: UserInterestDTO
  term: string
  excludedTerms: string
  maxPriceInput: string
  error: string | null
  isPending: boolean
  formattedLastAlert: string | null
  termInputRef?: RefObject<HTMLInputElement | null>
  maxPriceInputRef?: RefObject<HTMLInputElement | null>
  onTermChange: (value: string) => void
  onExcludedTermsChange: (value: string) => void
  onMaxPriceChange: (value: string) => void
  onSubmit: (e: FormEvent) => void
  onCancel: () => void
}

export function InterestInlineEditRow({
  interest,
  term,
  excludedTerms,
  maxPriceInput,
  error,
  isPending,
  formattedLastAlert,
  termInputRef,
  maxPriceInputRef,
  onTermChange,
  onExcludedTermsChange,
  onMaxPriceChange,
  onSubmit,
  onCancel,
}: InterestInlineEditProps) {
  const { t } = useI18n()

  const handleKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onCancel()
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      onKeyDown={handleKeyDown}
      noValidate
      data-testid={`inline-edit-row-${interest.id}`}
      className="bg-[#eff6ff] border-[1.5px] border-[#93c5fd] rounded-[10px] py-3 px-4 my-1 flex flex-col gap-2"
    >
      <div className="flex items-center gap-4">
        <div className="flex-1 min-w-0">
          <input
            ref={termInputRef}
            type="text"
            name="editTerm"
            value={term}
            onChange={(e) => onTermChange(e.target.value)}
            placeholder={t.dashboard.termPlaceholder}
            aria-label={t.dashboard.termFieldLabel}
            autoComplete="off"
            spellCheck={false}
            disabled={isPending}
            className="w-full h-10 px-2.5 bg-white border-[1.5px] border-blue-500 rounded-lg text-[13px] text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors disabled:opacity-50"
          />
        </div>

        <div className="w-64 lg:w-72 flex-shrink-0">
          <input
            type="text"
            name="editExcludedTerms"
            value={excludedTerms}
            onChange={(e) => onExcludedTermsChange(e.target.value)}
            placeholder={t.dashboard.exclusionsPlaceholder}
            aria-label={t.dashboard.exclusionsFieldLabel}
            autoComplete="off"
            spellCheck={false}
            disabled={isPending}
            className="w-full h-10 px-2.5 bg-white border border-slate-300 rounded-lg text-[13px] text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 transition-colors disabled:opacity-50"
          />
        </div>

        <div className="w-36 flex-shrink-0">
          <div className="w-full h-10 px-2.5 bg-white border border-slate-300 rounded-lg flex items-center gap-1.5 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-colors">
            <span aria-hidden="true" className="text-xs font-semibold text-slate-500 select-none">
              {t.dashboard.currencyPrefix}
            </span>
            <input
              ref={maxPriceInputRef}
              type="text"
              name="editMaxPrice"
              inputMode="decimal"
              value={maxPriceInput}
              onChange={(e) => onMaxPriceChange(e.target.value)}
              placeholder={t.dashboard.maxPricePlaceholder}
              aria-label={t.dashboard.maxPriceFieldLabel}
              autoComplete="off"
              spellCheck={false}
              disabled={isPending}
              className="w-full h-full bg-transparent text-[13px] text-slate-900 tabular-nums focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <div className="w-36 flex-shrink-0 text-center text-xs">
          {formattedLastAlert ? (
            <span className="text-slate-500 tabular-nums">{formattedLastAlert}</span>
          ) : (
            <span className="text-slate-400">{t.dashboard.noAlerts}</span>
          )}
        </div>

        <div className="w-24 flex-shrink-0 flex items-center justify-end gap-2">
          <button
            type="submit"
            disabled={isPending}
            aria-label={t.common.save}
            title={t.common.save}
            className="w-9 h-9 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white inline-flex items-center justify-center transition-colors cursor-pointer touch-manipulation disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
          >
            <CheckIcon />
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            aria-label={t.common.cancel}
            title={t.common.cancel}
            className="w-9 h-9 rounded-lg bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-300 text-slate-600 inline-flex items-center justify-center transition-colors cursor-pointer touch-manipulation disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-1"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" aria-live="polite" className="text-xs font-semibold text-red-600">
          {error}
        </div>
      )}
    </form>
  )
}

export function InterestInlineEditCard({
  interest,
  term,
  excludedTerms,
  maxPriceInput,
  error,
  isPending,
  termInputRef,
  maxPriceInputRef,
  onTermChange,
  onExcludedTermsChange,
  onMaxPriceChange,
  onSubmit,
  onCancel,
}: InterestInlineEditProps) {
  const { t } = useI18n()

  const handleKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onCancel()
    }
  }

  const termId = `edit-interest-term-mobile-${interest.id}`
  const exclusionsId = `edit-interest-exclusions-mobile-${interest.id}`
  const priceId = `edit-interest-price-mobile-${interest.id}`

  return (
    <form
      onSubmit={onSubmit}
      onKeyDown={handleKeyDown}
      noValidate
      data-testid={`inline-edit-card-${interest.id}`}
      className="bg-[#eff6ff] border-[1.5px] border-[#93c5fd] rounded-[10px] p-3 flex flex-col gap-2.5"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor={termId} className="text-[11px] font-bold text-slate-700">
          {t.dashboard.termFieldLabel}{' '}
          <span className="text-red-600" aria-hidden="true">
            *
          </span>
        </label>
        <input
          ref={termInputRef}
          id={termId}
          name="editTermMobile"
          type="text"
          value={term}
          onChange={(e) => onTermChange(e.target.value)}
          placeholder={t.dashboard.termPlaceholder}
          autoComplete="off"
          spellCheck={false}
          disabled={isPending}
          className="w-full h-11 px-3 bg-white border-[1.5px] border-blue-500 rounded-lg text-base sm:text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors disabled:opacity-50"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={exclusionsId} className="text-[11px] font-bold text-slate-700">
          {t.dashboard.exclusionsFieldLabel}
        </label>
        <input
          id={exclusionsId}
          name="editExcludedTermsMobile"
          type="text"
          value={excludedTerms}
          onChange={(e) => onExcludedTermsChange(e.target.value)}
          placeholder={t.dashboard.exclusionsPlaceholder}
          autoComplete="off"
          spellCheck={false}
          disabled={isPending}
          className="w-full h-11 px-3 bg-white border border-slate-300 rounded-lg text-base sm:text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 transition-colors disabled:opacity-50"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={priceId} className="text-[11px] font-bold text-slate-700">
          {t.dashboard.maxPriceFieldLabel}
        </label>
        <div className="w-full h-11 px-3 bg-white border border-slate-300 rounded-lg flex items-center gap-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-colors">
          <span aria-hidden="true" className="text-xs font-semibold text-slate-500 select-none">
            {t.dashboard.currencyPrefix}
          </span>
          <input
            ref={maxPriceInputRef}
            id={priceId}
            name="editMaxPriceMobile"
            type="text"
            inputMode="decimal"
            value={maxPriceInput}
            onChange={(e) => onMaxPriceChange(e.target.value)}
            placeholder={t.dashboard.maxPricePlaceholder}
            autoComplete="off"
            spellCheck={false}
            disabled={isPending}
            className="w-full h-full bg-transparent text-base sm:text-sm text-slate-900 tabular-nums focus:outline-none disabled:opacity-50"
          />
        </div>
      </div>

      {error && (
        <div role="alert" aria-live="polite" className="text-xs font-semibold text-red-600">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="h-10 px-3 rounded-lg bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold transition-colors cursor-pointer touch-manipulation disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-1"
        >
          {t.common.cancel}
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="h-10 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold transition-colors cursor-pointer touch-manipulation disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
        >
          {isPending ? '…' : t.common.save}
        </button>
      </div>
    </form>
  )
}
