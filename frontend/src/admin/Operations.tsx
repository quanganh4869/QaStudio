import { useState } from 'react'
import { Bars, Donut } from './Charts'
import { Dialog } from './Dialog'
import { date, useData, type Dashboard, type Open } from './model'

const settings: Record<string, string[]> = {
  maintenance_mode: [
    'Bảo trì kho game',
    'Tạm đóng kho game, lượt chơi mới và đồng bộ tiến độ. Vẫn cho phép đăng nhập và quản trị.',
  ],
  enable_cloud_saves: [
    'Bản lưu đám mây',
    'Cho phép đọc và ghi các ô lưu qua API. Tắt tính năng vẫn giữ lại các bản lưu.',
  ],
  enable_hover_preview: ['Xem trước game', 'Hiện video xem trước khi trỏ chuột vào thẻ game.'],
  enable_reports: ['Tiếp nhận phản hồi', 'Nhận ý kiến và báo lỗi từ người chơi và khách.'],
}
export function Settings({ data, open }: { data: Dashboard; open: Open }) {
  return (
    <section className="qa-panel">
      <h2>Tính năng toàn hệ thống</h2>
      {data.flags.map((f) => {
        const [title, desc] = settings[f.key] ?? [f.key, f.description]
        return (
          <div key={f.key} className="qa-setting qa-between">
            <div>
              <b>{title}</b>
              <p>{desc}</p>
              <small>
                {f.key} · {date(f.updatedAt)}
              </small>
            </div>
            <button
              role="switch"
              aria-checked={f.enabled}
              aria-label={title}
              onClick={() =>
                open({
                  title: (f.enabled ? 'Tắt ' : 'Bật ') + title.toLowerCase(),
                  description: desc,
                  path: '/flags/' + f.key,
                  values: { enabled: !f.enabled },
                  danger: f.enabled || f.key === 'maintenance_mode',
                })
              }
            >
              {f.enabled ? 'Đang bật' : 'Đang tắt'}
              <i />
            </button>
          </div>
        )
      })}
    </section>
  )
}

type Hit = { id: string; time: string; method: string; path: string; status: number; ms: number }
export function Traffic({ revision, failures }: { revision: number; failures: boolean }) {
  const [hit, setHit] = useState<Hit>()
  const [errors, setErrors] = useState(failures)
  const [q, setQ] = useState('')
  const [count, setCount] = useState(25)
  const { data, error } = useData<Hit[]>('traffic', revision)
  if (!data) return <p>{error || 'Đang tải…'}</p>
  const list = data.filter(
    (h) =>
      (!errors || h.status >= 400) &&
      [h.path, h.method, h.id, String(h.status)].join(' ').toLowerCase().includes(q.toLowerCase()),
  )
  function groupBy(key: (hit: Hit) => string) {
    const groups: Record<string, Hit[]> = {}
    for (const hit of list) (groups[key(hit)] ??= []).push(hit)
    return groups
  }
  const grouped = groupBy((h) => Math.floor(h.status / 100) + 'xx')
  const slow = Object.entries(groupBy((h) => h.method + ' ' + h.path))
    .map(([key, rows]): [string, number] => [
      key,
      Math.round(rows.reduce((sum, h) => sum + h.ms, 0) / rows.length),
    ])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
  return (
    <>
      <p>
        Tối đa 500 yêu cầu gần đây của tiến trình API hiện tại. Dữ liệu được đặt lại khi khởi động lại.
      </p>
      <div className="qa-halves">
        <section className="qa-panel">
          <h2>Mã phản hồi HTTP</h2>
          <Donut bars={Object.entries(grouped).map(([k, v]) => [k, v.length])} title="Yêu cầu" />
        </section>
        <section className="qa-panel">
          <h2>Thời gian trung bình cao nhất (ms)</h2>
          <Bars bars={slow} />
        </section>
      </div>
      <section className="qa-panel qa-table-panel">
        <div className="qa-row qa-tools qa-wrap">
          <input
            type="search"
            aria-label="Tìm yêu cầu"
            placeholder="Tìm API, mã lỗi, ID…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {!failures && (
            <button className={errors ? 'primary' : ''} onClick={() => setErrors(!errors)}>
              Chỉ lỗi 4xx / 5xx
            </button>
          )}
          <small>{list.length} yêu cầu</small>
        </div>
        <div className="qa-scroll">
          <table>
            <thead>
              <tr>
                {['Thời gian', 'Phương thức', 'Đường dẫn', 'HTTP', 'ms', 'Mã yêu cầu'].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.slice(0, count).map((h, i) => (
                <tr
                  key={i}
                  tabIndex={0}
                  onClick={() => setHit(h)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setHit(h)
                  }}
                >
                  <td>{date(h.time)}</td>
                  <td>{h.method}</td>
                  <td title={h.path}>{h.path}</td>
                  <td>
                    <span className={'qa-badge ' + (h.status >= 400 ? 'bad' : 'good')}>{h.status}</span>
                  </td>
                  <td>{h.ms}</td>
                  <td title={h.id}>{h.id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.length && <div className="qa-empty">Không có yêu cầu phù hợp.</div>}
        {hit && (
          <Dialog title={hit.method + ' · ' + hit.status} close={() => setHit(undefined)}>
            <b>{hit.path}</b>
            <p>
              {date(hit.time)} · {hit.ms} ms
            </p>
            <p>Mã yêu cầu · {hit.id}</p>
          </Dialog>
        )}
        {list.length > count && (
          <div className="qa-tools">
            <button onClick={() => setCount(count + 50)}>Xem thêm</button>
          </div>
        )}
      </section>
    </>
  )
}
