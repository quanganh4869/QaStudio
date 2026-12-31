import type { Game } from '../types'

const base = '/games/chieu-nay-da-bong/'

export function chieuNayDaBong(vi = false): Game {
  const copy = (en: string, vn: string) => (vi ? vn : en)
  const setting = copy(
    'Sunlit Vietnamese neighbourhood dirt pitches, coastal sand, meadow grass and schoolyards.',
    'Sân đất đình làng ngập nắng chiều, bãi cát biển, đồng cỏ ven đê và sân trường.',
  )
  const goal = copy(
    'Lead your 5-a-side village squad through quick matches, cup tournaments and penalty shootouts.',
    'Dẫn dắt đội bóng 5 người xóm đình qua các trận đấu nhanh, giải đấu cúp và loạt sút luân lưu.',
  )
  const loop = copy(
    'Dribble with realistic physics, thread razor-sharp through balls, pull off directional skills and score.',
    'Rê bóng vật lý chân thực, chọc khe xé toang hàng thủ, tung skill theo hướng và dứt điểm cháy lưới.',
  )
  const desktop = copy('Desktop · Keyboard', 'Máy tính · Bàn phím')

  return {
    id: 'chieu-nay-da-bong',
    slug: 'chieu-nay-da-bong',
    title: 'CHIỀU NAY ĐÁ BÓNG',
    subtitle: copy('5v5 Vietnamese Street Football', 'Bóng đá phủi 5v5 đình làng'),
    studio: 'QAStudio',
    genre: 'Action',
    artStyle: 'Stylized 3D',
    moods: ['Nostalgic', 'Fast-paced', 'Challenging'],
    difficulty: 'Balanced',
    playtimeBucket: 'Short Session',
    gameMode: copy('Singleplayer · 5v5 Football', 'Chơi đơn · Bóng đá 5v5'),
    categories: ['Singleplayer', 'Fast-Paced'],
    shortDescription: copy(
      'Play 5-a-side Vietnamese street football on village dirt, schoolyards and beaches with ink-wash 3D art.',
      'Đá bóng phủi 5v5 trên sân đình làng, sân trường, bãi biển với đồ họa 3D màu nước hoài niệm.',
    ),
    fullDescription: [setting + ' ' + goal, desktop],
    thumbnail: base + 'xom-dinh.png',
    heroArt: base + 'village.png',
    previewTheme: 'kiln',
    releaseDate: copy('v1.18.0 · 2026', 'v1.18.0 · 2026'),
    releaseYear: 2026,
    version: 'v1.18.0',
    languages: ['Tiếng Việt', 'English'],
    browserReq: desktop + ' · WebGL 2',
    status: 'playable',
    devices: ['Desktop'],
    inputMethods: ['Keyboard'],
    controls: [
      { keys: ['W', 'A', 'S', 'D'], action: copy('Move & aim', 'Di chuyển & ngắm hướng'), group: 'Movement' },
      { keys: ['Shift'], action: copy('Sprint', 'Chạy nhanh'), group: 'Movement' },
      { keys: ['J'], action: copy('Pass / Switch', 'Chuyền / Đổi người'), group: 'Interaction' },
      { keys: ['L'], action: copy('Through ball', 'Chọc khe'), group: 'Interaction' },
      { keys: ['I'], action: copy('Lob / Cross', 'Chuyền bổng'), group: 'Interaction' },
      { keys: ['K'], action: copy('Shoot / Power bar', 'Sút / Kéo thanh lực'), group: 'Combat' },
      { keys: ['F'], action: copy('Directional skill', 'Kỹ năng qua người'), group: 'Special' },
      { keys: ['Space'], action: copy('Tackle / Slide', 'Tắc / Xoạc bóng'), group: 'Combat' },
      { keys: ['Q'], action: copy('Switch player', 'Đổi cầu thủ'), group: 'Special' },
    ],
    screenshots: [
      { id: 'cndb-yard', src: base + 'xom-dinh.png', caption: copy('Village pitch', 'Sân đình làng'), kind: 'gameplay' },
      { id: 'cndb-village', src: base + 'village.png', caption: copy('Afternoon sun', 'Nắng chiều xóm đình'), kind: 'environment' },
      { id: 'cndb-title', src: base + 'title.png', caption: 'Chiều Nay Đá Bóng', kind: 'concept' },
    ],
    featuredIn: 'new',
    runtime: {
      type: 'iframe',
      url: base + 'index.html',
      platform: 'desktop',
      requiresWebGL2: true,
      requiresPointerLock: false,
    },
    accentColor: '#E59A38',
    durationNote: copy('3–6 min matches', 'Trận 3–6 phút'),
    theme: {
      primaryAccent: '#E59A38',
      secondaryAccent: '#2C7A68',
      texture: 'paper',
      hudStyle: 'cozy',
      mascotLoadingMood: 'playing',
    },
    about: {
      role: copy('Team captain', 'Đội trưởng phủi'),
      setting,
      goal,
      highlight: loop,
    },
    gameplayOverview: {
      loop,
      objectives: [goal, copy('Win the village cup and customize your 10-player squad.', 'Vô địch cúp làng và tùy chỉnh đội hình 10 cầu thủ.')],
      mechanics: [
        copy('3-zone power bar with gold sweet-spot accuracy bonus', 'Thanh lực 3 vùng với vùng vàng chuẩn xác'),
        copy('Proactive goalkeeper dives, cards and crowd reactions', 'Thủ môn bay người, thẻ vàng/đỏ và khán giả cổ vũ'),
      ],
      progression: copy('Earn XP, upgrade player stats and unlock new surfaces.', 'Tích XP, nâng cấp chỉ số cầu thủ và mở khóa các mặt sân.'),
    },
    howToPlay: [
      {
        title: copy('Quick Match or Cup', 'Đấu nhanh hoặc Giải cúp'),
        detail: copy(
          'Pick a surface, choose your 5 starters from your 10-player squad and kick off.',
          'Chọn mặt sân, sắp xếp 5 cầu thủ đá chính từ đội hình 10 người và giao bóng.',
        ),
      },
      {
        title: copy('Sweet Spot & Through Balls', 'Thanh lực vàng & Chọc khe'),
        detail: copy(
          'Release shots in the gold zone for pinpoint accuracy, and tap L to thread flat through balls into space.',
          'Thả nút sút ở vùng vàng để đạt độ chính xác tối đa, và bấm L để chọc khe sệt vào khoảng trống.',
        ),
      },
    ],
    features: [
      { title: copy('Village 3D Art', 'Đồ họa màu nước 3D'), description: setting, image: base + 'village.png' },
      { title: copy('5v5 Street Football', 'Bóng đá phủi 5v5'), description: loop, image: base + 'xom-dinh.png' },
    ],
    loadingTip: desktop,
  }
}
