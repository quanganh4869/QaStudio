import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronRight, Gamepad2, Inbox, MonitorSmartphone, UsersRound } from 'lucide-react'
import { API_BASE } from '../lib/api'
import { date, fmt, labels, route, type Dashboard, type Metric, type Point } from './model'

const colors = ['#6355df', '#0baf91', '#f09b42', '#3a88de', '#de628b', '#8a9ab3']
const metrics: Record<Metric, string> = {
  users: 'Đăng ký',
  sessions: 'Đăng nhập',
  plays: 'Lượt chơi',
  reports: 'Phản hồi',
  audit: 'Thao tác admin',
}

export function Bars({ bars }: { bars: [string, number][] }) {
  const max = Math.max(1, ...bars.map(([, n]) => n))
  return (
    <div className="qa-bars">
      {bars.map(([key, n], i) => (
        <div key={key}>
          <div className="qa-between">
            <span>{key}</span>
            <b>{fmt(n)}</b>
          </div>
          <div className="qa-track">
            <i style={{ width: (n / max) * 100 + '%', background: colors[i % 6] }} />
          </div>
        </div>
      ))}
      {!bars.length && <p>Chưa có dữ liệu</p>}
    </div>
  )
}

export function Donut({ bars, title }: { bars: [string, number][]; title: string }) {
  const total = bars.reduce((a, b) => a + b[1], 0)
  const gradient = bars.map(([, n], i) => {
    const start = (bars.slice(0, i).reduce((sum, bar) => sum + bar[1], 0) / (total || 1)) * 360
    const angle = start + (n / (total || 1)) * 360
    return colors[i % 6] + ' ' + start + 'deg ' + angle + 'deg'
  })
  return (
    <div className="qa-ring-block">
      <div
        className="qa-ring"
        style={{ background: total ? 'conic-gradient(' + gradient.join(',') + ')' : '#eceef5' }}
      >
        <div>
          <strong>{fmt(total)}</strong>
          <small>{title}</small>
        </div>
      </div>
      <div className="qa-legend">
        {bars.map(([label, n], i) => (
          <div className="qa-row" key={label}>
            <i style={{ background: colors[i % 6] }} />
            {label}
            <b>{fmt(n)}</b>
          </div>
        ))}
        {!bars.length && <p>Chưa có dữ liệu</p>}
      </div>
    </div>
  )
}

export function Trend({ days, series }: { days: Point[]; series: Metric[] }) {
  const [hover, setHover] = useState<number>()
  const id = useId()
  const values = series.map((key) => days.map((d) => d[key] ?? 0))
  const max = Math.max(4, Math.ceil(Math.max(...values.flat()) / 4) * 4)
  const x = (i: number) => (600 * i) / (days.length - 1)
  const y = (v: number) => 180 - (172 * v) / max
  const label = (i: number) => days[i].date.slice(5).split('-').reverse().join('/')
  const cursor = hover === undefined ? undefined : Math.min(hover, days.length - 1)
  return (
    <div className="qa-trend">
      <div className="qa-row qa-keys">
        {series.map((key, i) => (
          <span key={key}>
            <i style={{ background: colors[i] }} />
            {metrics[key]} <b>{fmt(values[i].reduce((a, b) => a + b, 0))}</b>
          </span>
        ))}
        <small>UTC</small>
      </div>
      <div
        className="qa-plot"
        tabIndex={0}
        role="group"
        aria-label="Biểu đồ theo ngày, dùng phím trái và phải để xem số liệu"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          setHover(Math.max(0, Math.round(((e.clientX - rect.left) * (days.length - 1)) / rect.width)))
        }}
        onPointerLeave={() => setHover(undefined)}
        onBlur={() => setHover(undefined)}
        onKeyDown={(e) => {
          if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault()
            setHover(
              Math.max(
                0,
                Math.min(
                  days.length - 1,
                  (cursor ?? days.length - 1) + (e.key === 'ArrowRight' ? 1 : -1),
                ),
              ),
            )
          }
        }}
      >
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="qa-gridline" style={{ top: y((max * i) / 4) / 1.8 + '%' }}>
            <small>{fmt((max * i) / 4)}</small>
          </div>
        ))}
        <svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden>
          {values.map((list, i) => {
            const line = list.map((n, j) => x(j) + ',' + y(n)).join(' ')
            return (
              <g key={i}>
                <defs>
                  <linearGradient id={id + i} x2="0" y2="1">
                    <stop stopColor={colors[i]} stopOpacity=".2" />
                    <stop offset="1" stopColor={colors[i]} stopOpacity=".01" />
                  </linearGradient>
                </defs>
                <polygon points={'0,180 ' + line + ' 600,180'} fill={'url(#' + id + i + ')'} />
                <polyline
                  points={line}
                  fill="none"
                  stroke={colors[i]}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )
          })}
        </svg>
        {Array.from({ length: 5 }, (_, i) => (
          <small key={i} className="qa-day" style={{ left: i * 25 + '%' }}>
            {label(Math.round((i * (days.length - 1)) / 4))}
          </small>
        ))}
        {cursor !== undefined && (
          <div className="qa-guide" style={{ left: x(cursor) / 6 + '%' }}>
            <div style={cursor >= days.length / 2 ? { right: 8 } : { left: 8 }} role="status">
              <b>{label(cursor)}</b>
              {series.map((key, i) => (
                <div key={key}>
                  {metrics[key]} · {values[i][cursor]}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function Overview({ data, analytics }: { data: Dashboard; analytics: boolean }) {
  const { metrics: m, games, daily } = data
  const [series, setSeries] = useState('sessions')
  const [rank, setRank] = useState<'plays' | 'favorites' | 'players'>('plays')
  const sorted = [...games].sort((a, b) => b[rank] - a[rank])
  const cards = [
    ['Tài khoản', m.totalUsers, 'users', UsersRound, m.suspendedUsers + ' bị khóa'],
    ['Phiên hiệu lực', m.activeSessions, 'sessions', MonitorSmartphone, 'Chưa hết hạn'],
    [
      'Lượt chơi',
      games.reduce((a, b) => a + b.plays, 0),
      'history',
      Gamepad2,
      m.publishedGames + ' / ' + m.totalGames + ' game phát hành',
    ],
    ['Chờ xử lý', m.openReports, 'reports', Inbox, 'Phản hồi chưa đóng'],
  ] as const
  return (
    <>
      <div className="qa-stats">
        {cards.map(([key, n, path, Icon, caption], i) => (
          <Link className="qa-panel" to={route(path)} key={path}>
            <div className="qa-between">
              <span className="qa-row">
                <span className="qa-icon" style={{ color: colors[i], background: colors[i] + '16' }}>
                  <Icon size={19} />
                </span>
                {key}
              </span>
              <ArrowUpRight size={16} />
            </div>
            <strong>{fmt(n)}</strong>
            <small>{caption}</small>
          </Link>
        ))}
      </div>
      <div className="qa-split">
        <section className="qa-panel">
          <div className="qa-between">
            <h2>Hoạt động theo ngày</h2>
            <select aria-label="Chỉ số" value={series} onChange={(e) => setSeries(e.target.value)}>
              <option value="sessions">Tài khoản</option>
              <option value="plays">Chơi game</option>
              <option value="reports">Vận hành</option>
            </select>
          </div>
          <Trend
            days={daily}
            series={
              series === 'sessions'
                ? ['sessions', 'users']
                : series === 'plays'
                  ? ['plays']
                  : ['reports', 'audit']
            }
          />
        </section>
        <section className="qa-panel">
          <div className="qa-between">
            <h2>Phân bổ lượt chơi</h2>
            <Link to="/admin/games" className="qa-link">
              Kho game <ChevronRight size={15} />
            </Link>
          </div>
          <Donut bars={games.map((g) => [g.title, g.plays])} title="Tổng lượt" />
        </section>
      </div>
      {analytics && (
        <div className="qa-halves">
          <section className="qa-panel">
            <h2>Tương tác người chơi</h2>
            <Trend days={daily} series={['plays', 'reports']} />
          </section>
          <section className="qa-panel">
            <h2>Quản trị và hỗ trợ</h2>
            <Trend days={daily} series={['audit', 'reports']} />
          </section>
          <section className="qa-panel">
            <h2>Yêu thích theo game</h2>
            <Bars bars={games.map((g) => [g.title, g.favorites])} />
          </section>
          <section className="qa-panel">
            <h2>Bản lưu theo game</h2>
            <Bars bars={games.map((g) => [g.title, g.saves])} />
          </section>
        </div>
      )}
      <div className="qa-split">
        <section className="qa-panel">
          <div className="qa-between">
            <h2>Xếp hạng game</h2>
            <select
              aria-label="Xếp hạng"
              value={rank}
              onChange={(e) => setRank(e.target.value as typeof rank)}
            >
              <option value="plays">Lượt chơi</option>
              <option value="players">Người chơi</option>
              <option value="favorites">Yêu thích</option>
            </select>
          </div>
          {sorted.map((g, i) => (
            <Link className="qa-list" key={g.id} to={'/admin/games/' + g.id}>
              <small>{String(i + 1).padStart(2, '0')}</small>
              <img
                src={g.thumbnail.startsWith('/covers/') ? API_BASE + g.thumbnail : g.thumbnail}
                alt=""
              />
              <div>
                <b>{g.title}</b>
                <div className="qa-track">
                  <i
                    style={{
                      width: (100 * g[rank]) / (sorted[0][rank] || 1) + '%',
                      background: colors[i % 6],
                    }}
                  />
                </div>
              </div>
              <b>{fmt(g[rank])}</b>
            </Link>
          ))}
        </section>
        <section className="qa-panel">
          <div className="qa-between">
            <h2>Phản hồi mới</h2>
            <Link className="qa-link" to="/admin/reports?category=New">
              Xem tất cả <ChevronRight size={14} />
            </Link>
          </div>
          {data.queue.map((r) => (
            <Link className="qa-list" key={r.id} to={'/admin/reports?q=' + r.id}>
              <div>
                <b>{r.message}</b>
                <small>
                  {r.name || 'Khách'} · {date(r.time)}
                </small>
              </div>
              <ChevronRight size={16} />
            </Link>
          ))}
          {!data.queue.length && (
            <div className="qa-empty">
              <Inbox />
              Không có phản hồi mới
            </div>
          )}
        </section>
      </div>
      <section className="qa-panel">
        <div className="qa-between">
          <h2>Sự kiện gần đây</h2>
          <Link className="qa-link" to="/admin/events">
            Xem tất cả <ChevronRight size={14} />
          </Link>
        </div>
        {data.recent.map((r) => (
          <Link className="qa-list" key={r.id} to={'/admin/events?q=' + r.id}>
            <div>
              <b>
                {r.name || 'Khách'} · {labels[r.category] ?? r.category}
              </b>
              <small>{games.find((g) => g.id === r.gameId)?.title}</small>
            </div>
            <small>{date(r.time)}</small>
          </Link>
        ))}
        {!data.recent.length && <p>Chưa ghi nhận sự kiện.</p>}
      </section>
    </>
  )
}
