import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/ui/Icon'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useI18n } from '../i18n'
import { fetchArchiveList } from '../services/archiveApi'
import type { ArchiveSearchResponse } from '../services/types'
import { formatDate } from '../utils/format'

const DEBOUNCE_MS = 350

export function ArchivePage() {
  const { t, language } = useI18n()
  useDocumentTitle(t('archive.title'))

  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const category = searchParams.get('category') ?? ''
  const year = searchParams.get('year') ?? ''

  const [queryInput, setQueryInput] = useState(q)
  const lastPushedRef = useRef(q)

  useEffect(() => {
    if (q !== lastPushedRef.current) {
      lastPushedRef.current = q
      setQueryInput(q)
    }
  }, [q])

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const trimmed = queryInput.trim()
      if (trimmed === q) return
      lastPushedRef.current = trimmed
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          if (trimmed) next.set('q', trimmed)
          else next.delete('q')
          return next
        },
        { replace: true },
      )
    }, DEBOUNCE_MS)
    return () => window.clearTimeout(handle)
  }, [queryInput, q, setSearchParams])

  const [data, setData] = useState<ArchiveSearchResponse | null>(null)
  const [options, setOptions] = useState<{ categories: string[]; years: string[] }>({
    categories: [],
    years: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    fetchArchiveList({ q, category, year }, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return
        setData(response)
        setOptions({
          categories: response.filters?.categories ?? [],
          years: response.filters?.years ?? [],
        })
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return
        if (caught instanceof DOMException && caught.name === 'AbortError') return
        setError(caught instanceof Error ? caught : new Error('Unknown error'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [q, category, year, reloadKey])

  const updateFilter = (key: 'category' | 'year', value: string) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  const clearAll = () => {
    lastPushedRef.current = ''
    setQueryInput('')
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  const hasFilters = Boolean(q || category || year)
  const items = data?.items ?? []

  return (
    <div className="page archive-page">
      <header className="page-hero">
        <div className="container">
          <p className="eyebrow">{t('archive.eyebrow')}</p>
          <h1>{t('archive.title')}</h1>
          <p className="page-lead">{t('archive.lead')}</p>
        </div>
      </header>

      <section className="section section--tight">
        <div className="container">
          <div className="archive-filters card card-pad">
            <div className="archive-search">
              <Icon name="search" size={19} className="archive-search__icon" />
              <label className="sr-only" htmlFor="archive-search">
                {t('archive.searchLabel')}
              </label>
              <input
                id="archive-search"
                type="search"
                className="input archive-search__input"
                value={queryInput}
                onChange={(event) => setQueryInput(event.target.value)}
                placeholder={t('archive.searchPlaceholder')}
                autoComplete="off"
              />
              {queryInput ? (
                <button
                  type="button"
                  className="archive-search__clear"
                  onClick={() => setQueryInput('')}
                  aria-label={t('common.clear')}
                  title={t('common.clear')}
                >
                  <Icon name="x" size={16} />
                </button>
              ) : null}
            </div>

            <div className="archive-filter-selects">
              <div className="archive-filter-select">
                <label className="sr-only" htmlFor="archive-category">
                  {t('archive.categoryAll')}
                </label>
                <select
                  id="archive-category"
                  className="select"
                  value={category}
                  onChange={(event) => updateFilter('category', event.target.value)}
                >
                  <option value="">{t('archive.categoryAll')}</option>
                  {options.categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                  {category && !options.categories.includes(category) ? (
                    <option value={category}>{category}</option>
                  ) : null}
                </select>
              </div>
              <div className="archive-filter-select">
                <label className="sr-only" htmlFor="archive-year">
                  {t('archive.yearAll')}
                </label>
                <select
                  id="archive-year"
                  className="select"
                  value={year}
                  onChange={(event) => updateFilter('year', event.target.value)}
                >
                  <option value="">{t('archive.yearAll')}</option>
                  {options.years.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                  {year && !options.years.includes(year) ? <option value={year}>{year}</option> : null}
                </select>
              </div>
              {hasFilters ? (
                <button type="button" className="btn btn-ghost btn-sm archive-clear" onClick={clearAll}>
                  <Icon name="x" size={15} />
                  {t('common.clear')}
                </button>
              ) : null}
            </div>
          </div>

          <div className="archive-results-head">
            <p className="archive-count" aria-live="polite">
              {loading && !data
                ? t('common.loading')
                : t('archive.resultCount', { count: items.length })}
            </p>
            {loading && data ? (
              <span className="archive-refreshing">
                <span className="spinner spinner--sm" aria-hidden="true" />
                {t('common.loading')}
              </span>
            ) : null}
          </div>

          {error && !data ? (
            <div className="empty-state card card-pad" role="alert">
              <span className="empty-state__icon" aria-hidden="true">
                <Icon name="alert" size={26} />
              </span>
              <h2>{t('common.error')}</h2>
              <p>{t('common.networkError')}</p>
              <button type="button" className="btn btn-primary" onClick={() => setReloadKey((value) => value + 1)}>
                <Icon name="refresh" size={16} />
                {t('common.retry')}
              </button>
            </div>
          ) : null}

          {!error && loading && !data ? (
            <div className="archive-grid" aria-hidden="true">
              {[0, 1, 2].map((index) => (
                <div key={index} className="card archive-card archive-card--skeleton">
                  <span className="skeleton skeleton--sm" />
                  <span className="skeleton skeleton--lg" />
                  <span className="skeleton skeleton--md" />
                  <span className="skeleton skeleton--line" />
                  <span className="skeleton skeleton--line skeleton--short" />
                </div>
              ))}
            </div>
          ) : null}

          {data && items.length === 0 ? (
            <div className="empty-state card card-pad">
              <span className="empty-state__icon" aria-hidden="true">
                <Icon name="book" size={26} />
              </span>
              <h2>{t('archive.emptyTitle')}</h2>
              <p>{t('archive.emptyLead')}</p>
              {hasFilters ? (
                <button type="button" className="btn btn-secondary" onClick={clearAll}>
                  <Icon name="x" size={16} />
                  {t('common.clear')}
                </button>
              ) : null}
            </div>
          ) : null}

          {data && items.length > 0 ? (
            <ul className={`archive-grid${loading ? ' is-refreshing' : ''}`} aria-busy={loading}>
              {items.map((item) => (
                <li key={item.code}>
                  <Link to={`/arsip/${item.code}`} className="card archive-card">
                    <span className="archive-card__top">
                      <span className="archive-card__badges">
                        {item.category ? <span className="badge badge--warm">{item.category}</span> : null}
                        {item.academicYear ? <span className="badge badge--outline">{item.academicYear}</span> : null}
                      </span>
                      <span className={`badge ${item.status === 'ok' ? 'badge--success' : 'badge--neutral'}`}>
                        {item.status === 'ok' ? t('archive.statusOk') : t('archive.statusInsufficient')}
                      </span>
                    </span>
                    <span className="archive-card__title">{item.title}</span>
                    <span className="archive-card__question">{item.question}</span>
                    <span className="archive-card__meta">
                      <span>
                        <Icon name="calendar" size={14} />
                        {formatDate(item.closedAt, language)}
                      </span>
                      <span>
                        <Icon name="users" size={14} />
                        {t('archive.participants', { count: item.participantCount })}
                      </span>
                      <span>
                        <Icon name="map" size={14} />
                        {t('archive.bridges', { count: item.bridgeCount })}
                      </span>
                      <span>
                        <Icon name="flag" size={14} />
                        {t('archive.commitmentsProgress', {
                          done: item.doneCommitmentsCount,
                          total: item.commitmentsCount,
                        })}
                      </span>
                    </span>
                    <span className="archive-card__cta">
                      {t('archive.open')}
                      <Icon name="arrow-right" size={17} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
    </div>
  )
}
