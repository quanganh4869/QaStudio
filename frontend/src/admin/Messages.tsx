import { useState } from 'react'
import { BellRing, CalendarClock, Megaphone, Plus } from 'lucide-react'
import type { Broadcast } from '../components/layout/Broadcasts'
import { date, labels, useData, type Open } from './model'
import { Badge } from './Records'
import { Dialog } from './Dialog'
import { Bars } from './Charts'

import { compose } from './actions'

export function Messages({
  scheduled,
  open,
  revision,
}: {
  scheduled: boolean
  open: Open
  revision: number
}) {
  const { data: list = [], error, loading } = useData<Broadcast[]>('broadcasts', revision)
  const [id, select] = useState('')
  const [q, setQ] = useState('')
  const [state, setState] = useState(scheduled ? 'scheduled' : '')
  const items = list.filter(
    (m) =>
      (!state || m.state === state) &&
      (m.title + ' ' + m.message).toLowerCase().includes(q.trim().toLowerCase()),
  )
  if (scheduled) items.sort((a, b) => Date.parse(a.starts) - Date.parse(b.starts))
  const m = list.find((v) => v.id === id)
  const states = ['live', 'scheduled', 'expired', 'stopped']
  return (
    <>
      <div className="qa-between">
        <div className="qa-row qa-wrap">
          <input
            aria-label="Tìm thông báo"
            type="search"
            placeholder="Tìm thông báo…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select aria-label="Trạng thái" value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">Tất cả</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {labels[s]}
              </option>
            ))}
          </select>
        </div>
        <button className="primary" onClick={() => open(compose())}>
          <Plus size={17} />
          Tạo thông báo
        </button>
      </div>
      {error && <div className="qa-error">{error}</div>}
      <section className="qa-panel qa-summary">
        <div>
          <small>Toàn server</small>
          <strong>{list.length}</strong>
          <small>thông báo</small>
        </div>
        <Bars bars={states.map((s) => [labels[s], list.filter((m) => m.state === s).length])} />
      </section>
      <section className="qa-panel">
        {items.map((msg) => (
          <button className="qa-entry" key={msg.id} onClick={() => select(msg.id)}>
            <span className={'qa-level ' + msg.level}>
              {msg.state === 'live' ? <BellRing size={19} /> : <CalendarClock size={19} />}
            </span>
            <span>
              <b>{msg.title}</b>
              <small>
                {date(msg.starts)} → {date(msg.ends)}
              </small>
            </span>
            <Badge value={msg.state} />
          </button>
        ))}
        {!items.length && (
          <div className="qa-empty">
            <Megaphone />
            {loading
              ? 'Đang tải…'
              : scheduled
                ? 'Không có thông báo chờ phát.'
                : 'Chưa có thông báo phù hợp.'}
          </div>
        )}
      </section>
      {m && (
        <Dialog title="Nội dung thông báo" close={() => select('')}>
          <div className={'qa-message ' + m.level}>
            <b>{m.title}</b>
            <p>{m.message}</p>
          </div>
          <div className="qa-between">
            <Badge value={m.state} />
            <small>
              {date(m.starts)} → {date(m.ends)}
            </small>
          </div>
          <div className="qa-row qa-wrap">
            {['scheduled', 'live'].includes(m.state) && (
              <>
                <button className="primary" onClick={() => open(compose(m))}>
                  Chỉnh sửa
                </button>
                <button
                  className="danger"
                  onClick={() =>
                    open({
                      title: 'Dừng thông báo',
                      description: m.title,
                      path: '/broadcasts/' + m.id + '/stop',
                      danger: true,
                      submit: 'Dừng phát',
                    })
                  }
                >
                  Dừng phát
                </button>
              </>
            )}
            <button onClick={() => open(compose(m, true))}>Tạo bản sao</button>
          </div>
        </Dialog>
      )}
    </>
  )
}
