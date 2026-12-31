import { lazy, useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  ArrowLeftRight,
  CloudUpload,
  Megaphone,
  UserRoundX,
  ArchiveRestore,
  Bell,
  ChevronRight,
  Gamepad2,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { aliases, columns, groups, links, route, useData, type Action, type Dashboard } from './model'
import { Confirm, Dialog, Result } from './Dialog'
import { Overview } from './Charts'
import { Records } from './Records'
import { compose, upload } from './actions'
import { Messages } from './Messages'
import { Settings, Traffic } from './Operations'
import './admin.css'

const Publishing = lazy(async () => ({ default: (await import('./Publishing')).Publishing }))

export default function AdminApp() {
  const { session, signOut, reloadCatalog } = useApp()
  const { pathname, search } = useLocation()
  const [key, id] = pathname.slice(7).split('/')
  const current = key || 'overview'
  const module = links.find((l) => l[0] === current)
  const [folded, setFolded] = useState<string[]>([])
  const [menu, setMenu] = useState(false)
  const [palette, setPalette] = useState(false)
  const [query, setQuery] = useState('')
  const [days, setDays] = useState(14)
  const [revision, setRevision] = useState(0)
  const [action, open] = useState<Action>()
  const [notice, setNotice] = useState('')
  const refresh = () => setRevision((r) => r + 1)
  const { data, time, loading, error } = useData<Dashboard>('dashboard?days=' + days, revision)
  const overview = current === 'overview' || current === 'analytics'
  const [previous, setPrevious] = useState(pathname + search)
  if (previous !== pathname + search) {
    setPrevious(pathname + search)
    setMenu(false)
    setPalette(false)
    setQuery('')
    open(undefined)
  }
  useEffect(() => {
    document
      .querySelector('.qa nav a[aria-current]')
      ?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [current, menu])
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden && !document.querySelector('.qa dialog[open]')) refresh()
    }, 30000)
    const shortcut = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!document.querySelector('.qa dialog[open]')) setPalette(true)
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => {
      clearInterval(timer)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])

  if (!module) return <Navigate to={route(aliases[current] || 'overview')} replace />

  const name = session.displayName || session.character.name
  const pending = data?.metrics.openReports ?? 0
  return (
    <div className="qa" lang="vi">
      {menu && <button className="qa-shade" onClick={() => setMenu(false)} aria-label="Đóng menu" />}
      <aside className={menu ? 'show' : ''}>
        <div className="qa-brand">
          <span>
            <Gamepad2 size={24} />
          </span>
          QAStudio <small>Admin</small>
          <button className="qa-mobile" onClick={() => setMenu(false)} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>
        <nav>
          {groups.map((group) => (
            <div key={group.name}>
              <button
                className="qa-nav-title"
                aria-label={'Nhóm ' + group.name}
                aria-expanded={!folded.includes(group.name)}
                onClick={() =>
                  setFolded((old) =>
                    old.includes(group.name) ? old.filter((n) => n !== group.name) : [...old, group.name],
                  )
                }
              >
                {group.name}
                <ChevronDown size={14} />
              </button>
              {!folded.includes(group.name) &&
                group.links.map(([path, title, Icon]) => (
                  <Link
                    key={path}
                    to={route(path)}
                    aria-current={current === path ? 'page' : undefined}
                    onClick={() => setMenu(false)}
                  >
                    <Icon size={18} />
                    {title}
                    {path === 'reports' && pending > 0 && <b>{pending}</b>}
                  </Link>
                ))}
            </div>
          ))}
        </nav>
        <div className="qa-account qa-row">
          <span>{name[0]?.toUpperCase()}</span>
          <div>
            <b>{name}</b>
            <small>Admin</small>
          </div>
          <button aria-label="Đăng xuất" title="Đăng xuất" onClick={signOut}>
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <main>
        <header>
          <button className="qa-mobile" onClick={() => setMenu(true)} aria-label="Mở menu">
            <Menu size={20} />
          </button>
          <button className="qa-find" onClick={() => setPalette(true)} aria-label="Tìm nhanh">
            <Search size={17} />
            <span>Tìm nhanh…</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="qa-row">
            <button title="Làm mới" aria-label="Làm mới" onClick={refresh} disabled={loading}>
              <RefreshCw size={17} className={loading ? 'qa-spin' : ''} />
            </button>
            <Link className="qa-bell" aria-label={'Phản hồi chờ xử lý ' + pending} to="/admin/reports">
              <Bell size={18} />
              {pending > 0 && <i />}
            </Link>
            <Link className="qa-switch" to="/">
              <ArrowLeftRight size={17} /> <span>Chuyển sang</span> User
            </Link>
          </div>
        </header>
        <div className="qa-body qa-stack">
          <div className="qa-between">
            <div>
              <h1>{module[1]}</h1>
              <small>
                {time
                  ? 'Cập nhật lúc ' + time.toLocaleTimeString('vi-VN') + ' · Tự làm mới sau 30 giây'
                  : 'Đang kết nối…'}
              </small>
            </div>
            {overview && (
              <div className="qa-range">
                {[7, 14, 30, 90].map((n) => (
                  <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>
                    {n} ngày
                  </button>
                ))}
              </div>
            )}
          </div>
          {error && (
            <div role="alert" className="qa-error qa-between">
              {error}
              <button onClick={refresh}>Thử lại</button>
            </div>
          )}
          {data?.flags.some((f) => f.key === 'maintenance_mode' && f.enabled) && (
            <Link className="qa-error" to="/admin/flags">
              Kho game đang bảo trì · Mở cấu hình
            </Link>
          )}
          {data && (
            <>
              {current === 'overview' && (
                <div className="qa-row qa-quick">
                  <button className="primary" onClick={() => open(upload())}>
                    <CloudUpload size={17} />
                    Tải game lên
                  </button>
                  <button onClick={() => open(compose())}>
                    <Megaphone size={16} />
                    Tạo thông báo
                  </button>
                  <Link className="qa-link" to="/admin/bans">
                    <UserRoundX size={16} /> Ban người chơi
                  </Link>
                  <Link className="qa-link" to="/admin/games?status=Published">
                    <ArchiveRestore size={16} /> Thu hồi game
                  </Link>
                </div>
              )}
              {overview && <Overview data={data} analytics={current === 'analytics'} />}
              {Object.hasOwn(columns, current) && (
                <Records
                  key={current + search}
                  kind={current}
                  data={data}
                  open={open}
                  revision={revision}
                  initialId={id}
                />
              )}
              {['games', 'drafts', 'withdrawn', 'builds', 'storage'].includes(current) && (
                <Publishing
                  key={current + id}
                  kind={current}
                  data={data}
                  id={id}
                  open={open}
                  revision={revision}
                />
              )}
              {['broadcasts', 'schedule'].includes(current) && (
                <Messages
                  key={current}
                  scheduled={current === 'schedule'}
                  open={open}
                  revision={revision}
                />
              )}
              {current === 'flags' && <Settings data={data} open={open} />}
              {['traffic', 'errors'].includes(current) && (
                <Traffic key={current} failures={current === 'errors'} revision={revision} />
              )}
            </>
          )}
        </div>
      </main>
      {notice && <Result message={notice} close={() => setNotice('')} />}
      {action && (
        <Confirm
          action={action}
          close={() => open(undefined)}
          done={() => {
            setNotice(
              action.upload
                ? 'Đã tải phiên bản. Chọn bản dựng và phát hành khi sẵn sàng.'
                : action.title + ' · Đã ghi nhật ký quản trị.',
            )
            open(undefined)
            refresh()
            void reloadCatalog()
          }}
        />
      )}
      {palette && (
        <Dialog title="Tìm nhanh" close={() => setPalette(false)}>
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tên mục, tài khoản hoặc game…"
            maxLength={120}
          />
          <div className="qa-results" onClick={() => setPalette(false)}>
            {query.trim() && (
              <Link to={'/admin/users?q=' + encodeURIComponent(query.trim())}>
                Tìm tài khoản “{query}”<ChevronRight size={16} />
              </Link>
            )}
            {links
              .filter(([, text]) => text.toLowerCase().includes(query.toLowerCase()))
              .map(([path, text, Icon]) => (
                <Link key={path} to={route(path)}>
                  <Icon size={17} />
                  {text}
                </Link>
              ))}
            {data?.games
              .filter((g) => g.title.toLowerCase().includes(query.toLowerCase()))
              .map((g) => (
                <Link key={g.id} to={'/admin/games/' + g.id}>
                  <Gamepad2 size={17} />
                  {g.title}
                </Link>
              ))}
          </div>
        </Dialog>
      )}
    </div>
  )
}
