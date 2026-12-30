import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import { GAMES } from '../../data/games'
import { AdminPageHeader, MetricTile, StatusPill } from '../components/AdminPrimitives'

export function AdminOverviewPage() {
  const { users, sessions, gameStatuses, incidents, securityAlerts, auditLogs, reports } =
    useAdmin()

  const activeSessions = sessions.filter((s) => s.status === 'active')
  const concurrentGames = activeSessions.filter((s) => s.type === 'game_runtime').length
  const suspendedUsers = users.filter((u) => u.status === 'suspended').length
  const publishedCount = Object.values(gameStatuses).filter((s) => s === 'Published').length
  const openReports = reports.filter((r) => r.status !== 'Resolved').length

  const services = [
    { name: 'API Gateway', status: 'Hoạt động', tone: 'ok' as const, uptime: '99.98%' },
    { name: 'Xác thực & Phiên', status: 'Hoạt động', tone: 'ok' as const, uptime: '99.99%' },
    { name: 'Cơ sở dữ liệu', status: 'Ổn định', tone: 'ok' as const, uptime: '99.97%' },
    { name: 'Lưu trữ bản build', status: 'Ổn định', tone: 'ok' as const, uptime: '100%' },
    { name: 'CDN phân phối', status: 'Hoạt động', tone: 'ok' as const, uptime: '99.95%' },
    { name: 'Tiến trình nền', status: '1 cảnh báo', tone: 'warn' as const, uptime: '99.82%' },
  ]

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Tổng quan hệ thống"
        subtitle="Theo dõi nhanh người chơi, kho trò chơi và trạng thái vận hành QAStudio."
        breadcrumbs={[{ label: 'Quản trị' }, { label: 'Tổng quan' }]}
        actions={
          <div className="flex items-center gap-2">
            <Link
              to="/admin/games"
              className="h-9 px-3.5 rounded-lg bg-[var(--adm-surface)] border border-[var(--adm-border)] hover:bg-[var(--adm-hover)] text-xs font-medium text-[var(--adm-text)] inline-flex items-center transition-colors"
            >
              Quản lý game
            </Link>
            <Link
              to="/admin/users"
              className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center transition-colors"
            >
              Người dùng
            </Link>
          </div>
        }
      />

      {/* 1. Four clean top summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Tổng người dùng"
          value={users.length}
          sub={suspendedUsers > 0 ? `${suspendedUsers} tài khoản tạm khóa` : 'Tất cả hoạt động bình thường'}
          to="/admin/users"
        />
        <MetricTile
          label="Phiên đang hoạt động"
          value={activeSessions.length}
          tone="ok"
          sub={`${concurrentGames} người đang trong game`}
          to="/admin/sessions"
        />
        <MetricTile
          label="Trò chơi phát hành"
          value={`${publishedCount} / ${GAMES.length}`}
          sub="Tỷ lệ khởi chạy 99.7%"
          to="/admin/games"
        />
        <MetricTile
          label="Báo cáo & Cảnh báo mở"
          value={
            openReports +
            securityAlerts.filter((a) => a.status === 'Open' || a.status === 'Investigating').length
          }
          tone={openReports > 0 ? 'warn' : 'ok'}
          sub={`${openReports} phản hồi người chơi`}
          to="/admin/cms"
        />
      </section>

      {/* 2. Balanced 2-Column Workspace: Service Health + Active Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Services & Resource Summary (1 clean card instead of 12 tiny boxes) */}
        <section className="lg:col-span-7 adm-card overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[var(--adm-border)] flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--adm-text)]">
              Trạng thái dịch vụ & Hạ tầng
            </h2>
            <Link
              to="/admin/infrastructure"
              className="text-xs font-medium text-[var(--adm-accent)] hover:underline inline-flex items-center gap-1"
            >
              <span>Chi tiết</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[var(--adm-border)]">
            {services.map((svc) => (
              <div
                key={svc.name}
                className="px-5 py-3 flex items-center justify-between gap-3 text-sm hover:bg-[var(--adm-hover)] transition-colors"
              >
                <span className="font-medium text-[var(--adm-text-2)]">{svc.name}</span>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-[var(--adm-muted)] tabular-nums hidden sm:inline">
                    Uptime {svc.uptime}
                  </span>
                  <StatusPill label={svc.status} tone={svc.tone} />
                </div>
              </div>
            ))}
          </div>

          {/* Compact Resource Bar */}
          <div className="px-5 py-3.5 bg-[var(--adm-subtle)] border-t border-[var(--adm-border)] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <div className="text-[var(--adm-muted)]">CPU</div>
              <div className="font-semibold text-[var(--adm-text)] tabular-nums mt-0.5">28.4%</div>
            </div>
            <div>
              <div className="text-[var(--adm-muted)]">Bộ nhớ RAM</div>
              <div className="font-semibold text-[var(--adm-text)] tabular-nums mt-0.5">
                9.8 / 16 GB
              </div>
            </div>
            <div>
              <div className="text-[var(--adm-muted)]">Lưu trữ</div>
              <div className="font-semibold text-[var(--adm-text)] tabular-nums mt-0.5">4.82 GB</div>
            </div>
            <div>
              <div className="text-[var(--adm-muted)]">Độ trễ API</div>
              <div className="font-semibold text-[var(--adm-text)] tabular-nums mt-0.5">112 ms</div>
            </div>
          </div>
        </section>

        {/* Incidents & Security Alerts (Clean divided list, zero nested cards) */}
        <section className="lg:col-span-5 adm-card overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[var(--adm-border)] flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--adm-text)]">Cảnh báo & Sự cố</h2>
            <Link
              to="/admin/security"
              className="text-xs font-medium text-[var(--adm-accent)] hover:underline inline-flex items-center gap-1"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[var(--adm-border)] flex-1">
            {incidents.map((inc) => (
              <Link
                key={inc.id}
                to="/admin/errors"
                className="block px-5 py-3.5 hover:bg-[var(--adm-hover)] transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <StatusPill
                    label={inc.status}
                    tone={inc.status === 'Resolved' ? 'ok' : 'warn'}
                  />
                  <span className="text-xs text-[var(--adm-muted)]">{inc.severity}</span>
                </div>
                <p className="text-sm font-medium text-[var(--adm-text)] truncate">{inc.title}</p>
              </Link>
            ))}

            {securityAlerts.slice(0, 2).map((al) => (
              <Link
                key={al.id}
                to="/admin/security"
                className="block px-5 py-3.5 hover:bg-[var(--adm-hover)] transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <StatusPill
                    label={al.category}
                    tone={al.severity === 'high' ? 'error' : 'warn'}
                  />
                  <span className="text-xs text-[var(--adm-muted)]">{al.id}</span>
                </div>
                <p className="text-xs text-[var(--adm-muted)] line-clamp-2">{al.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* 3. Recent Administrative Activity Table */}
      <section className="adm-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--adm-border)] flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--adm-text)]">Hoạt động quản trị gần đây</h2>
          <Link
            to="/admin/rbac"
            className="text-xs font-medium text-[var(--adm-accent)] hover:underline inline-flex items-center gap-1"
          >
            <span>Lịch sử đầy đủ</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--adm-border)] text-xs">
                <th className="py-2.5 px-5">Thao tác</th>
                <th className="py-2.5 px-4">Đối tượng</th>
                <th className="py-2.5 px-4 hidden md:table-cell">Ghi chú</th>
                <th className="py-2.5 px-4">Người thực hiện</th>
                <th className="py-2.5 px-5 text-right">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--adm-border)]">
              {auditLogs.slice(0, 5).map((aud) => (
                <tr key={aud.auditId} className="hover:bg-[var(--adm-hover)] transition-colors">
                  <td className="py-3 px-5 font-medium text-[var(--adm-text)] whitespace-nowrap">
                    {aud.action}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono text-[var(--adm-muted)] whitespace-nowrap">
                    {aud.targetId}
                  </td>
                  <td className="py-3 px-4 text-xs text-[var(--adm-muted)] max-w-xs truncate hidden md:table-cell">
                    {aud.reason}
                  </td>
                  <td className="py-3 px-4 text-xs text-[var(--adm-text-2)] whitespace-nowrap">
                    {aud.actorRole}
                  </td>
                  <td className="py-3 px-5 text-xs text-[var(--adm-muted)] text-right tabular-nums whitespace-nowrap">
                    {aud.timestamp.slice(5, 16)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
