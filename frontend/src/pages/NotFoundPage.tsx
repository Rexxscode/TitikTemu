import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { Icon } from '../components/ui/Icon'

export function NotFoundPage() {
  const { t } = useI18n()
  useDocumentTitle(t('notFound.title'))

  return (
    <div className="page page--narrow">
      <div className="container">
        <div className="not-found card card-pad">
          <p className="not-found__code" aria-hidden="true">
            404
          </p>
          <p className="eyebrow">{t('common.notFound')}</p>
          <h1>{t('notFound.title')}</h1>
          <p className="page-lead">{t('notFound.lead')}</p>
          <div className="not-found__actions">
            <Link to="/" className="btn btn-primary">
              <Icon name="arrow-left" size={17} />
              {t('notFound.home')}
            </Link>
            <Link to="/arsip" className="btn btn-secondary">
              {t('notFound.archive')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
