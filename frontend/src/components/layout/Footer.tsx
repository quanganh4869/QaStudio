import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'

export function Footer() {
  const { language, session, t } = useApp()
  const vi = language === 'vi'
  return (
    <footer className="border-t-[2.5px] border-[var(--border-strong)] bg-[var(--bg-footer)] mt-20">
      <div className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[var(--border-subtle)]">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-6 h-5 rounded-lg bg-[var(--accent)] flex items-center justify-center text-[var(--accent-ink)] font-display font-semibold text-[10px]">
                QA
              </span>
              <span className="font-display font-semibold tracking-[0.04em] text-sm text-[var(--text-primary)]">
                QAStudio
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-sm">
              {t.footer.tagline}
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold text-[var(--text-primary)] mb-3">
              {t.footer.navigation}
            </h3>
            <ul className="space-y-2 text-xs text-[var(--text-muted)]">
              <li>
                <Link to="/" className="hover:text-[var(--text-primary)] transition-colors">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-[var(--text-primary)] transition-colors">
                  {t.nav.explore}
                </Link>
              </li>
              <li>
                <Link
                  to="/categories"
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  {t.nav.categories}
                </Link>
              </li>
              <li>
                <Link
                  to="/new-releases"
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  {t.nav.newReleases}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[var(--text-primary)] transition-colors">
                  {t.nav.about}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold text-[var(--text-primary)] mb-3">
              {t.footer.contactPolicies}
            </h3>
            <ul className="space-y-2 text-xs text-[var(--text-muted)]">
              <li>
                <Link to="/faq" className="hover:text-[var(--text-primary)] transition-colors">
                  {vi ? 'Hỏi đáp & Hỗ trợ' : 'FAQ & Support'}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-[var(--text-primary)] transition-colors">
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[var(--text-primary)] transition-colors">
                  {t.footer.terms}
                </Link>
              </li>
              {session.isAuthenticated && session.isAdmin && (
                <li>
                  <Link
                    to="/admin"
                    className="hover:text-[var(--accent)] transition-colors font-medium"
                  >
                    Admin Console
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-[var(--text-faint)]">
          <span>{t.footer.copyright}</span>
        </div>
      </div>
    </footer>
  )
}
