import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { QrPanel } from '../components/domain/QrPanel'
import { Icon, type IconName } from '../components/ui/Icon'
import { Spinner } from '../components/ui/Spinner'
import { CopyButton } from '../components/ui/CopyButton'
import { ROOM_TEMPLATES, pickLocalized, type RoomTemplate } from '../data/templates'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useI18n, type TranslationKey } from '../i18n'

import { ApiError } from '../services/http'
import { createRoom } from '../services/roomApi'
import type { CreatedRoomResponse, Language, RegisterRequest } from '../services/types'
import { saveModeratorToken } from '../services/voterSession'
import { absoluteUrl, currentAcademicYear } from '../utils/format'

type Step = 'template' | 'form' | 'success'

interface FormFields {
  title: string
  question: string
  description: string
  language: Language
  category: string
  academicYear: string
  moderationEnabled: boolean
  seeds: string[]
}

interface FormErrors {
  title?: boolean
  question?: boolean
  seeds?: TranslationKey
  seedIndexes?: Record<number, TranslationKey>
}

const MAX_SEEDS = 5
const MIN_SEEDS = 3
const TEMPLATE_ICONS: Record<RoomTemplate['icon'], IconName> = {
  book: 'book',
  flag: 'flag',
  mic: 'mic',
}

function blankFields(language: Language): FormFields {
  return {
    title: '',
    question: '',
    description: '',
    language,
    category: '',
    academicYear: currentAcademicYear(),
    moderationEnabled: true,
    seeds: ['', '', ''],
  }
}

function fieldsFromTemplate(template: RoomTemplate, language: Language): FormFields {
  return {
    title: pickLocalized(template.title, language),
    question: pickLocalized(template.question, language),
    description: pickLocalized(template.context, language),
    language,
    category: pickLocalized(template.category, language),
    academicYear: currentAcademicYear(),
    moderationEnabled: true,
    seeds: [...template.seeds[language]],
  }
}

function Stepper({ step }: { step: Step }) {
  const { t } = useI18n()
  const steps: { key: Step; label: TranslationKey }[] = [
    { key: 'template', label: 'create.step1' },
    { key: 'form', label: 'create.step2' },
    { key: 'success', label: 'create.step3' },
  ]
  const activeIndex = steps.findIndex((item) => item.key === step)

  return (
    <ol className="stepper" aria-label={t('create.eyebrow')}>
      {steps.map((item, index) => {
        const state = index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'todo'
        return (
          <li key={item.key} className={`stepper__item is-${state}`} aria-current={state === 'active' ? 'step' : undefined}>
            <span className="stepper__num" aria-hidden="true">
              {state === 'done' ? <Icon name="check" size={14} /> : index + 1}
            </span>
            <span className="stepper__label">{t(item.label)}</span>
          </li>
        )
      })}
    </ol>
  )
}

export function CreateRoomPage() {
  const { t, language } = useI18n()
  useDocumentTitle(t('nav.create'))

  const [step, setStep] = useState<Step>('template')
  const [templateId, setTemplateId] = useState<string | null>(null)
  const [fields, setFields] = useState<FormFields>(() => blankFields(language))
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState<CreatedRoomResponse | null>(null)

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'auto' })

  const chooseTemplate = (template: RoomTemplate | null) => {
    setTemplateId(template?.id ?? null)
    setFields(template ? fieldsFromTemplate(template, language) : { ...blankFields(language), seeds: ['', '', '', '', ''] })
    setErrors({})
    setSubmitError(null)
    setStep('form')
    scrollTop()
  }

  const backToTemplates = () => {
    setStep('template')
    setErrors({})
    setSubmitError(null)
    scrollTop()
  }

  const resetCreate = () => {
    setCreated(null)
    setTemplateId(null)
    setFields(blankFields(language))
    setErrors({})
    setSubmitError(null)
    setStep('template')
    scrollTop()
  }

  const updateField = <K extends keyof FormFields>(key: K, value: FormFields[K]) => {
    setFields((prev) => ({ ...prev, [key]: value }))
    setSubmitError(null)
    if (key === 'title') setErrors((prev) => ({ ...prev, title: undefined }))
    if (key === 'question') setErrors((prev) => ({ ...prev, question: undefined }))
    if (key === 'seeds') setErrors((prev) => ({ ...prev, seeds: undefined, seedIndexes: undefined }))
  }

  const changeLanguage = (next: Language) => {
    setFields((prev) => {
      const template = ROOM_TEMPLATES.find((item) => item.id === templateId)
      if (!template || prev.language === next) return { ...prev, language: next }
      const oldLang = prev.language
      const oldSeeds = template.seeds[oldLang]
      return {
        ...prev,
        language: next,
        title: prev.title === pickLocalized(template.title, oldLang) ? pickLocalized(template.title, next) : prev.title,
        question:
          prev.question === pickLocalized(template.question, oldLang)
            ? pickLocalized(template.question, next)
            : prev.question,
        description:
          prev.description === pickLocalized(template.context, oldLang)
            ? pickLocalized(template.context, next)
            : prev.description,
        category:
          prev.category === pickLocalized(template.category, oldLang)
            ? pickLocalized(template.category, next)
            : prev.category,
        seeds: prev.seeds.map((seed, index) =>
          seed === (oldSeeds[index] ?? '') ? (template.seeds[next][index] ?? seed) : seed,
        ),
      }
    })
  }

  const updateSeed = (index: number, value: string) => {
    setFields((prev) => ({ ...prev, seeds: prev.seeds.map((seed, i) => (i === index ? value : seed)) }))
    setSubmitError(null)
    setErrors((prev) => ({ ...prev, seeds: undefined, seedIndexes: undefined }))
  }

  const addSeed = () => {
    setFields((prev) => (prev.seeds.length >= MAX_SEEDS ? prev : { ...prev, seeds: [...prev.seeds, ''] }))
  }

  const removeSeed = (index: number) => {
    setFields((prev) =>
      prev.seeds.length <= MIN_SEEDS ? prev : { ...prev, seeds: prev.seeds.filter((_, i) => i !== index) },
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    const nextErrors: FormErrors = {}
    const trimmedSeeds = fields.seeds.map((seed) => seed.trim()).filter((seed) => seed.length > 0)
    const seedIndexes: Record<number, TranslationKey> = {}

    if (!fields.title.trim()) nextErrors.title = true
    if (!fields.question.trim()) nextErrors.question = true

    fields.seeds.forEach((seed, index) => {
      if (seed.trim().length > 200) {
        seedIndexes[index] = 'create.errSeedLength'
      }
    })

    if (trimmedSeeds.length < MIN_SEEDS) {
      nextErrors.seeds = 'create.errSeedsMin'
    } else if (new Set(trimmedSeeds).size !== trimmedSeeds.length) {
      nextErrors.seeds = 'create.errSeedsDuplicate'
    }

    if (Object.keys(seedIndexes).length > 0) {
      nextErrors.seedIndexes = seedIndexes
      nextErrors.seeds ??= 'create.errSeedLength'
    }

    setErrors(nextErrors)
    if (nextErrors.title || nextErrors.question || nextErrors.seeds) {
      setSubmitError(t('create.errFailed'))
      return
    }

    const payload: RegisterRequest = {
      title: fields.title.trim(),
      question: fields.question.trim(),
      description: fields.description.trim() || null,
      language: fields.language,
      category: fields.category.trim() || null,
      academic_year: fields.academicYear.trim() || null,
      moderation_enabled: fields.moderationEnabled,
      seeds: trimmedSeeds,
    }

    setSubmitting(true)
    setSubmitError(null)
    try {
      const response = await createRoom(payload)
      saveModeratorToken(response.room.code, response.moderatorToken)
      setCreated(response)
      setStep('success')
      scrollTop()
    } catch (caught) {
      if (caught instanceof ApiError) {
        const fieldErrors = caught.errors ?? {}
        const mapped: FormErrors = {}
        if (fieldErrors.title?.length) mapped.title = true
        if (fieldErrors.question?.length) mapped.question = true
        const indexes: Record<number, TranslationKey> = {}
        for (const key of Object.keys(fieldErrors)) {
          const match = /^seeds\.(\d+)$/.exec(key)
          if (match) indexes[Number(match[1])] = 'create.errSeedLength'
        }
        if (fieldErrors.seeds?.length) mapped.seeds = 'create.errSeedsMin'
        if (Object.keys(indexes).length > 0) {
          mapped.seedIndexes = indexes
          mapped.seeds ??= 'create.errSeedLength'
        }
        setErrors(mapped)
        setSubmitError(caught.message || t('create.errFailed'))
      } else {
        setSubmitError(t('common.networkError'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (step === 'success' && created) {
    const { room, moderatorToken } = created
    const joinLink = absoluteUrl(`/r/${room.code}`)
    const moderatorLink = absoluteUrl(`/r/${room.code}/moderator#token=${moderatorToken}`)
    const screenLink = `/r/${room.code}/layar`

    return (
      <div className="page create-page">
        <div className="container container--medium">
          <div className="success-panel">
            <header className="success-panel__head">
              <span className="badge badge--success">
                <Icon name="check" size={14} />
                {t('create.successBadge')}
              </span>
              <h1>{t('create.successTitle')}</h1>
              <p className="page-lead">{t('create.successLead')}</p>
              <Link to={`/r/${room.code}`} className="success-panel__room-title">
                <span className="eyebrow">{t('create.codeLabel')}</span>
                <strong>{room.title}</strong>
              </Link>
            </header>

            <div className="share-grid">
              <section className="card card-pad share-card" aria-labelledby="share-join-title">
                <h2 id="share-join-title" className="share-card__title">
                  <Icon name="qr" size={19} />
                  {t('create.joinLinkLabel')}
                </h2>
                <div className="share-card__body">
                  <QrPanel url={joinLink} code={room.code} />
                  <div className="share-card__links">
                    <div className="share-link-row">
                      <span className="share-link-row__label">{t('create.joinLinkLabel')}</span>
                      <code className="share-link">{joinLink}</code>
                    </div>
                    <div className="share-card__buttons">
                      <CopyButton
                        value={joinLink}
                        label={t('create.copyLink')}
                        className="btn btn-primary btn-sm"
                      />
                      <Link to={`/r/${room.code}`} className="btn btn-secondary btn-sm">
                        <Icon name="external" size={15} />
                        {t('create.openParticipant')}
                      </Link>
                    </div>
                  </div>
                </div>
                <div className="share-card__next">
                  <p className="share-card__next-title">{t('home.step1Text')}</p>
                  <Link to={screenLink} className="btn btn-accent btn-sm">
                    <Icon name="projector" size={16} />
                    {t('create.openScreen')}
                  </Link>
                </div>
              </section>

              <div className="share-side">
                <section className="card card-pad moderator-card" aria-labelledby="share-moderator-title">
                  <div className="moderator-card__head">
                    <span className="moderator-card__icon" aria-hidden="true">
                      <Icon name="shield" size={21} />
                    </span>
                    <h2 id="share-moderator-title">{t('create.moderatorTitle')}</h2>
                  </div>
                  <p className="moderator-card__warn">
                    <Icon name="alert" size={16} />
                    <span>{t('create.moderatorWarn')}</span>
                  </p>
                  <div className="share-link-row">
                    <span className="share-link-row__label">{t('create.moderatorTokenLabel')}</span>
                    <code className="share-link share-link--token">{moderatorToken}</code>
                  </div>
                  <div className="share-card__buttons">
                    <CopyButton
                      value={moderatorToken}
                      label={t('create.copyToken')}
                      className="btn btn-secondary btn-sm"
                    />
                    <CopyButton
                      value={moderatorLink}
                      label={t('create.copyModeratorLink')}
                      className="btn btn-secondary btn-sm"
                    />
                  </div>
                  <div className="moderator-card__foot">
                    <Link to={`/r/${room.code}/moderator#token=${moderatorToken}`} className="btn btn-primary btn-sm">
                      <Icon name="lock" size={15} />
                      {t('create.openModerator')}
                    </Link>
                    <p className="field-hint">{t('create.moderatorWarn')}</p>
                  </div>
                </section>

                <section className="card card-pad share-tips">
                  <h2 className="share-card__title">
                    <Icon name="sparkles" size={18} />
                    {t('create.tipTitle')}
                  </h2>
                  <ul className="tip-list">
                    <li>{t('create.tip1')}</li>
                    <li>{t('create.tip2')}</li>
                    <li>{t('create.tip3')}</li>
                  </ul>
                </section>
              </div>
            </div>

            <div className="success-actions">
              <button type="button" className="btn btn-secondary" onClick={resetCreate}>
                <Icon name="plus" size={16} />
                {t('create.another')}
              </button>
              <Link to="/arsip" className="btn btn-ghost">
                {t('nav.archive')}
                <Icon name="arrow-right" size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (step === 'template') {
    return (
      <div className="page create-page">
        <header className="page-hero page-hero--compact">
          <div className="container">
            <p className="eyebrow">{t('templates.eyebrow')}</p>
            <h1>{t('templates.title')}</h1>
            <p className="page-lead">{t('templates.lead')}</p>
            <Stepper step={step} />
          </div>
        </header>

        <section className="section section--tight">
          <div className="container">
            <div className="template-grid">
              {ROOM_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  className={`template-card template-card--${template.tone}`}
                  onClick={() => chooseTemplate(template)}
                >
                  <span className="template-card__top">
                    <span className="template-card__icon" aria-hidden="true">
                      <Icon name={TEMPLATE_ICONS[template.icon]} size={22} />
                    </span>
                    <span className="template-card__tag">{pickLocalized(template.category, language)}</span>
                  </span>
                  <span className="template-card__title">{pickLocalized(template.title, language)}</span>
                  <span className="template-card__desc">{pickLocalized(template.description, language)}</span>
                  <span className="template-card__seeds">
                    <Icon name="list" size={15} />
                    {t('templates.seedCount', { count: template.seeds[language].length })}
                  </span>
                  <span className="template-card__foot">
                    <span>{t('templates.use')}</span>
                    <Icon name="arrow-right" size={17} />
                  </span>
                </button>
              ))}

              <button
                type="button"
                className="template-card template-card--blank"
                onClick={() => chooseTemplate(null)}
              >
                <span className="template-card__top">
                  <span className="template-card__icon" aria-hidden="true">
                    <Icon name="plus" size={22} />
                  </span>
                  <span className="template-card__tag">{t('templates.flexible')}</span>
                </span>
                <span className="template-card__title">{t('templates.blankTitle')}</span>
                <span className="template-card__desc">{t('templates.blankDesc')}</span>
                <span className="template-card__seeds">
                  <Icon name="edit" size={15} />
                  {t('templates.flexible')}
                </span>
                <span className="template-card__foot">
                  <span>{t('templates.use')}</span>
                  <Icon name="arrow-right" size={17} />
                </span>
              </button>
            </div>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="page create-page">
      <header className="page-hero page-hero--compact">
        <div className="container">
          <p className="eyebrow">{t('create.eyebrow')}</p>
          <h1>{t('create.title')}</h1>
          <p className="page-lead">{t('create.lead')}</p>
          <Stepper step={step} />
        </div>
      </header>

      <section className="section section--tight">
        <div className="container">
          <div className="create-layout">
            <form className="create-form" onSubmit={handleSubmit} noValidate>
              {submitError ? (
                <p className="alert alert--danger" role="alert">
                  <Icon name="alert" size={18} />
                  {submitError}
                </p>
              ) : null}

              <section className="card card-pad form-card">
                <div className="form-card__head">
                  <h2>{t('create.detailsTitle')}</h2>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={backToTemplates}>
                    <Icon name="arrow-left" size={15} />
                    {t('create.backToTemplates')}
                  </button>
                </div>

                <div className="form-grid">
                  <div className="field form-grid__full">
                    <label htmlFor="create-title">{t('create.titleLabel')}</label>
                    <input
                      id="create-title"
                      className={`input${errors.title ? ' has-error' : ''}`}
                      value={fields.title}
                      onChange={(event) => updateField('title', event.target.value)}
                      placeholder={t('create.titlePlaceholder')}
                      maxLength={160}
                      aria-invalid={Boolean(errors.title)}
                      aria-describedby={errors.title ? 'create-title-error' : undefined}
                      required
                    />
                    {errors.title ? (
                      <p id="create-title-error" className="field-error">
                        {t('create.errTitle')}
                      </p>
                    ) : null}
                  </div>

                  <div className="field form-grid__full">
                    <label htmlFor="create-question">{t('create.questionLabel')}</label>
                    <textarea
                      id="create-question"
                      className={`textarea${errors.question ? ' has-error' : ''}`}
                      rows={2}
                      value={fields.question}
                      onChange={(event) => updateField('question', event.target.value)}
                      placeholder={t('create.questionPlaceholder')}
                      maxLength={500}
                      aria-invalid={Boolean(errors.question)}
                      aria-describedby={errors.question ? 'create-question-error' : undefined}
                      required
                    />
                    {errors.question ? (
                      <p id="create-question-error" className="field-error">
                        {t('create.errQuestion')}
                      </p>
                    ) : null}
                  </div>

                  <div className="field form-grid__full">
                    <label htmlFor="create-description">
                      {t('create.descriptionLabel')} <span className="field-optional">({t('common.optional')})</span>
                    </label>
                    <textarea
                      id="create-description"
                      className="textarea"
                      rows={3}
                      value={fields.description}
                      onChange={(event) => updateField('description', event.target.value)}
                      placeholder={t('create.descriptionPlaceholder')}
                      maxLength={2000}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="create-language">{t('create.languageLabel')}</label>
                    <select
                      id="create-language"
                      className="select"
                      value={fields.language}
                      onChange={(event) => changeLanguage(event.target.value as Language)}
                    >
                      <option value="id">Bahasa Indonesia</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="create-year">
                      {t('create.yearLabel')} <span className="field-optional">({t('common.optional')})</span>
                    </label>
                    <input
                      id="create-year"
                      className="input"
                      value={fields.academicYear}
                      onChange={(event) => updateField('academicYear', event.target.value)}
                      placeholder={t('create.yearPlaceholder')}
                      maxLength={16}
                    />
                  </div>

                  <div className="field form-grid__full">
                    <label htmlFor="create-category">
                      {t('create.categoryLabel')} <span className="field-optional">({t('common.optional')})</span>
                    </label>
                    <input
                      id="create-category"
                      className="input"
                      value={fields.category}
                      onChange={(event) => updateField('category', event.target.value)}
                      placeholder={t('create.categoryPlaceholder')}
                      maxLength={80}
                      list="create-category-suggestions"
                    />
                    <datalist id="create-category-suggestions">
                      {ROOM_TEMPLATES.map((template) => (
                        <option key={template.id} value={pickLocalized(template.category, language)} />
                      ))}
                    </datalist>
                  </div>

                  <div className="form-grid__full">
                    <label className="toggle-field" htmlFor="create-moderation">
                      <input
                        id="create-moderation"
                        type="checkbox"
                        checked={fields.moderationEnabled}
                        onChange={(event) => updateField('moderationEnabled', event.target.checked)}
                      />
                      <span className="toggle-field__ui" aria-hidden="true">
                        <span />
                      </span>
                      <span className="toggle-field__copy">
                        <strong>{t('create.moderationLabel')}</strong>
                        <span>{t('create.moderationHint')}</span>
                      </span>
                    </label>
                  </div>
                </div>
              </section>

              <section className="card card-pad form-card">
                <div className="form-card__head form-card__head--stack">
                  <div>
                    <h2>{t('create.seedsTitle')}</h2>
                    <p className="field-hint">{t('create.seedsHint')}</p>
                  </div>
                </div>

                <ol className="seeds-editor">
                  {fields.seeds.map((seed, index) => {
                    const required = index < MIN_SEEDS
                    const seedError = errors.seedIndexes?.[index]
                    const tooLong = seed.length > 200
                    return (
                      <li key={index} className="seed-row">
                        <span className="seed-row__num" aria-hidden="true">
                          {index + 1}
                        </span>
                        <div className="seed-row__main">
                          <label className="sr-only" htmlFor={`create-seed-${index}`}>
                            {t('create.seedPlaceholder', { n: index + 1 })}
                          </label>
                          <textarea
                            id={`create-seed-${index}`}
                            className={`textarea seed-row__input${seedError || tooLong || (errors.seeds && required && !seed.trim()) ? ' has-error' : ''}`}
                            rows={2}
                            value={seed}
                            onChange={(event) => updateSeed(index, event.target.value)}
                            placeholder={t('create.seedPlaceholder', { n: index + 1 })}
                            aria-invalid={Boolean(seedError || tooLong)}
                            aria-describedby={seedError ? `create-seed-${index}-error` : undefined}
                          />
                          <div className="seed-row__meta">
                            <span className="seed-row__req">{required ? t('create.seedRequired') : t('common.optional')}</span>
                            <span className={`seed-row__counter${tooLong ? ' is-over' : seed.length > 180 ? ' is-near' : ''}`}>
                              {t('create.seedCounter', { count: seed.length })}
                            </span>
                          </div>
                          {seedError ? (
                            <p id={`create-seed-${index}-error`} className="field-error">
                              {t(seedError)}
                            </p>
                          ) : null}
                        </div>
                        {fields.seeds.length > MIN_SEEDS ? (
                          <button
                            type="button"
                            className="seed-row__remove"
                            onClick={() => removeSeed(index)}
                            aria-label={t('create.seedRemove', { n: index + 1 })}
                            title={t('create.seedRemove', { n: index + 1 })}
                          >
                            <Icon name="x" size={17} />
                          </button>
                        ) : null}
                      </li>
                    )
                  })}
                </ol>

                {errors.seeds ? (
                  <p className="alert alert--danger" role="alert">
                    <Icon name="alert" size={17} />
                    {t(errors.seeds)}
                  </p>
                ) : null}

                {fields.seeds.length < MAX_SEEDS ? (
                  <button type="button" className="btn btn-secondary btn-sm seeds-add" onClick={addSeed}>
                    <Icon name="plus" size={15} />
                    {t('create.addSeedGeneric')}
                  </button>
                ) : null}
              </section>

              <div className="form-actions">
                <button type="submit" className="btn btn-accent btn-lg" disabled={submitting}>
                  {submitting ? <Spinner size={17} /> : <Icon name="sparkles" size={18} />}
                  {submitting ? t('create.submitting') : t('create.submit')}
                </button>
                <p className="form-actions__note">
                  <Icon name="shield" size={15} />
                  {t('home.trust1Text')}
                </p>
              </div>
            </form>

            <aside className="form-side">
              <section className="card card-pad tip-card">
                <span className="tip-card__icon" aria-hidden="true">
                  <Icon name="sparkles" size={20} />
                </span>
                <h2>{t('create.tipTitle')}</h2>
                <ul className="tip-list">
                  <li>{t('create.tip1')}</li>
                  <li>{t('create.tip2')}</li>
                  <li>{t('create.tip3')}</li>
                </ul>
              </section>

              <section className="card card-pad tip-card tip-card--pine">
                <span className="tip-card__icon" aria-hidden="true">
                  <Icon name="shield" size={20} />
                </span>
                <h2>{t('about.privacyTitle')}</h2>
                <p>{t('home.trust1Text')}</p>
              </section>
            </aside>
          </div>
        </div>
      </section>
    </div>
  )
}
