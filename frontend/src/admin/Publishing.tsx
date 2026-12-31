import { useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import {
  ArchiveRestore,
  ArrowUpFromLine,
  Boxes,
  CloudUpload,
  HardDrive,
  Layers,
  Play,
  Undo2,
} from 'lucide-react'
import { upload } from './actions'
import { API_BASE } from '../lib/api'
import { type Dashboard, type Game, type Open, date, fmt, labels, useData } from './model'
import { Badge, Records } from './Records'
import { Dialog } from './Dialog'
import { Bars } from './Charts'

type Build = {
  id: string
  gameId: string
  title: string
  thumbnail: string
  version: string
  time: string
  size: number
  files: number
  notes: string
  active: boolean
}
const statuses = [
  'Published',
  'Draft',
  'Testing',
  'Ready',
  'Maintenance',
  'Unlisted',
  'Withdrawn',
  'Archived',
  'Processing',
  'Failed',
]
const image = (src: string) => (src.startsWith('/covers/') ? API_BASE + src : src)
const size = (n: number) =>
  n < 1024
    ? fmt(n) + ' B'
    : n < 1048576
      ? fmt(Math.ceil(n / 1024)) + ' KB'
      : (n / 1048576).toFixed(2) + ' MB'

function Preview({ id }: { id: string }) {
  const { data, error } = useData<string>('builds/' + id + '/preview', 0)
  return data ? (
    <iframe
      className="qa-preview"
      sandbox="allow-scripts allow-pointer-lock"
      title="Chơi thử"
      referrerPolicy="no-referrer"
      src={API_BASE + data}
    />
  ) : (
    <p>{error || 'Đang mở bản thử…'}</p>
  )
}

function BuildDetail({ build: b, open, close }: { build: Build; open: Open; close: () => void }) {
  const [preview, setPreview] = useState(false)
  return (
    <Dialog title={b.title + ' · ' + b.version} close={close}>
      <img className="qa-cover" src={image(b.thumbnail)} alt="" />
      <div className="qa-between">
        <Badge value={b.active ? 'Đang được chọn' : 'Có thể chuyển sang'} />
        <small>{date(b.time)}</small>
      </div>
      <dl>
        <div>
          <dt>Dung lượng</dt>
          <dd>{b.files ? size(b.size) + ' · ' + b.files + ' tệp' : 'Bản tích hợp'}</dd>
        </div>
        <div>
          <dt>Ghi chú</dt>
          <dd>{b.notes}</dd>
        </div>
        <div>
          <dt>Mã bản dựng</dt>
          <dd>{b.id}</dd>
        </div>
      </dl>
      <div className="qa-row qa-wrap">
        {!!b.files && (
          <button onClick={() => setPreview(true)}>
            <Play size={15} />
            Chơi thử
          </button>
        )}
        {!b.active && (
          <button
            className="primary"
            onClick={() =>
              open({
                title: 'Chuyển phiên bản',
                description:
                  b.title +
                  ' · ' +
                  b.version +
                  '. Nếu game đang phát hành, phiên bản này sẽ được dùng ngay. Trạng thái phát hành được giữ nguyên.',
                path: '/builds/' + b.id + '/activate',
                submit: 'Chọn phiên bản',
              })
            }
          >
            <Undo2 size={15} />
            Chọn bản này
          </button>
        )}
      </div>
      {preview && (
        <Dialog kind="wide" title="Chơi thử · Không ghi lượt chơi" close={() => setPreview(false)}>
          <Preview id={b.id} />
        </Dialog>
      )}
    </Dialog>
  )
}

export function RelatedGame({
  id,
  data,
  revision,
  open,
  close,
}: {
  id: string
  data: Dashboard
  revision: number
  open: Open
  close: () => void
}) {
  const { data: builds = [] } = useData<Build[]>('builds', revision)
  const g = data.games.find((game) => game.id === id)
  if (!g)
    return (
      <Dialog title="Game" close={close}>
        Không tìm thấy game.
      </Dialog>
    )
  return (
    <GameDetail
      g={g}
      data={data}
      builds={builds.filter((b) => b.gameId === id)}
      open={open}
      revision={revision}
      close={close}
    />
  )
}

function BuildList({ items, open }: { items: Build[]; open: Open }) {
  const [id, select] = useState('')
  const selected = items.find((b) => b.id === id)
  return (
    <>
      {items.map((b) => (
        <button className="qa-entry" key={b.id} onClick={() => select(b.id)}>
          <img src={image(b.thumbnail)} alt="" />
          <span>
            <b>
              {b.title} · {b.version}
            </b>
            <small>
              {date(b.time)} · {b.files ? size(b.size) : 'Tích hợp'}
            </small>
          </span>
          <Badge value={b.active ? 'Đang chọn' : 'Dự phòng'} />
        </button>
      ))}
      {!items.length && <p>Chưa có bản dựng tải lên.</p>}
      {selected && <BuildDetail build={selected} open={open} close={() => select('')} />}
    </>
  )
}

function GameDetail({
  g,
  data,
  builds,
  open,
  revision,
  close,
}: {
  g: Game
  data: Dashboard
  builds: Build[]
  open: Open
  revision: number
  close: () => void
}) {
  const [related, setRelated] = useState('')
  const selected = builds.find((b) => b.active)
  const withdrawn = g.publicationStatus === 'Withdrawn'
  const publish = (status: string) =>
    open({
      title: status === 'Withdrawn' ? 'Thu hồi game' : withdrawn ? 'Phát hành lại' : 'Phát hành game',
      description:
        g.title +
        ' · ' +
        g.version +
        (status === 'Withdrawn'
          ? ' sẽ bị gỡ khỏi kho và chặn lượt chơi mới. Giữ lại phiên bản, điểm và bản lưu.'
          : ' sẽ hiển thị trong kho người chơi.'),
      path: '/games/' + g.id + '/status',
      values: { status },
      danger: status === 'Withdrawn',
      submit: status === 'Withdrawn' ? 'Thu hồi' : 'Phát hành',
    })
  return (
    <Dialog kind="wide" title={g.title} close={close}>
      <div className="qa-game">
        <img src={image(g.thumbnail)} alt="" />
        <div className="qa-stack">
          <div className="qa-between">
            <b>
              {g.version} · {g.studio}
            </b>
            <Badge value={g.publicationStatus} />
          </div>
          <small>
            {g.id} · {g.genre} · {g.subtitle}
          </small>
          <div className="qa-row qa-wrap">
            {g.publicationStatus !== 'Published' && (
              <button className="primary" onClick={() => publish('Published')}>
                <ArchiveRestore size={16} />
                {withdrawn ? 'Phát hành lại' : 'Phát hành'}
              </button>
            )}
            {!withdrawn && (
              <button className="danger" onClick={() => publish('Withdrawn')}>
                Thu hồi game
              </button>
            )}
            <button onClick={() => open(upload(g))}>
              <CloudUpload size={16} />
              Tải bản mới
            </button>
            <button
              onClick={() =>
                open({
                  title: 'Cập nhật trạng thái',
                  description: g.title,
                  path: '/games/' + g.id + '/status',
                  fields: [
                    {
                      key: 'status',
                      label: 'Trạng thái',
                      initial: g.publicationStatus,
                      options: statuses.map((s) => [s, labels[s]]),
                    },
                  ],
                })
              }
            >
              Trạng thái
            </button>
            <button
              onClick={() =>
                open({
                  title: 'Sửa thông tin game',
                  description: g.id,
                  path: '/games/' + g.id,
                  values: { version: g.version },
                  fields: [
                    { key: 'title', label: 'Tên game', initial: g.title, max: 120 },
                    { key: 'studio', label: 'Studio', initial: g.studio, max: 80 },
                    {
                      key: 'subtitle',
                      label: 'Giới thiệu',
                      initial: g.subtitle,
                      max: 200,
                      optional: true,
                    },
                    ...(!selected
                      ? [{ key: 'version', label: 'Phiên bản', initial: g.version, max: 24 }]
                      : []),
                  ],
                })
              }
            >
              Chỉnh sửa
            </button>
          </div>
        </div>
      </div>
      <div className="qa-row qa-wrap">
        {(
          [
            ['history', 'Lượt chơi', g.plays],
            ['history', 'Người chơi', g.players],
            ['favorites', 'Yêu thích', g.favorites],
            ['saves', 'Bản lưu', g.saves],
            ['reports', 'Phản hồi', g.reports],
            ['events', 'Hoạt động', ''],
            ['audit', 'Nhật ký', ''],
          ] as const
        ).map(([path, title, n]) => (
          <button key={title} onClick={() => setRelated(path)}>
            {title} <b>{n}</b>
          </button>
        ))}
      </div>
      <h2>Phiên bản và khôi phục</h2>
      <BuildList items={builds} open={open} />
      {related && (
        <Dialog kind="wide" title={g.title + ' · Dữ liệu liên quan'} close={() => setRelated('')}>
          <Records
            scope={(related === 'audit' ? 'q=' : 'game=') + g.id}
            kind={related}
            data={data}
            open={open}
            revision={revision}
          />
        </Dialog>
      )}
    </Dialog>
  )
}

export function Publishing({
  kind,
  data,
  open,
  id,
  revision,
}: {
  kind: string
  data: Dashboard
  open: Open
  id?: string
  revision: number
}) {
  const { data: builds = [], error, loading } = useData<Build[]>('builds', revision)
  const [current, select] = useState(id)
  const [search, setSearch] = useState('')
  const [params] = useSearchParams()
  const [status, setStatus] = useState(params.get('status') || '')
  const selected = data.games.find((g) => g.id === current)
  const match = (s: string) => s.toLowerCase().includes(search.trim().toLowerCase())
  const games = data.games.filter(
    (g) =>
      match(g.id + ' ' + g.title + ' ' + g.studio) &&
      (kind === 'withdrawn'
        ? g.publicationStatus === 'Withdrawn'
        : kind === 'drafts'
          ? ['Draft', 'Ready', 'Processing', 'Testing', 'Failed'].includes(g.publicationStatus)
          : !status || g.publicationStatus === status),
  )
  const list = builds.filter((b) => match(b.title + ' ' + b.version + ' ' + b.gameId))
  const total = list.reduce((sum, b) => sum + b.size, 0)
  const stats = [
    ['Bản dựng', list.length, Layers],
    ['Tệp game', list.reduce((s, b) => s + b.files, 0), Boxes],
    ['Dữ liệu', size(total), HardDrive],
  ] as const
  return (
    <>
      <div className="qa-between">
        <div className="qa-row qa-wrap">
          <input
            aria-label="Tìm game"
            type="search"
            placeholder="Tìm game, mã…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {kind === 'games' && (
            <select aria-label="Lọc phát hành" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Mọi trạng thái</option>
              {statuses.map((s) => (
                <option value={s} key={s}>
                  {labels[s]}
                </option>
              ))}
            </select>
          )}
        </div>
        <button className="primary" onClick={() => open(upload())}>
          <ArrowUpFromLine size={16} />
          Tải game lên
        </button>
      </div>
      {error && <p className="qa-error">{error}</p>}
      {kind === 'storage' || kind === 'builds' ? (
        <>
          <div className="qa-stats">
            {stats.map(([label, n, Icon]) => (
              <section className="qa-panel" key={label}>
                <div className="qa-row">
                  <Icon size={16} />
                  {label}
                </div>
                <strong>{n}</strong>
              </section>
            ))}
          </div>
          {kind === 'storage' && (
            <section className="qa-panel">
              <h2>Dung lượng theo game (KB)</h2>
              <Bars
                bars={games.map((g) => [
                  g.title,
                  Math.ceil(list.filter((b) => b.gameId === g.id).reduce((s, b) => s + b.size, 0) / 1024),
                ])}
              />
            </section>
          )}
          <section className="qa-panel">
            <h2>Lịch sử bản dựng</h2>
            {loading && !builds.length ? <p>Đang tải…</p> : <BuildList items={list} open={open} />}
          </section>
        </>
      ) : (
        <>
          <section className="qa-panel">
            {games.map((g) => (
              <button key={g.id} onClick={() => select(g.id)} className="qa-entry">
                <img src={image(g.thumbnail)} alt="" />
                <span>
                  <b>{g.title}</b>
                  <small>
                    {g.version} · {g.studio} · {fmt(g.plays)} lượt chơi
                  </small>
                </span>
                <Badge value={g.publicationStatus} />
              </button>
            ))}
            {!games.length && <div className="qa-empty">Không có game phù hợp.</div>}
          </section>
          <section className="qa-panel">
            <h2>Lượt chơi tích lũy</h2>
            <Bars bars={games.map((g) => [g.title, g.plays])} />
          </section>
        </>
      )}
      {selected && (
        <GameDetail
          g={selected}
          data={data}
          builds={builds.filter((b) => b.gameId === selected.id)}
          open={open}
          revision={revision}
          close={() => select(undefined)}
        />
      )}
    </>
  )
}
