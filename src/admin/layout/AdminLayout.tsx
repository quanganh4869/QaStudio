import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  Bell,
  Bug,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileCode2,
  Gamepad2,
  Globe,
  KeyRound,
  LayoutDashboard,
  Layers,
  Menu,
  Moon,
  MousePointerClick,
  Network,
  Radio,
  Search,
  Server,
  Settings2,
  ShieldAlert,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import type { AdminEnvironment, AdminRoleName } from '../types'
import { CommandPalette } from '../components/CommandPalette'

const PRIMARY_NAV = [
  {
    label: 'Tổng quan',
    items: [
      { label: 'Bảng điều khiển', to: '/admin', icon: LayoutDashboard, end: true },
      { label: 'Hoạt động trực tiếp', to: '/admin/live', icon: Radio },
    ],
  },
  {
    label: 'Quản lý',
    items: [
      { label: 'Người dùng', to: '/admin/users', icon: Users },
      { label: 'Kho trò chơi', to: '/admin/games', icon: Gamepad2 },
      { label: 'Nhân vật', to: '/admin/characters', icon: Sparkles },
      { label: 'Nội dung & Báo cáo', to: '/admin/cms', icon: Layers },
    ],
  },
  {
    label: 'Bảo mật & Phiên',
    items: [
      { label: 'Phiên & Thiết bị', to: '/admin/sessions', icon: Activity },
      { label: 'Quản lý IP', to: '/admin/ip-center', icon: Globe },
      { label: 'Cảnh báo bảo mật', to: '/admin/security', icon: ShieldAlert },
      { label: 'Phân quyền & Audit', to: '/admin/rbac', icon: KeyRound },
    ],
  },
]

const SYSTEM_NAV_ITEMS = [
  { label: 'Nhật ký hệ thống', to: '/admin/logs', icon: FileCode2 },
  { label: 'Thống kê sự kiện', to: '/admin/events', icon: MousePointerClick },
  { label: 'Lỗi & Sự cố', to: '/admin/errors', icon: Bug },
  { label: 'API & Tracing', to: '/admin/api', icon: Network },
  { label: 'Hạ tầng máy chủ', to: '/admin/infrastructure', icon: Server },
  { label: 'Cài đặt hệ thống', to: '/admin/ops', icon: Settings2 },
]

const ROLES: AdminRoleName[] = [
  'Platform Owner',
  'Super Admin',
  'Security Administrator',
  'Game Developer',
  'Moderator',
  'Read-only Auditor',
]

export function AdminLayout() {
  const {
    environment,
    setEnvironment,
    density,
    toggleDensity,
    sidebarCollapsed,
    toggleSidebar,
    setCommandPaletteOpen,
    activeRole,
    setActiveRole,
    securityAlerts,
    incidents,
  } = useAdmin()

  const location = useLocation()
  const isOnSystemRoute = SYSTEM_NAV_ITEMS.some((i) => location.pathname.startsWith(i.to))

  const [adminTheme, setAdminTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('qastudio_admin_theme')
      return saved === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })

  const [systemOpen, setSystemOpen] = useState(isOnSystemRoute)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)

  const notifRef = useRef<HTMLDivElement | null>(null)
  const accountRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (isOnSystemRoute) setSystemOpen(true)
  }, [isOnSystemRoute])

  useEffect(() => {
    try {
      localStorage.setItem('qastudio_admin_theme', adminTheme)
    } catch {
      // ignore
    }
  }, [adminTheme])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false)
        setAccountOpen(false)
        setMobileNavOpen(false)
      }
    }
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onOutside)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onOutside)
    }
  }, [])

  const openAlerts = securityAlerts.filter(
    (a) => a.status === 'Open' || a.status === 'Investigating'
  )

  const navLinkClass = (isActive: boolean, collapsed: boolean) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-all duration-150 ${
      isActive
        ? 'bg-[var(--adm-subtle)] text-[var(--adm-text)] font-semibold'
        : 'text-[var(--adm-muted)] hover:text-[var(--adm-text)] hover:bg-[var(--adm-hover)] font-normal'
    } ${collapsed ? 'justify-center px-0' : ''}`

  const renderNavContent = (collapsed: boolean) => (
    <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
      {PRIMARY_NAV.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <div className="px-3 mb-1.5 text-[11px] font-medium text-[var(--adm-faint)]">
              {group.label}
            </div>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileNavOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) => navLinkClass(isActive, collapsed)}
                >
                  <Icon className="w-4 h-4 shrink-0 opacity-80" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              )
            })}
          </div>
        </div>
      ))}

      {/* Collapsible Technical & System Group */}
      <div>
        {!collapsed ? (
          <button
            type="button"
            onClick={() => setSystemOpen((v) => !v)}
            className="w-full px-3 mb-1.5 flex items-center justify-between text-[11px] font-medium text-[var(--adm-faint)] hover:text-[var(--adm-muted)] transition-colors cursor-pointer"
          >
            <span>Hệ thống & Kỹ thuật</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                systemOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        ) : (
          <div className="my-2 border-t border-[var(--adm-border)]" />
        )}

        {(collapsed || systemOpen) && (
          <div className="space-y-0.5">
            {SYSTEM_NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileNavOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) => navLinkClass(isActive, collapsed)}
                >
                  <Icon className="w-4 h-4 shrink-0 opacity-80" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div
      data-admin-theme={adminTheme}
      className="admin-shell min-h-screen flex antialiased"
    >
      <CommandPalette />

      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[var(--adm-surface)] border-r border-[var(--adm-border)] transition-all duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="h-14 px-4 border-b border-[var(--adm-border)] flex items-center justify-between gap-2 shrink-0">
          {!sidebarCollapsed && (
            <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-semibold text-xs flex items-center justify-center shrink-0">
                QA
              </span>
              <div className="min-w-0 leading-tight">
                <div className="text-sm font-semibold text-[var(--adm-text)] truncate">
                  QAStudio
                </div>
                <div className="text-[11px] text-[var(--adm-muted)] truncate">Quản trị</div>
              </div>
            </Link>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            className="p-1.5 text-[var(--adm-muted)] hover:text-[var(--adm-text)] rounded-lg hover:bg-[var(--adm-hover)] transition-colors cursor-pointer mx-auto lg:mx-0"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderNavContent(sidebarCollapsed)}

        <div className="p-3 border-t border-[var(--adm-border)] shrink-0">
          <Link
            to="/"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--adm-muted)] hover:text-[var(--adm-text)] hover:bg-[var(--adm-hover)] transition-colors ${
              sidebarCollapsed ? 'justify-center px-0' : ''
            }`}
            title="Về trang người chơi"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Trang người chơi</span>}
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
              onClick={() => setMobileNavOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-64 bg-[var(--adm-surface)] border-r border-[var(--adm-border)] h-full flex flex-col shadow-xl"
            >
              <div className="h-14 px-4 border-b border-[var(--adm-border)] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-semibold text-xs flex items-center justify-center">
                    QA
                  </span>
                  <span className="text-sm font-semibold text-[var(--adm-text)]">
                    QAStudio Admin
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Close admin menu"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 text-[var(--adm-muted)] hover:text-[var(--adm-text)] rounded-lg hover:bg-[var(--adm-hover)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderNavContent(false)}
              <div className="p-3 border-t border-[var(--adm-border)]">
                <Link
                  to="/"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[var(--adm-muted)] hover:text-[var(--adm-text)] hover:bg-[var(--adm-hover)]"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Về trang người chơi</span>
                </Link>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Minimal Topbar */}
        <header className="h-14 sticky top-0 z-30 bg-[var(--adm-surface)]/95 backdrop-blur border-b border-[var(--adm-border)] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 text-[var(--adm-muted)] hover:text-[var(--adm-text)] rounded-lg hover:bg-[var(--adm-hover)] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="h-9 px-3 rounded-lg bg-[var(--adm-subtle)] hover:bg-[var(--adm-hover)] border border-[var(--adm-border)] text-xs text-[var(--adm-muted)] flex items-center justify-between gap-2 cursor-pointer flex-1 min-w-0 max-w-xs overflow-hidden transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Tìm kiếm nhanh...</span>
              </span>
              <kbd className="hidden sm:inline text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--adm-surface)] text-[var(--adm-muted)] border border-[var(--adm-border)] shrink-0">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Soft Theme Toggle */}
            <button
              type="button"
              onClick={() => setAdminTheme((m) => (m === 'light' ? 'dark' : 'light'))}
              aria-label={adminTheme === 'light' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'}
              title={adminTheme === 'light' ? 'Giao diện tối' : 'Giao diện sáng'}
              className="h-9 w-9 flex items-center justify-center rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-muted)] hover:text-[var(--adm-text)] hover:bg-[var(--adm-hover)] transition-colors cursor-pointer"
            >
              {adminTheme === 'light' ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
            </button>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v)
                  setAccountOpen(false)
                }}
                aria-label="Open notification center"
                className="relative h-9 w-9 flex items-center justify-center rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-muted)] hover:text-[var(--adm-text)] hover:bg-[var(--adm-hover)] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {openAlerts.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[var(--adm-surface)]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-[var(--adm-surface)] border border-[var(--adm-border)] rounded-xl shadow-lg p-2 z-50 space-y-1">
                  <div className="px-2.5 py-1.5 border-b border-[var(--adm-border)] flex items-center justify-between text-xs font-semibold text-[var(--adm-text)]">
                    <span>Thông báo hệ thống</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-[var(--adm-muted)] hover:text-[var(--adm-text)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {openAlerts.map((al) => (
                    <Link
                      key={al.id}
                      to="/admin/security"
                      onClick={() => setNotifOpen(false)}
                      className="block px-2.5 py-2 rounded-lg hover:bg-[var(--adm-hover)] transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-amber-600">{al.category}</span>
                        <span className="text-[11px] text-[var(--adm-muted)]">{al.id}</span>
                      </div>
                      <p className="text-xs text-[var(--adm-muted)] mt-0.5 line-clamp-2">
                        {al.summary}
                      </p>
                    </Link>
                  ))}
                  {incidents
                    .filter((i) => i.status !== 'Resolved')
                    .map((inc) => (
                      <Link
                        key={inc.id}
                        to="/admin/errors"
                        onClick={() => setNotifOpen(false)}
                        className="block px-2.5 py-2 rounded-lg hover:bg-[var(--adm-hover)] transition-colors"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-rose-600">{inc.severity} Incident</span>
                          <span className="text-[11px] text-[var(--adm-muted)]">{inc.id}</span>
                        </div>
                        <p className="text-xs text-[var(--adm-muted)] mt-0.5 line-clamp-1">
                          {inc.title}
                        </p>
                      </Link>
                    ))}
                </div>
              )}
            </div>

            {/* Clean Admin Account Menu (holds Role, Env & Density neatly without cluttering topbar) */}
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((v) => !v)
                  setNotifOpen(false)
                }}
                aria-expanded={accountOpen}
                aria-label="Admin workspace settings"
                className="h-9 pl-2 pr-2.5 flex items-center gap-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] hover:bg-[var(--adm-hover)] transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                  A
                </span>
                <span className="hidden sm:inline text-xs font-medium text-[var(--adm-text)] max-w-[120px] truncate">
                  {activeRole}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--adm-muted)]" />
              </button>

              {accountOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-[var(--adm-surface)] border border-[var(--adm-border)] rounded-xl shadow-lg p-3 z-50 space-y-3 text-xs">
                  <div className="pb-2 border-b border-[var(--adm-border)]">
                    <div className="font-semibold text-[var(--adm-text)]">Quản trị viên</div>
                    <div className="text-[11px] text-[var(--adm-muted)]">admin@qastudio.play</div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                      Vai trò truy cập
                    </label>
                    <select
                      aria-label="Simulate admin role"
                      value={activeRole}
                      onChange={(e) => setActiveRole(e.target.value as AdminRoleName)}
                      className="w-full h-8 px-2 text-xs rounded-lg bg-[var(--adm-subtle)] border border-[var(--adm-border)] text-[var(--adm-text)] cursor-pointer"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[var(--adm-muted)] mb-1">
                      Môi trường
                    </label>
                    <select
                      aria-label="Select environment"
                      value={environment}
                      onChange={(e) => setEnvironment(e.target.value as AdminEnvironment)}
                      className="w-full h-8 px-2 text-xs rounded-lg bg-[var(--adm-subtle)] border border-[var(--adm-border)] text-[var(--adm-text)] cursor-pointer"
                    >
                      <option value="demo-sandbox">Sandbox</option>
                      <option value="staging-preview">Staging</option>
                      <option value="prod-readonly">Production (Read-only)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--adm-border)]">
                    <span className="text-[var(--adm-muted)]">Mật độ bảng</span>
                    <button
                      type="button"
                      onClick={toggleDensity}
                      className="px-2.5 py-1 rounded-md bg-[var(--adm-subtle)] hover:bg-[var(--adm-hover)] border border-[var(--adm-border)] text-[11px] font-medium text-[var(--adm-text)] capitalize cursor-pointer"
                    >
                      {density}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Smooth Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
