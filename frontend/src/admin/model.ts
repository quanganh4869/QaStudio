import { useEffect, useState } from 'react'
import {
  Activity,
  ArchiveRestore,
  CalendarClock,
  Layers,
  Megaphone,
  PackageOpen,
  HardDrive,
  UserRoundX,
  CircleAlert,
  BookOpenCheck,
  Boxes,
  ChartNoAxesCombined,
  Cloud,
  Gamepad2,
  Heart,
  LayoutDashboard,
  MessagesSquare,
  MonitorSmartphone,
  ScrollText,
  ShieldBan,
  SlidersHorizontal,
  UsersRound,
  VenetianMask,
} from 'lucide-react'
import { ApiError, apiRequest } from '../lib/api'

export const groups = [
  {
    name: 'Theo dõi',
    links: [
      ['overview', 'Tổng quan', LayoutDashboard],
      ['events', 'Hoạt động', Activity],
      ['analytics', 'Phân tích', ChartNoAxesCombined],
    ],
  },
  {
    name: 'Cộng đồng',
    links: [
      ['users', 'Tài khoản', UsersRound],
      ['bans', 'Ban người chơi', UserRoundX],
      ['characters', 'Nhân vật', VenetianMask],
      ['sessions', 'Phiên đăng nhập', MonitorSmartphone],
      ['reports', 'Phản hồi', MessagesSquare],
    ],
  },
  {
    name: 'Truyền thông',
    links: [
      ['broadcasts', 'Thông báo toàn server', Megaphone],
      ['schedule', 'Lịch phát thông báo', CalendarClock],
    ],
  },
  {
    name: 'Phát hành',
    links: [
      ['games', 'Kho game', Gamepad2],
      ['builds', 'Bản dựng', Layers],
      ['drafts', 'Chờ phát hành', PackageOpen],
      ['withdrawn', 'Đã thu hồi', ArchiveRestore],
    ],
  },
  {
    name: 'Dữ liệu game',
    links: [
      ['history', 'Hồ sơ chơi', BookOpenCheck],
      ['favorites', 'Yêu thích', Heart],
      ['saves', 'Bản lưu', Cloud],
      ['restrictions', 'Hạn chế', ShieldBan],
    ],
  },
  {
    name: 'Hệ thống',
    links: [
      ['traffic', 'Giám sát API', Boxes],
      ['errors', 'Lỗi API', CircleAlert],
      ['storage', 'Dung lượng game', HardDrive],
      ['audit', 'Nhật ký admin', ScrollText],
      ['flags', 'Cấu hình', SlidersHorizontal],
    ],
  },
] as const
export const links = groups.flatMap((g) => [...g.links])
export const route = (key: string) => (key === 'overview' ? '/admin' : '/admin/' + key)
export const aliases: Record<string, string> = {
  live: 'events',
  logs: 'audit',
  rbac: 'audit',
  cms: 'reports',
  ops: 'flags',
  security: 'restrictions',
  api: 'traffic',
  infrastructure: 'traffic',
  'ip-center': 'sessions',
}
export const labels: Record<string, string> = Object.assign(Object.create(null), {
  id: 'Mã',
  userId: 'Mã tài khoản',
  name: 'Tài khoản',
  email: 'Email',
  time: 'Thời gian',
  category: 'Trạng thái',
  provider: 'Đăng nhập',
  role: 'Vai trò',
  level: 'Cấp',
  xp: 'XP (%)',
  sessions: 'Phiên hiệu lực',
  lastLogin: 'Đăng nhập cuối',
  ip: 'IP đã che',
  device: 'Thiết bị',
  expires: 'Hết hạn',
  lastActivity: 'Cập nhật phiên',
  character: 'Nhân vật',
  outfit: 'Trang phục',
  hair: 'Kiểu tóc',
  accessory: 'Phụ kiện',
  body: 'Dáng người',
  gameId: 'Game',
  plays: 'Lượt chơi',
  score: 'Điểm cao nhất',
  slot: 'Ô lưu',
  version: 'Phiên bản',
  schema: 'Cấu trúc',
  size: 'Ký tự',
  checksum: 'Checksum',
  access: 'Quyền ghi',
  locked: 'Chỉ đọc',
  writable: 'Cho phép ghi',
  'saves.lock': 'Khóa ghi ô lưu',
  'saves.unlock': 'Mở ghi ô lưu',
  topic: 'Chủ đề',
  message: 'Nội dung',
  updated: 'Cập nhật',
  action: 'Sự kiện',
  target: 'Đối tượng',
  reason: 'Lý do / ghi chú',
  requestId: 'Mã yêu cầu',
  result: 'Kết quả',
  active: 'Hoạt động',
  revoked: 'Đã thu hồi',
  expired: 'Hết hạn',
  suspended: 'Đã khóa',
  pending: 'Chưa xác nhận',
  confirmed: 'Đã xác nhận',
  admin: 'Admin',
  user: 'User',
  login: 'Đăng nhập',
  logout: 'Đăng xuất',
  register: 'Đăng ký',
  favorite: 'Yêu thích',
  unfavorite: 'Bỏ yêu thích',
  save: 'Lưu game',
  play: 'Chơi game',
  report: 'Phản hồi',
  New: 'Mới',
  Triaging: 'Đang xử lý',
  Resolved: 'Đã giải quyết',
  Published: 'Đã phát hành',
  Maintenance: 'Bảo trì',
  Archived: 'Lưu trữ',
  Draft: 'Bản nháp',
  Unlisted: 'Đã ẩn',
  Testing: 'Kiểm thử',
  Ready: 'Sẵn sàng',
  Failed: 'Thất bại',
  Processing: 'Đang xử lý',
  studio: 'Studio',
  bug: 'Báo lỗi',
  idea: 'Ý tưởng',
  game: 'Game',
  feature_flag: 'Cấu hình',
  restriction: 'Hạn chế',
  session: 'Phiên',
  success: 'Thành công',
  password: 'Mật khẩu',
  google: 'Google',
  'users.suspend': 'Khóa tài khoản',
  'users.restore': 'Mở khóa',
  'users.note': 'Ghi chú',
  'characters.rename': 'Đổi tên nhân vật',
  'games.restrict': 'Hạn chế game',
  'games.unrestrict': 'Gỡ hạn chế',
  'sessions.revoke': 'Thu hồi phiên',
  'sessions.revoke_all': 'Thu hồi các phiên',
  'flags.enable': 'Bật tính năng',
  'flags.disable': 'Tắt tính năng',
  Withdrawn: 'Đã thu hồi',
  lifted: 'Đã gỡ ban',
  liftedAt: 'Gỡ ban lúc',
  broadcast: 'Thông báo',
  games: 'Game',
  'broadcast.send': 'Phát thông báo',
  'broadcast.edit': 'Sửa thông báo',
  'broadcast.stop': 'Dừng phát',
  'games.upload': 'Tải bản dựng',
  activate: 'Chọn phiên bản',
  scheduled: 'Đã lên lịch',
  live: 'Đang phát',
  stopped: 'Đã dừng',
  info: 'Thông tin',
  warning: 'Cảnh báo',
  critical: 'Khẩn cấp',
  'games.edit': 'Sửa thông tin game',
})
export const columns: Record<string, string[]> = {
  bans: ['name', 'category', 'reason', 'time', 'expires'],
  users: ['name', 'role', 'category', 'sessions', 'level', 'lastLogin'],
  sessions: ['name', 'ip', 'device', 'category', 'expires'],
  characters: ['character', 'name', 'outfit', 'category', 'time'],
  history: ['name', 'gameId', 'plays', 'score', 'time'],
  favorites: ['name', 'gameId', 'time'],
  restrictions: ['name', 'gameId', 'time'],
  saves: ['name', 'gameId', 'slot', 'version', 'access', 'time'],
  reports: ['topic', 'message', 'name', 'category', 'time'],
  events: ['category', 'name', 'gameId', 'time'],
  audit: ['action', 'name', 'target', 'reason', 'time'],
}
export const groupTitle = (key: string) =>
  key === 'events'
    ? 'Sự kiện'
    : key === 'audit'
      ? 'Loại đối tượng'
      : ['users', 'sessions', 'characters', 'reports', 'bans'].includes(key)
        ? 'Trạng thái'
        : 'Game'
export const fmt = (n: number) => n.toLocaleString('vi-VN')
export function date(value: string) {
  const d = new Date(/[Z+]/.test(value) ? value : value + 'Z')
  return d.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
}
export type Row = {
  id: string
  userId: string | null
  name: string | null
  time: string
  category: string
  [key: string]: string | number | null
}
export interface RecordsData {
  items: Row[]
  groups: Record<string, number>
  total: number
}
export interface Game {
  id: string
  title: string
  studio: string
  version: string
  genre: string
  subtitle: string
  runtimeUrl: string | null
  updatedAt: string
  publicationStatus: string
  thumbnail: string
  plays: number
  favorites: number
  players: number
  saves: number
  reports: number
}
export type Metric = 'users' | 'sessions' | 'plays' | 'reports' | 'audit'
export type Point = { date: string } & Partial<Record<Metric, number>>
export interface Dashboard {
  me: string
  session: string
  metrics: Record<string, number>
  daily: Point[]
  games: Game[]
  flags: { key: string; enabled: boolean; description: string; updatedAt: string }[]
  recent: Row[]
  queue: Row[]
}
export interface Action {
  title: string
  description: string
  path: string
  post?: boolean
  danger?: boolean
  submit?: string
  upload?: 'new' | 'update'
  values?: Record<string, string | boolean>
  fields?: {
    key: string
    label: string
    initial?: string
    max?: number
    type?: 'message' | 'datetime-local' | 'file' | 'cover' | 'slug'
    optional?: boolean
    options?: [string, string][]
  }[]
}
export type Open = (action: Action) => void

export function useData<T>(path: string, revision: number) {
  const [result, setResult] = useState<{ path: string; data: T; time: Date }>()
  const [request, setRequest] = useState<{ path: string; revision: number; error: string }>()
  useEffect(() => {
    const controller = new AbortController()
    apiRequest<T>('/admin/' + path, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setRequest({ path, revision, error: '' })
        setResult({ path, data, time: new Date() })
      })
      .catch((e) => {
        if (controller.signal.aborted) return
        if (e instanceof ApiError && [401, 403].includes(e.status)) {
          if (!document.querySelector('.qa form[data-editor]')) window.location.replace('/')
          else
            setRequest({ path, revision, error: 'Phiên đã hết hạn. Hãy đăng nhập lại trong thẻ khác.' })
          return
        }
        setRequest({ path, revision, error: 'Không tải được dữ liệu. Hãy kiểm tra kết nối và thử lại.' })
      })
    return () => controller.abort()
  }, [path, revision])
  const loading = request?.path !== path || request.revision !== revision
  const error = loading ? '' : request.error
  return { data: result?.path === path ? result.data : undefined, time: result?.time, error, loading }
}
