import { lazy, Suspense, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Download, Search } from 'lucide-react'
import { Bars } from './Charts'
import {
  columns,
  date,
  fmt,
  groupTitle,
  labels,
  links,
  useData,
  type Dashboard,
  type Open,
  type RecordsData,
  type Row,
} from './model'
import { Dialog } from './Dialog'

const RelatedGame = lazy(async () => ({ default: (await import('./Publishing')).RelatedGame }))

function exportCsv(kind: string, rows: Row[]) {
  const keys = Object.keys(rows[0])
  const quote = (value: unknown) => {
    let text = String(value ?? '')
    if (/^\s*[=+@-]/.test(text)) text = "'" + text
    return '"' + text.replaceAll('"', '""') + '"'
  }
  const csv = [keys, ...rows.map((r) => keys.map((k) => r[k]))]
    .map((row) => row.map(quote).join(','))
    .join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'qastudio-' + kind + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Badge({ value }: { value: string }) {
  const good = ['live', 'Published', 'active', 'confirmed', 'Resolved', 'admin'].includes(value)
  const bad = [
    'Withdrawn',
    'stopped',
    'locked',
    'revoked',
    'suspended',
    'Failed',
    'Maintenance',
    'New',
  ].includes(value)
  return (
    <span className={'qa-badge ' + (good ? 'good' : bad ? 'bad' : '')}>{labels[value] ?? value}</span>
  )
}

function Actions({
  kind,
  row,
  data,
  open,
  related,
}: {
  kind: string
  row: Row
  data: Dashboard
  open: Open
  related: (key: string, params: string) => void
}) {
  const { id, userId, category } = row
  const self = data.me === userId
  const name = row.name || 'Khách'
  const suspended = category === 'suspended'
  const userPath = '/users/' + userId
  const restricted = kind === 'restrictions'
  return (
    <>
      <div className="qa-row qa-wrap">
        {(kind === 'users' || (kind === 'bans' && suspended)) && (
          <>
            {!self && (
              <button
                className={suspended ? 'primary' : 'danger'}
                onClick={() =>
                  open({
                    title: suspended ? 'Gỡ ban người chơi' : 'Ban người chơi',
                    submit: suspended ? 'Gỡ ban' : 'Ban người chơi',
                    fields: suspended
                      ? []
                      : [
                          {
                            key: 'hours',
                            label: 'Thời hạn cấm đăng nhập',
                            initial: '24',
                            optional: true,
                            options: [
                              ['1', '1 giờ'],
                              ['24', '1 ngày'],
                              ['72', '3 ngày'],
                              ['168', '7 ngày'],
                              ['720', '30 ngày'],
                              ['', 'Vĩnh viễn đến khi gỡ ban'],
                            ],
                          },
                        ],
                    description: name + (suspended ? '' : ' · Thu hồi mọi phiên đang hoạt động.'),
                    path: userPath + '/suspend',
                    post: true,
                    danger: !suspended,
                    values: { suspended: !suspended },
                  })
                }
              >
                {suspended ? 'Gỡ ban' : 'Ban người chơi'}
              </button>
            )}
            {Number(row.sessions) > (self ? 1 : 0) && (
              <button
                onClick={() =>
                  open({
                    title: 'Thu hồi các phiên',
                    description: name + ' · Giữ lại phiên quản trị hiện tại.',
                    path: userPath + '/revoke',
                    post: true,
                    danger: true,
                  })
                }
              >
                Thu hồi các phiên
              </button>
            )}
            <button
              onClick={() =>
                open({
                  title: 'Thêm ghi chú',
                  description: name + ' · Lưu trong nhật ký admin.',
                  path: userPath + '/notes',
                  post: true,
                })
              }
            >
              Ghi chú
            </button>
          </>
        )}
        {kind === 'sessions' &&
          category === 'active' &&
          (id === data.session ? (
            <Badge value="Phiên hiện tại" />
          ) : (
            <button
              className="danger"
              onClick={() =>
                open({
                  title: 'Thu hồi phiên',
                  description: name + ' · ' + id,
                  path: '/sessions/' + id + '/revoke',
                  post: true,
                  danger: true,
                })
              }
            >
              Thu hồi phiên
            </button>
          ))}
        {kind === 'saves' && (
          <button
            className="primary"
            onClick={() =>
              open({
                title: row.access === 'locked' ? 'Mở ghi ô lưu' : 'Bảo vệ ô lưu khỏi ghi đè',
                description: name + ' · ' + row.gameId + ' · ' + row.slot,
                path: '/saves/' + id + '/lock',
                values: { enabled: row.access !== 'locked' },
              })
            }
          >
            {row.access === 'locked' ? 'Mở ghi ô lưu' : 'Khóa ghi ô lưu'}
          </button>
        )}
        {kind === 'characters' && (
          <button
            className="primary"
            onClick={() =>
              open({
                title: 'Đổi tên nhân vật',
                description: name,
                path: '/characters/' + id,
                fields: [{ key: 'name', label: 'Tên nhân vật', initial: String(row.character), max: 40 }],
              })
            }
          >
            Đổi tên nhân vật
          </button>
        )}
        {kind === 'reports' &&
          ['New', 'Triaging', 'Resolved']
            .filter((s) => s !== category)
            .map((status) => (
              <button
                key={status}
                className={status === 'Resolved' ? 'primary' : ''}
                onClick={() =>
                  open({
                    title: 'Chuyển sang ' + labels[status].toLowerCase(),
                    description: String(row.message),
                    path: '/reports/' + id,
                    values: { status },
                  })
                }
              >
                {status === 'New' ? 'Mở lại' : status === 'Resolved' ? 'Giải quyết' : 'Tiếp nhận'}
              </button>
            ))}
        {userId &&
          !self &&
          (kind === 'users' || restricted || kind === 'history' || kind === 'saves') && (
            <button
              onClick={() =>
                open({
                  title: restricted ? 'Gỡ hạn chế' : 'Hạn chế theo game',
                  description: name + ' · ' + (row.gameId || 'Chỉ áp dụng cho game được chọn.'),
                  path: userPath + '/games/' + (row.gameId || '{game}'),
                  values: { enabled: !restricted },
                  danger: !restricted,
                  fields: row.gameId
                    ? []
                    : [{ key: 'game', label: 'Game', options: data.games.map((g) => [g.id, g.title]) }],
                })
              }
            >
              {restricted ? 'Gỡ hạn chế' : 'Hạn chế theo game'}
            </button>
          )}
      </div>
      <div className="qa-row qa-wrap qa-related">
        {userId &&
          links
            .filter(([key]) => key !== kind && columns[key] && key !== 'audit')
            .map(([key, text]) => (
              <button key={key} onClick={() => related(key, 'user=' + userId)}>
                {key === 'bans' ? 'Lịch sử ban' : text}
              </button>
            ))}
        <button
          onClick={() =>
            related('audit', 'q=' + encodeURIComponent(kind === 'bans' ? (userId ?? id) : id))
          }
        >
          Nhật ký liên quan
        </button>
        {row.gameId && <button onClick={() => related('games', String(row.gameId))}>Mở game</button>}
      </div>
    </>
  )
}

export function Records({
  kind,
  data,
  open,
  revision,
  initialId,
  scope,
}: {
  kind: string
  data: Dashboard
  open: Open
  revision: number
  initialId?: string
  scope?: string
}) {
  const [url, setUrl] = useSearchParams()
  const [nested, setNested] = useState(new URLSearchParams(scope))
  const params = scope === undefined ? url : nested
  const setParams = (next: URLSearchParams) => {
    if (scope === undefined) setUrl(next)
    else setNested(next)
  }
  const navigate = useNavigate()
  const [related, setRelated] = useState<{ key: string; params: string }>()
  const [selectedId, setSelectedId] = useState(initialId)
  const query = params.get('q') || ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const category = params.get('category') || ''
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }
  const { data: result, error } = useData<RecordsData>(
    'records/' + kind + '?' + (initialId ? 'user=' + encodeURIComponent(initialId) : params.toString()),
    revision,
  )
  const game = (key: string) => data.games.find((g) => g.id === key)?.title ?? labels[key] ?? key
  const header = (key: string) =>
    key === 'category'
      ? groupTitle(kind)
      : key === 'time' && kind === 'users'
        ? 'Đăng ký'
        : (labels[key] ?? key)
  const display = (row: Row, key: string) => {
    const v = row[key]
    if (!v && v !== 0) return key === 'name' ? 'Khách' : '—'
    if (typeof v === 'number') return fmt(v)
    if (['time', 'lastActivity', 'lastLogin', 'expires', 'updated'].includes(key)) return date(v)
    if (key === 'gameId') return game(v)
    if (key === 'category' || key === 'role' || key === 'access')
      return <Badge value={data.games.find((g) => g.id === v)?.title ?? v} />
    if (key === 'action')
      return (
        labels[v] ??
        v
          .split('.')
          .map((part) => labels[part] ?? part)
          .join(' → ')
      )
    return ['topic', 'provider', 'result'].includes(key) ? (labels[v] ?? v) : v
  }
  const bars = Object.entries(result?.groups ?? {}).sort((a, b) => b[1] - a[1])
  const total = bars.reduce((sum, [, n]) => sum + n, 0)
  const items = result?.items ?? []
  const selected = items.find((r) => r.id === selectedId)
  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / 15))
  return (
    <>
      {kind === 'bans' && (
        <div className="qa-between">
          <p>Ban sẽ thu hồi mọi phiên. Khi hết hạn, người chơi có thể đăng nhập lại.</p>
          <button
            className="primary"
            onClick={() => setRelated({ key: 'users', params: 'category=active' })}
          >
            Chọn người chơi để ban
          </button>
        </div>
      )}
      <div className="qa-panel qa-summary">
        <div>
          <small>Phân bố theo {groupTitle(kind).toLowerCase()}</small>
          <strong>{fmt(total)}</strong>
          <small>bản ghi</small>
        </div>
        <Bars bars={bars.map(([key, n]) => [game(key), n])} />
      </div>
      <section className="qa-panel qa-table-panel">
        <div className="qa-row qa-wrap qa-tools">
          <form
            key={query}
            className="qa-search"
            onSubmit={(e) => {
              e.preventDefault()
              update('q', String(new FormData(e.currentTarget).get('q')).trim())
            }}
          >
            <input
              name="q"
              type="search"
              maxLength={120}
              defaultValue={query}
              aria-label="Tìm kiếm"
              placeholder="Tìm theo tên, mã, nội dung…"
            />
            <button aria-label="Tìm">
              <Search size={17} />
            </button>
          </form>
          <select
            aria-label="Lọc nhóm"
            value={category}
            onChange={(e) => update('category', e.target.value)}
          >
            <option value="">Tất cả · {groupTitle(kind)}</option>
            {Array.from(new Set([...bars.map((b) => b[0]), category]))
              .filter(Boolean)
              .map((key) => (
                <option key={key} value={key}>
                  {game(key)}
                </option>
              ))}
          </select>
          <select
            aria-label="Thời gian"
            value={params.get('days') || ''}
            onChange={(e) => update('days', e.target.value)}
          >
            <option value="">Mọi thời điểm</option>
            {[1, 7, 30, 90].map((d) => (
              <option value={d} key={d}>
                {d} ngày qua
              </option>
            ))}
          </select>
          <button disabled={!items.length} onClick={() => exportCsv(kind, items)}>
            <Download size={16} /> CSV trang này
          </button>
          {params.size > 0 && (
            <button onClick={() => setParams(new URLSearchParams(scope))}>Xóa bộ lọc</button>
          )}
        </div>
        {(params.get('user') || params.get('game') || query) && (
          <p className="qa-filter">
            Đang lọc · {[params.get('user'), params.get('game'), query].filter(Boolean).join(' · ')}
          </p>
        )}
        <div className="qa-scroll">
          <table>
            <thead>
              <tr>
                {columns[kind].map((k) => (
                  <th key={k}>{header(k)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr
                  key={r.id}
                  tabIndex={0}
                  aria-label={'Mở ' + (r.name ?? r.id)}
                  onClick={() => setSelectedId(r.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSelectedId(r.id)
                    }
                  }}
                >
                  {columns[kind].map((k) => (
                    <td key={k}>
                      {display(r, k)}
                      {k === 'name' && <small>{r.email ?? r.userId}</small>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!items.length && (
          <div className="qa-empty">{error || (result ? 'Không có bản ghi phù hợp' : 'Đang tải…')}</div>
        )}
        <div className="qa-between qa-tools">
          <small>
            {result?.total ?? 0} bản ghi · Trang {page} / {pages}
          </small>
          <div className="qa-row">
            <button
              aria-label="Trang trước"
              disabled={page <= 1}
              onClick={() => update('page', String(page - 1))}
            >
              <ChevronLeft size={15} />
            </button>
            <button
              aria-label="Trang sau"
              disabled={page >= pages}
              onClick={() => update('page', String(page + 1))}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>
      {selected && (
        <Dialog
          title={links.find((l) => l[0] === kind)?.[1] || 'Chi tiết'}
          close={() => {
            setSelectedId(undefined)
            if (initialId) navigate('/admin/users', { replace: true })
          }}
        >
          <div className="qa-identity">
            <span>{(selected.name || 'K')[0].toUpperCase()}</span>
            <div>
              <b>{selected.name || 'Khách'}</b>
              <small>{selected.email || selected.userId}</small>
            </div>
            <Badge value={selected.category} />
          </div>
          <Actions
            kind={kind}
            row={selected}
            data={data}
            open={open}
            related={(key, params) => setRelated({ key, params })}
          />
          <dl>
            {Object.keys(selected)
              .filter(
                (k) =>
                  k !== 'name' &&
                  k !== 'email' &&
                  k !== 'category' &&
                  !(k === 'userId' && selected.userId === selected.id),
              )
              .map((k) => (
                <div key={k}>
                  <dt>{header(k)}</dt>
                  <dd>{display(selected, k)}</dd>
                </div>
              ))}
          </dl>
        </Dialog>
      )}
      {related?.key === 'games' ? (
        <Suspense fallback={null}>
          <RelatedGame
            id={related.params}
            data={data}
            revision={revision}
            open={open}
            close={() => setRelated(undefined)}
          />
        </Suspense>
      ) : (
        related && (
          <Dialog
            kind="wide"
            title={links.find((l) => l[0] === related.key)?.[1] ?? 'Liên quan'}
            close={() => setRelated(undefined)}
          >
            <Records
              kind={related.key}
              scope={related.params}
              data={data}
              revision={revision}
              open={open}
            />
          </Dialog>
        )
      )}
    </>
  )
}
