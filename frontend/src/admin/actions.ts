import type { Action, Game } from './model'
import { GENRES } from '../data/games'
import type { Broadcast } from '../components/layout/Broadcasts'

export function upload(g?: Game): Action {
  return {
    title: g ? 'Tải phiên bản mới' : 'Tải game lên',
    description: g
      ? g.title + ' · Bản đang dùng được giữ cho đến khi bạn chọn phiên bản mới.'
      : 'Game sẽ được lưu dưới dạng bản nháp. Dùng đường dẫn tương đối trong gói ZIP và đặt index.html ở thư mục gốc.',
    path: '/builds',
    post: true,
    upload: g ? 'update' : 'new',
    submit: 'Tải lên',
    values: g
      ? { slug: g.id, title: g.title, studio: g.studio, genre: g.genre, subtitle: g.subtitle || g.title }
      : undefined,
    fields: [
      { key: 'package', label: 'Gói HTML hoặc ZIP · tối đa 64 MB', type: 'file' },
      {
        key: 'cover',
        label: 'Ảnh bìa tùy chọn · PNG, JPEG, WebP, tối đa 3 MB',
        type: 'cover',
        optional: true,
      },
      ...(!g
        ? [
            { key: 'title', label: 'Tên game', max: 120 },
            {
              key: 'slug',
              label: 'Mã game · chữ thường, số và dấu gạch ngang',
              max: 64,
              type: 'slug' as const,
            },
            { key: 'studio', label: 'Studio', initial: 'QAStudio', max: 80 },
            { key: 'subtitle', label: 'Giới thiệu ngắn', max: 200 },
            {
              key: 'genre',
              label: 'Thể loại',
              options: GENRES.map((genre): [string, string] => [genre, genre]),
            },
          ]
        : []),
      { key: 'version', label: 'Phiên bản', initial: g ? '' : 'v1.0.0', max: 24 },
    ],
  }
}

function local(value: string) {
  const d = new Date(value)
  return new Date(d.valueOf() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export function compose(msg?: Broadcast, copy = false): Action {
  const edit = !!msg && !copy
  return {
    title: edit ? 'Sửa thông báo' : 'Thông báo toàn server',
    description:
      'Hiển thị cho mọi người đang mở web, kể cả khách và người đang chơi. Nhập giờ địa phương. Bỏ trống để phát ngay trong 24 giờ.',
    post: !edit,
    path: edit ? '/broadcasts/' + msg.id : '/broadcasts',
    submit: edit ? 'Lưu thay đổi' : 'Gửi / lên lịch',
    fields: [
      { key: 'title', label: 'Tiêu đề', max: 100, initial: msg?.title },
      { key: 'message', label: 'Nội dung', max: 1500, type: 'message', initial: msg?.message },
      {
        key: 'level',
        label: 'Mức độ',
        initial: msg?.level,
        options: [
          ['info', 'Thông tin'],
          ['warning', 'Cảnh báo'],
          ['critical', 'Khẩn cấp'],
        ],
      },
      {
        key: 'starts',
        label: 'Bắt đầu',
        type: 'datetime-local',
        optional: true,
        initial: edit ? local(msg.starts) : '',
      },
      {
        key: 'ends',
        label: 'Kết thúc',
        type: 'datetime-local',
        optional: true,
        initial: edit ? local(msg.ends) : '',
      },
    ],
  }
}
